/**
 * ADMIN B2B — preços EXCLUSIVOS por distribuidor (item 105).
 * GET ?clientId=&historico=1 lista; POST grava (troca a regra ativa da mesma linha/produto); DELETE ?id= desativa (não apaga).
 * Tabela: sql/b2b/62b. Sem ela, GET devolve tableMissing = true e POST explica que falta o SQL.
 */

import { NextRequest, NextResponse } from "next/server";

import { isAdminRequest } from "@/lib/admin/session";
import { isUuid } from "@/lib/b2b/admin-input";
import { parseSpecialPriceInput } from "@/lib/b2b/client-special-prices";
import {
  deactivateClientSpecialPrice,
  listClientSpecialPricesForAdmin,
  saveClientSpecialPrice,
} from "@/lib/b2b/client-special-prices-server";
import { getAppSqlRunner } from "@/lib/b2b/ownership";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EXPIRED = { error: "Sua sessão expirou. Entre de novo." };

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json(EXPIRED, { status: 401 });

  const clientId = request.nextUrl.searchParams.get("clientId") ?? "";

  if (!isUuid(clientId)) return NextResponse.json({ error: "Escolha o cliente." }, { status: 400 });

  try {
    const result = await listClientSpecialPricesForAdmin(getAppSqlRunner(), clientId, {
      includeInactive: request.nextUrl.searchParams.get("historico") === "1",
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[admin/b2b/special-prices GET]", error);
    return NextResponse.json({ error: "Não foi possível carregar os preços do cliente." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json(EXPIRED, { status: 401 });

  const parsed = parseSpecialPriceInput(await request.json().catch(() => ({})));

  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await saveClientSpecialPrice(getAppSqlRunner(), parsed.value, "admin");

    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

    return NextResponse.json({ ok: true, id: result.id, replaced: result.replacedIds.length });
  } catch (error) {
    console.error("[admin/b2b/special-prices POST]", error);
    return NextResponse.json({ error: "Não foi possível salvar o preço." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json(EXPIRED, { status: 401 });

  const id = request.nextUrl.searchParams.get("id") ?? "";

  if (!isUuid(id)) return NextResponse.json({ error: "Regra inválida." }, { status: 400 });

  try {
    const done = await deactivateClientSpecialPrice(getAppSqlRunner(), id, "admin");

    return done
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: "Regra não encontrada ou já desativada." }, { status: 404 });
  } catch (error) {
    console.error("[admin/b2b/special-prices DELETE]", error);
    return NextResponse.json({ error: "Não foi possível desativar." }, { status: 500 });
  }
}
