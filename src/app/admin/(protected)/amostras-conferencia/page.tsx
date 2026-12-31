/** ADMIN — Contra abuso (ACA-3064): pedidos de amostra para o mesmo endereço de outra criadora, com CPF diferente, sem dois perfis válidos. */

import SampleReviewRelease from "@/components/admin/SampleReviewRelease";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { listPendingReviews } from "@/lib/samples/address-review";

export const dynamic = "force-dynamic";

export default async function AdminAmostrasConferenciaPage() {
  const reviews = await listPendingReviews(getAppSqlRunner());

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 text-[#342737]">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em]">Amostras da criadora</p>
        <h1 className="mt-2 text-3xl font-extrabold">Conferência de endereço</h1>
        <p className="mt-2 max-w-2xl text-sm">
          Duas criadoras com CPF diferente pediram amostra para o mesmo endereço (CEP e número), e pelo menos uma não tem Instagram e TikTok
          válidos na Academia. Confira na Academia e libere: a criadora volta e finaliza o pedido normalmente. Nada é recusado sozinho.
        </p>
      </header>

      {reviews === null ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">A conferência ainda não está ativa neste banco (falta o SQL 64b).</p>
      ) : reviews.length === 0 ? (
        <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900" data-testid="conferencia-vazia">Nenhuma conferência pendente.</p>
      ) : (
        <table className="w-full rounded-2xl border border-[#eadfd9] bg-white text-left text-sm" data-testid="conferencia-lista">
          <thead>
            <tr className="border-b border-[#eadfd9]">
              <th className="p-3">Pedido em</th>
              <th className="p-3">Criadora (Academia)</th>
              <th className="p-3">CPF</th>
              <th className="p-3">CEP e número</th>
              <th className="p-3">Outra criadora no endereço</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => (
              <tr key={review.id} className="border-b border-[#eadfd9] last:border-0">
                <td className="p-3">{review.createdAt}</td>
                <td className="p-3 font-mono text-xs">{review.partnerId}</td>
                <td className="p-3">final {review.cpfEnd}</td>
                <td className="p-3">
                  {review.cep.slice(0, 5)}-{review.cep.slice(5)} · nº {review.number}
                </td>
                <td className="p-3 font-mono text-xs">{review.otherPartnerId ?? "—"}</td>
                <td className="p-3">
                  <SampleReviewRelease id={review.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
