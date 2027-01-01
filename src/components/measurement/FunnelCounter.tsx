"use client";

/**
 * Contagem interna anônima do funil (TEC-3032). O layout só passa enabled=true com a chave CONTAGEM_FUNIL=1 no servidor;
 * sem ela este componente não faz nada e nenhuma etapa é enviada. Conta a ENTRADA (1ª página vinda de fora) com a origem
 * do link; as outras etapas (produto, sacola, frete, checkout) são mandadas por funnelStep onde acontecem.
 */

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { funnelStep, setFunnelEnabled, setFunnelEntryOrigin } from "@/lib/funnel-client";
import { parseAttribution } from "@/lib/attribution";
import { isEntryReferrer, isFunnelPath } from "@/lib/funnel-count";

export default function FunnelCounter({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const started = useRef(false);

  useEffect(() => {
    setFunnelEnabled(enabled);
    if (!enabled || started.current || !pathname) return;
    started.current = true;

    if (!isFunnelPath(pathname) || !isEntryReferrer(document.referrer, window.location.hostname)) return;

    // Só os rótulos (utm e domínio); o código de clique nunca sai daqui, no máximo o nome da plataforma.
    const attribution = parseAttribution(window.location.search, document.referrer, window.location.hostname);
    const origin = { source: attribution.utm_source ?? attribution.referrer_domain ?? "direto", campaign: attribution.utm_campaign ?? "", content: attribution.utm_content ?? "" };
    setFunnelEntryOrigin(origin);
    funnelStep("entrada", { origin });
  }, [enabled, pathname]);

  return null;
}
