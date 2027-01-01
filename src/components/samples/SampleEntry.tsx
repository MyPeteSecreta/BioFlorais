"use client";

/** Entrada: gasta o passe só no clique e recarrega sem o código no endereço. */

import { useState } from "react";

export default function SampleEntry({ code, hasSession }: { code: string; hasSession: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const open = () => window.location.replace("/amostras-criadora");

  async function enter() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/amostras-criadora/entrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await response.json().catch(() => ({}));
      // Link já usado por ela mesma neste aparelho: o acesso continua valendo.
      if (response.ok || (data?.reason === "passe_usado" && hasSession)) return open();
      setError(data?.error ?? "Não foi possível entrar agora. Tente de novo.");
    } catch {
      setError("Sem conexão. Tente de novo.");
    }
    setBusy(false);
  }

  return (
    <section className="mt-6 rounded-[24px] border border-[#eadfd9] bg-white p-5" data-testid="sample-entry">
      <p className="text-[#746471]">Seu acesso veio da Academia Angel Blanc. Toque no botão para ver as amostras e os preços.</p>
      <p className="mt-2 text-sm text-[#746471]">Este acesso é só seu e vale por 24 horas. Depois, é só entrar de novo pela Academia.</p>
      <button
        type="button"
        disabled={busy}
        onClick={enter}
        className="mt-5 w-full rounded-full bg-[#55245f] py-3.5 font-extrabold text-white disabled:opacity-60"
      >
        {busy ? "Abrindo..." : "Ver amostras"}
      </button>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-900">{error}</p>}
    </section>
  );
}
