/**
 * VISITAS DOS VENDEDORES (item 44): leitura e gravação em b2b_visits (sql/b2b/60b). Tudo filtrado pelo vendedor
 * logado. Antes do SQL, visitsReady devolve false e nada de visitas aparece (o resto do painel segue igual).
 */

import { isUuid } from "@/lib/b2b/admin-input";
import { findOwnedClient, type SqlRunner } from "@/lib/b2b/ownership";
import { addDays, buildVisitReport, type Visit, type VisitAction } from "@/lib/b2b/visits-view";

export async function visitsReady(run: SqlRunner): Promise<boolean> {
  try {
    const [row] = await run(`SELECT to_regclass('b2b_visits') IS NOT NULL AS ready`);

    return row?.ready === true;
  } catch {
    return false;
  }
}

export type VisitInput = {
  id: string | null;
  clientId: string | null;
  storeName: string;
  contactName: string | null;
  phone: string | null;
  result: string | null;
  sendCatalog: boolean;
  salesChance: boolean;
  important: boolean;
  returnOn: string | null;
  location: { latitude: number; longitude: number; accuracyM: number | null } | null;
};

const clean = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

/** Data de retorno válida: de hoje até 2 anos. null = sem data; undefined = inválida. */
export function parseReturnDay(value: unknown, today: string): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;

  const date = new Date(`${value}T12:00:00Z`);

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return undefined;

  return value >= today && value <= addDays(today, 730) ? value : undefined;
}

function parseLocation(value: unknown): VisitInput["location"] {
  const raw = (value ?? {}) as { latitude?: unknown; longitude?: unknown; accuracy?: unknown };
  const { latitude, longitude, accuracy } = raw;

  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (!(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) return null;

  return {
    latitude: Math.round(latitude * 1e6) / 1e6,
    longitude: Math.round(longitude * 1e6) / 1e6,
    accuracyM: typeof accuracy === "number" && accuracy >= 0 && accuracy < 1e7 ? Math.round(accuracy) : null,
  };
}

export function parseVisitInput(body: Record<string, unknown>, today: string): { ok: true; value: VisitInput } | { ok: false; error: string } {
  const storeName = clean(body.storeName, 120);

  if (!storeName) return { ok: false, error: "Informe o nome da loja." };

  const phone = String(body.phone ?? "").replace(/\D/g, "");

  if (phone && (phone.length < 8 || phone.length > 13)) return { ok: false, error: "Confira o telefone (com DDD)." };

  const returnOn = parseReturnDay(body.returnOn, today);

  if (returnOn === undefined) return { ok: false, error: "Escolha uma data de retorno de hoje em diante." };

  return {
    ok: true,
    value: {
      id: isUuid(body.id) ? body.id.toLowerCase() : null,
      clientId: isUuid(body.clientId) ? body.clientId : null,
      storeName,
      contactName: clean(body.contactName, 80) || null,
      phone: phone || null,
      result: clean(body.result, 2000) || null,
      sendCatalog: body.sendCatalog === true,
      salesChance: body.salesChance === true,
      important: body.important === true,
      returnOn,
      location: parseLocation(body.location),
    },
  };
}

/** Grava a visita. O id vem do celular: tocar duas vezes ou reenviar sem sinal não duplica (fica o último texto). */
export async function createVisit(run: SqlRunner, responsibleId: string, input: VisitInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (input.clientId && !(await findOwnedClient(run, responsibleId, input.clientId))) {
    return { ok: false, error: "Cliente não encontrado." };
  }

  const [created] = await run(
    `INSERT INTO b2b_visits (id, responsible_id, client_id, store_name, contact_name, phone, result, send_catalog, sales_chance, important, return_on, latitude, longitude, accuracy_m)
     VALUES (COALESCE($1::uuid, gen_random_uuid()), $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10, $11::date, $12, $13, $14)
     ON CONFLICT (id) DO UPDATE SET
       client_id = EXCLUDED.client_id, store_name = EXCLUDED.store_name, contact_name = EXCLUDED.contact_name, phone = EXCLUDED.phone,
       result = EXCLUDED.result, send_catalog = EXCLUDED.send_catalog, sales_chance = EXCLUDED.sales_chance, important = EXCLUDED.important,
       return_on = EXCLUDED.return_on, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, accuracy_m = EXCLUDED.accuracy_m, updated_at = now()
     WHERE b2b_visits.responsible_id = EXCLUDED.responsible_id
     RETURNING id`,
    [
      input.id,
      responsibleId,
      input.clientId,
      input.storeName,
      input.contactName,
      input.phone,
      input.result,
      input.sendCatalog,
      input.salesChance,
      input.important,
      input.returnOn,
      input.location?.latitude ?? null,
      input.location?.longitude ?? null,
      input.location?.accuracyM ?? null,
    ]
  );

  // Sem linha: o id já é de outro vendedor.
  return created ? { ok: true, id: String(created.id) } : { ok: false, error: "Não foi possível salvar. Tente de novo." };
}

const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);
const text = (value: unknown) => (value === null || value === undefined ? null : String(value));
const number = (value: unknown) => (value === null || value === undefined ? null : Number(value));

/** Visitas do vendedor, da mais nova para a mais antiga. */
export async function listVisits(run: SqlRunner, responsibleId: string, limit = 1000): Promise<Visit[]> {
  if (!isUuid(responsibleId)) return [];

  const rows = await run(
    `SELECT id, client_id, store_name, contact_name, phone, result, send_catalog, catalog_sent_at, to_char(return_on, 'YYYY-MM-DD') AS return_day,
            sales_chance, important, followup_done_at, latitude, longitude, accuracy_m, created_at
       FROM b2b_visits WHERE responsible_id = $1::uuid ORDER BY created_at DESC LIMIT $2`,
    [responsibleId, limit]
  );

  return rows.map((row) => ({
    id: String(row.id),
    clientId: text(row.client_id),
    storeName: String(row.store_name),
    contactName: text(row.contact_name),
    phone: text(row.phone),
    result: text(row.result),
    sendCatalog: row.send_catalog === true,
    catalogSentAt: iso(row.catalog_sent_at),
    returnOn: text(row.return_day),
    salesChance: row.sales_chance === true,
    important: row.important === true,
    doneAt: iso(row.followup_done_at),
    latitude: number(row.latitude),
    longitude: number(row.longitude),
    accuracyM: number(row.accuracy_m),
    createdAt: iso(row.created_at)!,
  }));
}

/** Ações do relatório, só nas visitas do próprio vendedor. false = não encontrada. */
export async function updateVisit(run: SqlRunner, responsibleId: string, id: string, action: VisitAction, returnOn: string | null = null): Promise<boolean> {
  if (!isUuid(responsibleId) || !isUuid(id)) return false;

  const set = {
    catalog_sent: "catalog_sent_at = COALESCE(catalog_sent_at, now())",
    done: "followup_done_at = COALESCE(followup_done_at, now())",
    reschedule: "return_on = $3::date, followup_done_at = NULL",
  }[action];
  const rows = await run(
    `UPDATE b2b_visits SET ${set}, updated_at = now() WHERE id = $1::uuid AND responsible_id = $2::uuid RETURNING id`,
    action === "reschedule" ? [id, responsibleId, returnOn] : [id, responsibleId]
  );

  return rows.length > 0;
}

/** Números do card no início do painel; null se as visitas ainda não foram ativadas. */
export async function visitReminders(run: SqlRunner, responsibleId: string, today: string): Promise<{ due: number; catalog: number } | null> {
  if (!(await visitsReady(run))) return null;

  const report = buildVisitReport(await listVisits(run, responsibleId), today);

  return { due: report.due.length, catalog: report.catalog.length };
}
