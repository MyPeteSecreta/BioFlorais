import Link from "next/link";
import { redirect } from "next/navigation";

import { requireResponsiblePage } from "@/lib/b2b/current-responsible";
import { loadDemoState } from "@/lib/b2b/demo";
import { formatB2BCents } from "@/lib/b2b/format";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { printQuotePath } from "@/lib/b2b/quote-links";
import { SELLER_LIST_LIMIT, listSellerOrders } from "@/lib/b2b/seller-orders";

export const dynamic = "force-dynamic";

/** Meus pedidos (item 35): os pedidos de todos os clientes do vendedor, com a situação de cada um. */
export default async function SellerOrdersPage() {
  const responsible = await requireResponsiblePage();
  const run = getAppSqlRunner();

  if ((await loadDemoState(run, responsible.id)).isDemo) redirect("/b2b/painel");

  const orders = await listSellerOrders(run, responsible.id);

  return (
    <main className="mx-auto max-w-[760px] px-4 py-8" data-testid="meus-pedidos">
      <h1 className="font-serif text-3xl font-semibold text-[#55245f]">Meus pedidos</h1>
      <p className="mt-2 text-sm text-[#746471]">Pedidos que você lançou e os que os seus clientes fizeram pelo seu link.</p>

      {orders.length === 0 ? (
        <p className="mt-6 rounded-[24px] border border-dashed border-[#d9c7dc] bg-white p-6 text-sm text-[#746471]">Nenhum pedido ainda.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((order) => (
            <li key={order.orderId} className="rounded-[20px] border border-[#eadfd9] bg-white p-4" data-testid="pedido">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-lg font-extrabold text-[#422347]">{order.clientName}</p>
                <strong className="text-lg text-[#55245f]">{formatB2BCents(order.totalCents)}</strong>
              </div>
              <p className="mt-1 text-sm text-[#746471]">
                Pedido #{order.number} · {new Date(order.createdAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                {order.paymentLabel ? ` · ${order.paymentLabel}` : ""} · {order.launched ? "lançado por você" : "feito pelo cliente"}
              </p>
              <p className="mt-2 text-sm font-extrabold text-[#55245f]">{order.statusLabel}</p>
              <Link
                href={printQuotePath(order.orderId)}
                className="mt-3 inline-flex min-h-[44px] items-center rounded-full border-2 border-[#55245f] px-5 text-sm font-extrabold text-[#55245f]"
              >
                Ver / imprimir
              </Link>
            </li>
          ))}
        </ul>
      )}
      {orders.length === SELLER_LIST_LIMIT && (
        <p className="mt-4 text-sm text-[#746471]">Mostrando os {SELLER_LIST_LIMIT} pedidos mais recentes.</p>
      )}
    </main>
  );
}
