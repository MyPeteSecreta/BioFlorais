import Link from "next/link";

import { maskSmall } from "@/lib/funnel-count";
import { loadFunnelSummary } from "@/lib/funnel-count-db";

export const dynamic = "force-dynamic";

const PERIODS = [7, 30, 90];

function Table({ title, hint, testId, head, rows }: { title: string; hint?: string; testId: string; head: string[]; rows: string[][] }) {
  return (
    <section className="mt-8" data-testid={testId}>
      <h2 className="text-lg font-extrabold text-[#342737]">{title}</h2>
      {hint && <p className="mt-1 text-xs text-[#756674]">{hint}</p>}
      <div className="mt-2 overflow-x-auto rounded-xl border border-[#eadfd9] bg-white">
        <table className="w-full text-sm">
          <thead className="bg-[#f6eef7] text-left text-xs uppercase text-[#6b476f]">
            <tr>
              {head.map((label, index) => (
                <th key={label} className={`px-3 py-2 ${index > 0 ? "text-right" : ""}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td className="px-3 py-3 text-[#756674]" colSpan={head.length}>
                  Nada no período.
                </td>
              </tr>
            )}
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t border-[#f1e8e3]">
                {row.map((cell, index) => (
                  <td key={index} className={`px-3 py-2 ${index > 0 ? "text-right" : "font-bold"}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Contagem interna anônima do funil (TEC-3032): só totais por dia, sem nada de quem visitou; número pequeno = "menos de 3".
 * Só aparece com a tabela site_funnel_counts criada (sql/b2c_contagem_funil.sql). Área protegida do admin.
 */
export default async function FunilPage({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const params = await searchParams;
  const days = PERIODS.includes(Number(params.dias)) ? Number(params.dias) : 30;
  const funnel = await loadFunnelSummary(days);
  const m = maskSmall;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-[#342737]">Onde a cliente desiste (contagem interna anônima)</h1>
      <p className="mt-2 text-sm text-[#756674]">
        Só números por dia, sem nada de quem visitou. Conta visitas, não pessoas. Número pequeno aparece como &quot;menos de 3&quot;. Pedidos e
        pagos vêm dos pedidos da loja (só consumidor; sem lojista, orçamento nem pedido do vendedor), pela origem gravada no pedido. Datas no horário de Brasília.
      </p>

      <nav className="mt-4 flex gap-2 text-sm">
        {PERIODS.map((value) => (
          <Link
            key={value}
            href={`/admin/funil?dias=${value}`}
            className={`rounded-full border px-4 py-1.5 font-bold ${value === days ? "border-[#342737] bg-[#342737] text-white" : "border-[#eadfd9] bg-white text-[#342737]"}`}
          >
            {value} dias
          </Link>
        ))}
      </nav>

      {!funnel.ready ? (
        <p className="mt-8 rounded-xl border border-[#eadfd9] bg-white p-4 text-sm" data-testid="funil-sem-tabela">
          A contagem ainda não está ligada: falta criar a tabela no banco (arquivo sql/b2c_contagem_funil.sql) e a chave CONTAGEM_FUNIL.
        </p>
      ) : (
        <>
          <Table
            title="Funil por origem e campanha"
            testId="funil-origem"
            head={["Origem", "Campanha", "Entradas", "Produto visto", "Sacola", "Frete", "Checkout", "Pedidos", "Pagos"]}
            rows={funnel.bySourceStep.map((row) => [row.source, row.campaign || "—", m(row.entrada), m(row.produto), m(row.sacola), m(row.frete), m(row.checkout), m(row.pedidos), m(row.pagos)])}
          />
          <Table
            title="Funil por aparelho"
            testId="funil-aparelho"
            head={["Aparelho", "Entradas", "Produto visto", "Sacola", "Frete", "Checkout"]}
            rows={funnel.byDevice.map((row) => [row.device, m(row.entrada), m(row.produto), m(row.sacola), m(row.frete), m(row.checkout)])}
          />
          <Table
            title="Produtos (vistos e na sacola)"
            hint="Na Bio o produto aparece só pelo código neutro do catálogo (BF0001...), nunca pelo nome. Produtos sensíveis e sem código aparecem juntos em &quot;outros&quot;."
            testId="funil-produto"
            head={["Código do produto", "Visto", "Sacola"]}
            rows={funnel.byProduct.map((row) => [row.product, m(row.produto), m(row.sacola)])}
          />
        </>
      )}
    </main>
  );
}
