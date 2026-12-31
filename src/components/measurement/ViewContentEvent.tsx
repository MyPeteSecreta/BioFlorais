"use client";

/**
 * ViewContent da Meta na página do produto (só com o pixel carregado e o aceite de marketing; tenta de novo se o aceite vier depois).
 * Sem o nome do produto; produto sensível não envia nada (meta-privacy.ts).
 * Também o view_item do GA4 (um por produto aberto, só com o aceite de marketing; useGoogleEventOnce).
 */

import { useEffect } from "react";

import { useGoogleEventOnce } from "@/components/measurement/useGoogleEventOnce";
import { CONSENT_EVENT } from "@/lib/consent";
import { googleViewItemEvent, metaViewContentEvent } from "@/lib/measurement";
import { trackMetaWithServer } from "@/lib/measurement-client";
import { funnelStep } from "@/lib/funnel-client";

export default function ViewContentEvent({ slug, name, priceCents }: { slug: string; name: string; priceCents: number | null }) {
  useGoogleEventOnce(slug, googleViewItemEvent({ slug, name, unitCents: priceCents }));

  // Contagem interna anônima: um "produto visto" por produto aberto (página B2C /produto), só com a chave CONTAGEM_FUNIL.
  // O servidor grava só o código neutro do produto, nunca o nome.
  useEffect(() => {
    funnelStep("produto", { product: slug });
  }, [slug]);

  useEffect(() => {
    let sent = false;
    const timers: number[] = [];

    const send = () => {
      if (sent) return;

      const event = metaViewContentEvent({ slug, priceCents });

      if (!event) {
        sent = true;
        return;
      }

      sent = trackMetaWithServer(event.name, event.params);
    };

    // o pixel pode ainda estar carregando (consentimento dado nesta visita)
    send();
    timers.push(window.setTimeout(send, 1200));

    const onConsent = () => {
      timers.push(window.setTimeout(send, 800));
    };

    window.addEventListener(CONSENT_EVENT, onConsent);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener(CONSENT_EVENT, onConsent);
    };
  }, [slug, priceCents]);

  return null;
}
