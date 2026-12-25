import Link from "next/link";
import { redirect } from "next/navigation";

import QuoteReopenButton from "@/components/b2b/QuoteReopenButton";
import { requireResponsiblePage } from "@/lib/b2b/current-responsible";
import { loadDemoState } from "@/lib/b2b/demo";
import { formatB2BCents } from "@/lib/b2b/format";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { QUOTE_LABEL } from "@/lib/b2b/quote-order";
import { listSellerQuotes } from "@/lib/b2b/seller-orders";

export const dynamic = "force-dynamic";

const dateOf = (value: string) => new Date(value).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

/** Meus orçamentos (item 34): os orçamentos pendentes de todos os clientes do vendedor. */
export default async function SellerQuotesPage() {
  const responsible = await requireResponsiblePage();
  const run = getAppSqlRunner();

  if ((await loadDemoState(run, responsible.id)).isDemo) redirect("/b2b/painel");

  const quotes = await listSellerQuotes(run, responsible.id);

  return (
    <main className="mx-auto max-w-[760px] px-4 py-8" data-testid="meus-orcamentos">
      <h1 className="font-serif text-3xl font-semibold text-[#55245f]">Meus orçamentos</h1>
      <p className="mt-2 text-sm text-[#746471]">
        Orçamentos que ainda não viraram pedido. Toque em &quot;Continuar compra&quot; para mudar os produtos ou fechar o pedido. Ao
        reabrir, os preços são os de hoje.
      </p>

      {quotes.length === 0 ? (
        <div className="mt-6 rounded-[24px] border border-dashed border-[#d9c7dc] bg-white p-6 text-sm text-[#746471]">
          <p>Nenhum orçamento pendente. Para fazer um, lance o pedido e, no fim, salve como orçamento.</p>
          <Link
            href="/b2b/painel/lancar-pedido"
            className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#55245f] px-6 text-base font-extrabold text-white sm:inline-flex sm:w-auto"
          >
            Lançar pedido
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {quotes.map((quote) => (
            <li key={quote.orderId} className="rounded-[20px] border border-[#f0d9a8] bg-[#fffaf0] p-4" data-testid="orcamento">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Link href={`/b2b/painel/cliente/${quote.clientId}`} className="text-lg font-extrabold text-[#422347] underline-offset-4 hover:underline">
                  {quote.clientName}
                </Link>
                <strong className="text-lg text-[#55245f]">{formatB2BCents(quote.totalCents)}</strong>
              </div>
              <p className="mt-1 text-sm text-[#746471]">
                Orçamento #{quote.number} · salvo em {dateOf(quote.createdAt)}
                {quote.expiresAt ? ` · ${quote.expired ? "venceu em" : "válido até"} ${dateOf(quote.expiresAt)}` : ""}
              </p>
              <span className="mt-2 inline-block rounded-full bg-[#fff3d6] px-3 py-1 text-xs font-extrabold text-[#8a5a00]">
                {quote.expired ? "Vencido" : QUOTE_LABEL}
              </span>
              <QuoteReopenButton offerId={quote.offerId} quoteId={quote.orderId} phone={quote.clientPhone} who={quote.clientName} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
