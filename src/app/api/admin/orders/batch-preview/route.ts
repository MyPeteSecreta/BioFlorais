/**
 * POST /api/admin/orders/batch-preview — conferência antes de mover vários pedidos de etapa (item 40).
 * Só leitura: a troca continua sendo feita, pedido a pedido, pela rota individual.
 */

import { NextResponse } from "next/server";

import { loadBatchStagePlan } from "@/lib/admin/order-batch";
import { BATCH_LIMIT, BATCH_STAGES } from "@/lib/admin/order-filters";
import { isAdminRequest } from "@/lib/admin/session";
import { parseUuidList } from "@/lib/b2b/admin-input";
import { getAppSqlRunner } from "@/lib/b2b/ownership";
import { mailConfigured } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Sua sessão expirou. Entre de novo." }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const status = String(body?.status ?? "");
    const ids = parseUuidList(body?.ids);

    if (!BATCH_STAGES.some((stage) => stage.key === status)) {
      return NextResponse.json({ error: "Etapa inválida." }, { status: 400 });
    }

    if (!ids || ids.length === 0 || ids.length > BATCH_LIMIT) {
      return NextResponse.json({ error: `Selecione de 1 a ${BATCH_LIMIT} pedidos.` }, { status: 400 });
    }

    return NextResponse.json(await loadBatchStagePlan(getAppSqlRunner(), ids, status, mailConfigured()));
  } catch (error) {
    console.error("[admin/orders/batch-preview]", error);

    return NextResponse.json({ error: "Não foi possível conferir os pedidos. Nada foi mudado." }, { status: 500 });
  }
}
