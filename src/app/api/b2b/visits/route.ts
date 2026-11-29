/** POST /api/b2b/visits — o vendedor logado lança uma visita (item 44). */

import { NextRequest, NextResponse } from "next/server";

import { loadDemoState } from "@/lib/b2b/demo";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { requireResponsible } from "@/lib/b2b/require-responsible";
import { createVisit, parseVisitInput, visitsReady } from "@/lib/b2b/visits";
import { todaySaoPaulo } from "@/lib/b2b/visits-view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const responsible = await requireResponsible(request);

  if (!responsible) {
    return NextResponse.json({ error: "Sua sessão expirou. Entre de novo." }, { status: 401 });
  }

  try {
    const run = getAppSqlRunner();

    if ((await loadDemoState(run, responsible.id)).isDemo) {
      return NextResponse.json({ error: "As visitas ficam disponíveis depois do cadastro." }, { status: 403 });
    }

    if (!(await visitsReady(run))) {
      return NextResponse.json({ error: "As visitas ainda não foram ativadas. Avise o administrador." }, { status: 503 });
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const parsed = parseVisitInput(body ?? {}, todaySaoPaulo());

    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const result = await createVisit(run, responsible.id, parsed.value);

    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

    return NextResponse.json({ ok: true, id: result.id });
  } catch (error) {
    console.error("[b2b/visits]", error);

    return NextResponse.json({ error: "Não foi possível salvar a visita. Tente de novo." }, { status: 500 });
  }
}
