"use client";

import { useState } from "react";

/** Botão "Liberar" de uma conferência de endereço das amostras (contra abuso). */
export default function SampleReviewRelease({ id }: { id: string }) {
  const [state, setState] = useState<"" | "busy" | "ok" | string>("");

  async function release() {
    setState("busy");
    try {
      const response = await fetch("/api/admin/amostras-conferencia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setState(response.ok ? "ok" : data.error ?? "Não foi possível liberar.");
    } catch {
      setState("Não foi possível liberar.");
    }
  }

  if (state === "ok") return <span className="text-sm font-bold text-emerald-700">Liberada</span>;

  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={state === "busy"}
        onClick={release}
        className="rounded-full bg-[#342737] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-60"
      >
        {state === "busy" ? "Liberando..." : "Liberar"}
      </button>
      {state && state !== "busy" ? <span className="text-xs text-red-800">{state}</span> : null}
    </span>
  );
}
