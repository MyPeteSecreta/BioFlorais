"use client";

/**
 * Caixa de aceite da sacola abandonada no checkout (src/lib/cart-recovery.ts). Luis, 22/12 ("vamos mudar a LGPD"): volta a caixa,
 * DESMARCADA por padrão (consentimento, LGPD art. 7º, I), logo abaixo do e-mail. Só aparece com o recurso ligado no admin e o SQL 56b.
 *  - Marcada: grava a sacola com o e-mail do formulário (e o primeiro nome) e atualiza quando a sacola ou o e-mail mudam.
 *  - Desmarcada (ou nunca marcada): nada é gravado; desmarcar apaga na hora a sacola de todo e-mail gravado nesta tela.
 *  - Trocou o e-mail com a caixa marcada: apaga a sacola do e-mail anterior (pode ter sido digitado errado).
 *  - Sem name: a caixa não vai no pedido. Todo e-mail de sacola continua com o link "Não quero mais receber".
 */

import { useCallback, useEffect, useRef, useState } from "react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORM_ID = "bio-checkout-form";

type Item = { productSlug: string; qty: number };

const post = (body: Record<string, unknown>) =>
  void fetch("/api/cart/recovery", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => undefined);

export default function CartReminderOptIn({ items }: { items: Item[] }) {
  const [enabled, setEnabled] = useState(false);
  const [checked, setChecked] = useState(false);
  const [needEmail, setNeedEmail] = useState(false);
  const lastSent = useRef("");
  const savedEmails = useRef(new Set<string>());

  useEffect(() => {
    let alive = true;

    fetch("/api/cart/recovery", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { enabled: false }))
      .then((data: { enabled?: boolean }) => {
        if (alive) setEnabled(data.enabled === true);
      })
      .catch(() => undefined);

    return () => {
      alive = false;
    };
  }, []);

  const readForm = useCallback(() => {
    const form = document.getElementById(FORM_ID) as HTMLFormElement | null;
    const data = form ? new FormData(form) : null;

    return { email: String(data?.get("email") ?? "").trim().toLowerCase(), name: String(data?.get("name") ?? "").trim() };
  }, []);

  /** Retira o aceite: apaga a sacola de todo e-mail gravado nesta tela (exceto `keep`). */
  const removeSaved = useCallback((keep?: string) => {
    for (const email of savedEmails.current) {
      if (email === keep) continue;
      post({ email, consent: false });
      savedEmails.current.delete(email);
    }
  }, []);

  const save = useCallback(() => {
    const { email, name } = readForm();

    if (!EMAIL_RE.test(email)) {
      setNeedEmail(true);
      return;
    }

    setNeedEmail(false);
    removeSaved(email);
    if (items.length === 0) return;

    const key = JSON.stringify([email, name.split(/\s+/)[0], items]);
    if (key === lastSent.current) return;
    lastSent.current = key;
    savedEmails.current.add(email);

    post({ email, name, items, consent: true });
  }, [items, readForm, removeSaved]);

  // Só com a caixa marcada: acompanha a sacola e o e-mail (ao sair do campo).
  useEffect(() => {
    if (!enabled || !checked) return;

    const timer = window.setTimeout(save, 800);
    const form = document.getElementById(FORM_ID);
    const onChange = (event: Event) => {
      const name = (event.target as HTMLInputElement | null)?.name;
      if (name === "email" || name === "name") save();
    };

    form?.addEventListener("change", onChange);

    return () => {
      window.clearTimeout(timer);
      form?.removeEventListener("change", onChange);
    };
  }, [enabled, checked, save]);

  if (!enabled) return null;

  return (
    <label className="flex items-start gap-2 text-xs leading-5 text-[#26352c]/70 md:col-span-2" data-testid="lembrete-sacola">
      <input
        type="checkbox"
        className="mt-0.5"
        checked={checked}
        onChange={(event) => {
          const next = event.target.checked;

          setChecked(next);

          if (!next) {
            setNeedEmail(false);
            lastSent.current = "";
            removeSaved();
          }
        }}
      />
      <span>
        Quero receber um lembrete por e-mail se eu não terminar a compra
        <span className="block text-[#26352c]/50">No máximo 2 e-mails; em todos há o link para não receber mais.</span>
        {needEmail ? <strong className="block text-[#8a5a12]">Preencha o e-mail acima para receber o lembrete.</strong> : null}
      </span>
    </label>
  );
}
