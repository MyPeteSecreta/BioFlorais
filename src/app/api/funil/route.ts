/**
 * Contagem interna anônima do funil (src/lib/funnel-count.ts). POST { step, source, campaign, content, device, product, valueCents }
 * → soma 1 no contador do dia. DESLIGADA sem CONTAGEM_FUNIL=1. Não lê IP, não grava cookie, não loga o corpo; robôs, outros sites
 * e envio acima do teto por minuto não contam. Responde 204 sempre.
 */

import { FUNNEL_MAX_PER_MINUTE, createMinuteLimiter, funnelCountingOn, funnelListsFromEnv, handleFunnelRequest, isBotUserAgent } from "@/lib/funnel-count";
import { recordFunnelStep } from "@/lib/funnel-count-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allow = createMinuteLimiter(FUNNEL_MAX_PER_MINUTE);

export async function POST(request: Request) {
  return handleFunnelRequest(request, {
    on: funnelCountingOn(),
    isBot: isBotUserAgent,
    allow: () => allow(),
    record: (record) => recordFunnelStep(record),
    lists: funnelListsFromEnv(),
    ownHost: request.headers.get("host"),
  });
}
