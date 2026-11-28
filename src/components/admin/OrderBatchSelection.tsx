"use client";

import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useRef,
  useState,
} from "react";

import { BATCH_STAGES, batchConfirmText, batchReport, skippedSummary, type BatchPlan } from "@/lib/admin/order-filters";

import { archiveOrdersAsTest } from "./archive-orders";

type Props = {
  children: ReactNode;
};

export default function OrderBatchSelection({
  children,
}: Props) {
  const formRef =
    useRef<HTMLFormElement>(null);

  const [selectedCount, setSelectedCount] =
    useState(0);
  const router = useRouter();
  const [archiving, setArchiving] = useState(false);
  const [archiveMessage, setArchiveMessage] = useState("");
  // Item 40: mover vários pedidos de etapa de uma vez, pela MESMA rota da tela de cada pedido (mesmas regras, eventos e e-mails).
  const [batchStage, setBatchStage] = useState(BATCH_STAGES[1]?.key ?? "");
  const [moving, setMoving] = useState(false);

  function getCheckboxes() {
    if (!formRef.current) return [];

    return Array.from(
      formRef.current.querySelectorAll<HTMLInputElement>(
        'input[name="ids"]'
      )
    );
  }

  function syncCount() {
    const count =
      getCheckboxes().filter(
        (checkbox) => checkbox.checked
      ).length;

    setSelectedCount(count);
  }

  function selectAll() {
    for (const checkbox of getCheckboxes()) {
      if (!checkbox.disabled) {
        checkbox.checked = true;
      }
    }

    syncCount();
  }

  async function archiveSelected() {
    const ids = getCheckboxes()
      .filter((checkbox) => checkbox.checked)
      .map((checkbox) => checkbox.value);

    setArchiving(true);
    setArchiveMessage("");

    try {
      const outcome = await archiveOrdersAsTest(ids);

      if (outcome.cancelled && !outcome.message) return;

      setArchiveMessage(outcome.message);

      if (outcome.archived > 0) {
        clearAll();
        router.refresh();
      }
    } finally {
      setArchiving(false);
    }
  }

  async function moveSelected() {
    const ids = getCheckboxes()
      .filter((checkbox) => checkbox.checked)
      .map((checkbox) => checkbox.value);
    const stage = BATCH_STAGES.find((item) => item.key === batchStage);

    if (!stage || ids.length === 0) return;

    setMoving(true);
    setArchiveMessage("");

    const failures: Array<{ number: string; error: string }> = [];

    try {
      // Primeiro confere no servidor (nada muda aqui): quem pode mudar e quantos e-mails saem.
      const preview = await fetch("/api/admin/orders/batch-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, status: stage.key }),
      }).catch(() => null);
      const plan = (await preview?.json().catch(() => null)) as (BatchPlan & { error?: string }) | null;

      if (!preview?.ok || !plan) {
        setArchiveMessage(plan?.error ?? "Não foi possível conferir os pedidos. Nada foi mudado.");
        return;
      }

      const kept = plan.skipped.length ? ` Ficaram como estão: ${skippedSummary(plan.skipped)}.` : "";

      if (plan.move.length === 0) {
        setArchiveMessage(`Nenhum pedido selecionado pode ir para ${stage.label}.${kept}`);
        return;
      }

      if (!window.confirm(batchConfirmText(stage, plan))) return;

      // Um por vez, pela rota individual: cada pedido passa de novo pelas mesmas travas, no momento da troca.
      for (const id of plan.move) {
        try {
          const response = await fetch(`/api/admin/orders/${encodeURIComponent(id)}/fulfillment`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: stage.key, batch: true }),
          });

          if (!response.ok) {
            const data = (await response.json().catch(() => ({}))) as { error?: string };
            failures.push({ number: id.slice(0, 8).toUpperCase(), error: data.error ?? `erro ${response.status}` });
          }
        } catch {
          failures.push({ number: id.slice(0, 8).toUpperCase(), error: "falha de conexão" });
        }
      }

      setArchiveMessage(batchReport(stage.label, plan.move.length, failures) + kept);

      if (failures.length < plan.move.length) {
        clearAll();
        router.refresh();
      }
    } finally {
      setMoving(false);
    }
  }

  function clearAll() {
    for (const checkbox of getCheckboxes()) {
      checkbox.checked = false;
    }

    syncCount();
  }

  return (
    <form
      ref={formRef}
      action="/admin/pedidos/imprimir"
      method="GET"
      target="_blank"
      onChange={syncCount}
    >
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[22px] border border-[#eadfd9] bg-white p-4 shadow-sm">
        <button
          type="button"
          onClick={selectAll}
          className="rounded-full border border-[#d9cac2] px-4 py-2 text-sm font-extrabold text-[#422347] transition hover:bg-[#f8f3ef]"
        >
          Selecionar todos da página
        </button>

        <button
          type="button"
          onClick={clearAll}
          className="rounded-full border border-[#d9cac2] px-4 py-2 text-sm font-extrabold text-[#756674] transition hover:bg-[#f8f3ef]"
        >
          Desmarcar todos
        </button>

        <button
          type="button"
          disabled={selectedCount === 0 || archiving}
          onClick={archiveSelected}
          className="rounded-full border-2 border-[#b33] px-5 py-2 text-sm font-extrabold text-[#b33] transition hover:bg-[#fbe7e7] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {archiving ? "Arquivando…" : `Marcar como teste e arquivar (${selectedCount})`}
        </button>

        <span className="inline-flex flex-wrap items-center gap-2" data-testid="mover-etapa-lote">
          <label className="text-sm font-extrabold text-[#422347]">
            Mover para
            <select
              value={batchStage}
              onChange={(event) => setBatchStage(event.target.value)}
              className="ml-2 rounded-full border border-[#d9cac2] bg-white px-3 py-2 text-sm font-bold"
            >
              {BATCH_STAGES.map((stage) => (
                <option key={stage.key} value={stage.key}>
                  {stage.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={selectedCount === 0 || moving}
            onClick={moveSelected}
            className="rounded-full border-2 border-[#422347] px-5 py-2 text-sm font-extrabold text-[#422347] transition hover:bg-[#f6eef7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {moving ? "Movendo…" : `Mover selecionados (${selectedCount})`}
          </button>
        </span>

        <button
          type="submit"
          disabled={selectedCount === 0}
          className="rounded-full bg-[#422347] px-5 py-2 text-sm font-extrabold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Imprimir separação ({selectedCount})
        </button>

        {archiveMessage && (
          <p role="status" className="w-full text-sm font-bold text-[#422347]">
            {archiveMessage}
          </p>
        )}

        <span className="ml-auto text-xs font-bold text-[#8a7a87]">
          {selectedCount === 0
            ? "Nenhum pedido selecionado"
            : selectedCount === 1
              ? "1 pedido selecionado"
              : `${selectedCount} pedidos selecionados`}
        </span>
      </div>

      {children}
    </form>
  );
}
