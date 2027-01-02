/**
 * Compra de amostras da criadora (entrada pela Academia, com ?passe=CODIGO). Abrir a página NÃO gasta o passe: só o clique.
 * Fora do Google, sem referrer e fora das etiquetas de anúncio (isPixelPath); o passe sai do endereço nas visitas (analytics-url).
 */

import type { Metadata } from "next";
import { cookies } from "next/headers";

import SampleEntry from "@/components/samples/SampleEntry";
import SampleStore from "@/components/samples/SampleStore";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { buildShowcaseView } from "@/lib/b2b/showcase-state";
import { getProduct } from "@/lib/catalog/bio-products";
import { getProductMainImage } from "@/lib/catalog/product-images.server";
import { loadPendingSampleOrder } from "@/lib/samples/checkout";
import { readSampleSession, SAMPLE_COOKIE } from "@/lib/samples/session";
import { loadSampleState } from "@/lib/samples/state";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Amostras para criadoras | Bio Florais",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 rounded-[24px] border border-dashed border-[#d9c7dc] bg-white p-6 text-center text-[#746471]">{children}</p>;
}

/** Foto de cada item: a MESMA da sacola e do checkout (/api/catalog/images): só caminho real em public/products/. */
function sampleProductImage(slug: string): string | null {
  const product = getProduct(slug);
  const image = product ? getProductMainImage(product) : null;
  return image && image.startsWith("/products/") ? image : null;
}

async function load(partnerId: string, salesRuleOk: boolean) {
  const run = getAppSqlRunner();
  const state = await loadSampleState(run, { partnerId, salesRuleOk });
  // Fechado só para ela (regra da venda do mês anterior) ou fechado para todas: o aviso é outro.
  if (!state) return !salesRuleOk && (await loadSampleState(run, { partnerId, salesRuleOk: true })) ? ("sem_venda" as const) : null;
  const salesRule = [...state.catalog.values()].some((entry) => entry.group.creator?.requiresSale === true);
  const view = buildShowcaseView(state);
  const sections = view.sections.map((section) => ({ ...section, products: section.products.map((product) => ({ ...product, image: sampleProductImage(product.slug) })) }));
  return { ...view, sections, maxDiscount: Math.round(100 - state.config.percent), bought: [...state.bought], salesRule, pending: await loadPendingSampleOrder(run, partnerId) };
}

export default async function SamplesPage({ searchParams }: { searchParams: Promise<{ passe?: string | string[] }> }) {
  const { passe } = await searchParams;
  const code = typeof passe === "string" ? passe : "";
  const session = readSampleSession((await cookies()).get(SAMPLE_COOKIE)?.value);

  let content: React.ReactNode;

  if (code) {
    content = <SampleEntry code={code} hasSession={Boolean(session)} />;
  } else if (!session) {
    content = <Notice>Para comprar amostras, entre na Academia Angel Blanc e clique em comprar amostras da Bio Florais.</Notice>;
  } else {
    const view = await load(session.partnerId, session.salesRuleOk).catch((error) => {
      console.error("[amostras-criadora] página", error);
      return "erro" as const;
    });
    content =
      view === "erro" ? (
        <Notice>Não foi possível abrir as amostras agora. Tente de novo em alguns minutos.</Notice>
      ) : view === "sem_venda" ? (
        <Notice>Neste mês, a compra de amostras é para quem vendeu com o próprio cupom no mês passado. Venda neste mês e volte no mês que vem.</Notice>
      ) : view ? (
        <SampleStore sections={view.sections} lines={view.lines} maxDiscount={view.maxDiscount} bought={view.bought} salesRule={view.salesRule} pending={view.pending} />
      ) : (
        <Notice>A compra de amostras está fechada no momento.</Notice>
      );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <p className="text-xs font-extrabold uppercase tracking-wide text-[#9b6c24]">Bio Florais · Criadoras</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-[#55245f] sm:text-4xl">Amostras para criar conteúdo</h1>
      {content}
    </main>
  );
}
