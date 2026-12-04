"use client";

/**
 * Manda um evento do funil do GA4 UMA vez por chave (produto aberto, visita ao checkout). Tenta de novo por alguns segundos se a
 * tag ainda não estiver instalada e quando o aceite dos cookies vier depois; sem ID configurado ou sem aceite, nada sai.
 */

import { useEffect, useRef } from "react";

import { CONSENT_EVENT } from "@/lib/consent";
import type { GoogleFunnelEvent } from "@/lib/measurement";
import { trackGoogleFunnel } from "@/lib/measurement-client";

export function useGoogleEventOnce(key: string | null, event: GoogleFunnelEvent | null): void {
  const sentFor = useRef<string | null>(null);
  const latest = useRef(event);

  useEffect(() => {
    latest.current = event;
  });

  useEffect(() => {
    if (!key) return;

    const send = () => {
      if (sentFor.current !== key && latest.current && trackGoogleFunnel(latest.current)) sentFor.current = key;
    };
    const timers = [0, 800, 2500].map((delay) => window.setTimeout(send, delay));
    // aceite depois: espera a tag do Google atualizar o consentimento antes de mandar
    const onConsent = () => {
      timers.push(window.setTimeout(send, 800));
    };

    window.addEventListener(CONSENT_EVENT, onConsent);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener(CONSENT_EVENT, onConsent);
    };
  }, [key]);
}
