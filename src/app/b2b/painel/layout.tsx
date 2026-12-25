import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { requireResponsiblePage } from "@/lib/b2b/current-responsible";
import DemoBanner from "@/components/b2b/DemoBanner";
import DemoWelcome from "@/components/b2b/DemoWelcome";
import LogoutButton from "@/components/b2b/LogoutButton";
import PwaRegister from "@/components/b2b/PwaRegister";
import { demoCtaUrl, loadDemoState } from "@/lib/b2b/demo";
import CompleteProfileForm from "@/components/b2b/CompleteProfileForm";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { bannerText, loadVendorAccess } from "@/lib/b2b/vendor-profile";
import { visitsReady } from "@/lib/b2b/visits";
import { TRAINING_VIDEOS_URL } from "@/lib/b2b/sales-materials";

export const dynamic = "force-dynamic";

// App instalável "Bio Florais Vendas": manifesto, ícone do iPhone e cor da barra.
export const metadata: Metadata = {
  title: "Bio Florais Vendas",
  manifest: "/b2b/painel/manifest.webmanifest",
  robots: { index: false, follow: false },
  icons: { apple: "/b2b/app/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Bio Vendas", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#55245f" };

/** Área do vendedor: exige sessão B2B ativa em todas as páginas. */
export default async function B2BPanelLayout({ children }: { children: ReactNode }) {
  const responsible = await requireResponsiblePage();
  const access = await loadVendorAccess(getAppSqlRunner(), responsible.id);
  const demo = await loadDemoState(getAppSqlRunner(), responsible.id);
  // Item 44: o menu só aparece depois do SQL 60b.
  const showVisits = !demo.isDemo && (await visitsReady(getAppSqlRunner()));

  return (
    <div className="min-h-screen bg-[#fffaf6] text-[#422347]">
      <PwaRegister />
      {/* Modo demonstração: faixa fixa em TODAS as telas do painel + boas-vindas na primeira entrada. */}
      {demo.isDemo ? (
        <>
          <DemoBanner ctaUrl={demoCtaUrl(process.env.B2B_DEMO_CTA_URL)} />
          <DemoWelcome />
        </>
      ) : null}
      <header className="border-b border-[#eadfd9] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-10">
          <Link href="/b2b/painel" className="leading-tight">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#9b6c24]">
              Bio Florais · Área comercial B2B
            </span>
            <span className="block text-lg font-extrabold text-[#55245f]">Meus clientes</span>
          </Link>
          {/* Cabeçalho do VENDEDOR: nada aqui leva ao site B2C. */}
          <nav aria-label="Área do vendedor" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" data-testid="menu-vendedor">
            {access.state !== "expired" && (
              <>
                <Link href="/b2b/painel/catalogo" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-catalogo">
                  Catálogo
                </Link>
                <Link href="/b2b/painel" className="font-bold text-[#63326d] underline underline-offset-4">
                  Meus clientes
                </Link>
                {showVisits && (
                  <Link href="/b2b/painel/visitas" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-visitas">
                    Visitas
                  </Link>
                )}
                {!demo.isDemo && (
                  <>
                    <Link href="/b2b/painel/lancar-pedido" className="font-bold text-[#63326d] underline underline-offset-4">
                      Lançar pedido
                    </Link>
                    <Link href="/b2b/painel/orcamentos" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-orcamentos">
                      Meus orçamentos
                    </Link>
                    <Link href="/b2b/painel/pedidos" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-pedidos">
                      Meus pedidos
                    </Link>
                    <Link href="/b2b/painel/mostruario" className="font-bold text-[#63326d] underline underline-offset-4">
                      Mostruário
                    </Link>
                  </>
                )}
                <Link href="/b2b/painel/materiais" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-materiais">
                  Materiais de venda
                </Link>
                <Link href="/b2b/painel/comissoes" className="font-bold text-[#63326d] underline underline-offset-4">
                  Minhas comissões
                </Link>
                <a href={TRAINING_VIDEOS_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-videos">
                  Vídeos de treinamento
                </a>
                <Link href="/b2b/painel/instalar" className="font-bold text-[#63326d] underline underline-offset-4" data-testid="menu-instalar">
                  Instale no celular
                </Link>
              </>
            )}
            <span className="font-semibold">{responsible.name}</span>
            <LogoutButton />
          </nav>
        </div>
      </header>
      {access.state === "trial" && (
        <div className="sticky top-0 z-40 border-b border-amber-300 bg-amber-100 px-5 py-3 text-amber-950" role="status">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold">{bannerText(access)}</p>
            <Link href="/b2b/painel/cadastro" className="rounded-full bg-[#55245f] px-5 py-2 text-sm font-extrabold text-white">
              Completar agora
            </Link>
          </div>
        </div>
      )}

      {/* Teste vencido sem cadastro completo: o painel mostra SÓ a tela de completar (os links dos clientes seguem funcionando). */}
      {access.state === "expired" ? (
        <CompleteProfileForm requiresRcaTerms={responsible.type === "rca"} expired bannerText={null} />
      ) : (
        children
      )}
    </div>
  );
}
