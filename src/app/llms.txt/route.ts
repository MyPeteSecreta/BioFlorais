/** GET /llms.txt — ver src/lib/seo/llms.ts. */

import { GUIDES } from "@/lib/content/guides";
import { TOPIC_GUIDES } from "@/lib/content/topic-guides";
import { buildLlmsTxt } from "@/lib/seo/llms";
import { getSiteUrl } from "@/lib/seo/site-url";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsTxt(getSiteUrl(), [...GUIDES, ...TOPIC_GUIDES]), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
