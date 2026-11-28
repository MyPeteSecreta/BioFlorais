/** PATCH /api/b2b/visits/<id> — catálogo enviado, "já voltei" ou nova data de retorno (só a visita do próprio vendedor). */

import { NextRequest, NextResponse } from "next/server";

import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { requireResponsible } from "@/lib/b2b/require-responsible";
import { parseReturnDay, updateVisit, visitsReady } from "@/lib/b2b/visits";
import { todaySaoPaulo } from "@/lib/b2b/visits-view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const responsible = await requireResponsible(request);

  if (!responsible) {
    return NextResponse.json({ error: "Sua sessão expirou. Entre de novo." }, { status: 401 });
  }

  try {
    const run = getAppSqlRunner();

    if (!(await visitsReady(run))) {
      return NextResponse.json({ error: "As visitas ainda não foram ativadas." }, { status: 503 });
    }

    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as { action?: unknown; returnOn?: unknown };
    const action = body?.action;

    if (action !== "catalog_sent" && action !== "done" && action !== "reschedule") {
      return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
    }

    const returnOn = action === "reschedule" ? parseReturnDay(body.returnOn, todaySaoPaulo()) : null;

    if (action === "reschedule" && !returnOn) {
      return NextResponse.json({ error: "Escolha uma data de retorno de hoje em diante." }, { status: 400 });
    }

    if (!(await updateVisit(run, responsible.id, id, action, returnOn ?? null))) {
      return NextResponse.json({ error: "Visita não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[b2b/visits/id]", error);

    return NextResponse.json({ error: "Não foi possível atualizar. Tente de novo." }, { status: 500 });
  }
}
