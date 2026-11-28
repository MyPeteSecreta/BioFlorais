/*
 * Item 44: visitas dos vendedores, com o SQL real (PGlite): antes do SQL nada quebra; cada vendedor só vê e muda
 * as dele; reenvio não duplica; relatório (voltar, catálogo, quem chamar); localização só quando o vendedor marca.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";

const server = await import("../src/lib/b2b/visits.ts");
const view = await import("../src/lib/b2b/visits-view.ts");

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const UUID = (n) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;
const [ANA, BIA, CLIENTE_ANA, V1, V2, V3] = [1, 2, 3, 11, 12, 13].map(UUID);
const TODAY = "2026-11-28";

async function database({ withVisits = true } = {}) {
  const pg = new PGlite();
  await pg.exec(`
    CREATE TABLE b2b_responsibles (id uuid PRIMARY KEY, name text, status text);
    CREATE TABLE b2b_clients (id uuid PRIMARY KEY, display_name text, contact_name text, email text, phone text);
    CREATE TABLE b2b_client_relationships (client_id uuid, responsible_id uuid, active boolean DEFAULT true, unlinked_at timestamp);
    INSERT INTO b2b_responsibles VALUES ('${ANA}', 'Ana', 'active'), ('${BIA}', 'Bia', 'active');
    INSERT INTO b2b_clients (id, display_name) VALUES ('${CLIENTE_ANA}', 'Loja da Ana');
    INSERT INTO b2b_client_relationships (client_id, responsible_id) VALUES ('${CLIENTE_ANA}', '${ANA}');
  `);
  if (withVisits) await pg.exec(read("sql/b2b/60b_visitas.sql"));

  return { pg, run: async (text, params = []) => (await pg.query(text, params)).rows };
}

const input = (body) => {
  const parsed = server.parseVisitInput(body, TODAY);
  assert.ok(parsed.ok, parsed.error);

  return parsed.value;
};

test("antes do SQL: visitas desligadas, sem erro; 60a lê antes e depois; 60b é aditivo e pode rodar de novo", async () => {
  const { pg, run } = await database({ withVisits: false });
  assert.equal(await server.visitsReady(run), false);
  assert.equal(await server.visitReminders(run, ANA, TODAY), null);
  const check = async () => (await run(read("sql/b2b/60a_visitas_conferencia_one_shot.sql")))[0].conferencia_visitas;
  const before = await check();
  assert.deepEqual([before.tabela_visitas_existe, before.pode_prosseguir], [false, true]);

  const sql = read("sql/b2b/60b_visitas.sql");
  await pg.exec(sql);
  await pg.exec(sql);
  const after = await check();
  assert.deepEqual([after.tabela_visitas_existe, after.colunas], [true, 18]);
  assert.equal(await server.visitsReady(run), true);
  assert.ok(!/^\s*(DROP|DELETE|TRUNCATE|UPDATE|ALTER)\b/im.test(sql) && sql.includes("BEGIN;") && sql.includes("COMMIT;"));
  await pg.close();
});

test("entrada: loja obrigatória; telefone e data conferidos; localização só se vier válida", () => {
  assert.equal(server.parseVisitInput({ storeName: "  " }, TODAY).ok, false);
  assert.equal(server.parseVisitInput({ storeName: "L", phone: "123" }, TODAY).ok, false);
  for (const returnOn of ["2026-11-27", "2026-02-31", "amanhã"]) assert.equal(server.parseVisitInput({ storeName: "L", returnOn }, TODAY).ok, false, returnOn);
  const value = input({ storeName: "L", phone: "(21) 99999-8888", returnOn: TODAY, sendCatalog: "sim" });
  assert.deepEqual([value.phone, value.returnOn, value.sendCatalog, value.location], ["21999998888", TODAY, false, null]);
  assert.equal(input({ storeName: "L", location: { latitude: 200, longitude: 0 } }).location, null);
  assert.deepEqual(input({ storeName: "L", location: { latitude: -22.90000012, longitude: -43.2, accuracy: 12.6 } }).location, { latitude: -22.9, longitude: -43.2, accuracyM: 13 });
});

test("cada vendedor só vê e muda as próprias; reenvio não duplica; cliente de outro vendedor é recusado", async () => {
  const { pg, run } = await database();
  const body = { id: V1, storeName: "Loja da Ana", clientId: CLIENTE_ANA, result: "primeira", sendCatalog: true, returnOn: TODAY, location: { latitude: -22.9, longitude: -43.2, accuracy: 10 } };
  assert.ok((await server.createVisit(run, ANA, input(body))).ok);
  assert.ok((await server.createVisit(run, ANA, input({ ...body, result: "corrigida" }))).ok);
  assert.equal((await run(`SELECT count(*)::int AS n FROM b2b_visits`))[0].n, 1);

  assert.equal((await server.createVisit(run, BIA, input({ ...body, clientId: null, result: "invasão" }))).ok, false, "id de outro vendedor");
  assert.equal((await server.createVisit(run, BIA, input({ id: V2, storeName: "X", clientId: CLIENTE_ANA }))).error, "Cliente não encontrado.");
  assert.deepEqual(await server.listVisits(run, BIA), []);

  const [visit] = await server.listVisits(run, ANA);
  assert.deepEqual([visit.result, visit.returnOn, visit.latitude, visit.accuracyM, visit.clientId], ["corrigida", TODAY, -22.9, 10, CLIENTE_ANA]);

  assert.equal(await server.updateVisit(run, BIA, V1, "done"), false);
  assert.deepEqual(await server.visitReminders(run, ANA, TODAY), { due: 1, catalog: 1 });
  assert.ok(await server.updateVisit(run, ANA, V1, "done"));
  assert.deepEqual(await server.visitReminders(run, ANA, TODAY), { due: 0, catalog: 1 }, "catálogo continua pendente");
  assert.ok(await server.updateVisit(run, ANA, V1, "catalog_sent"));
  assert.ok(await server.updateVisit(run, ANA, V1, "reschedule", "2026-12-05"));
  const [after] = await server.listVisits(run, ANA);
  assert.deepEqual([after.returnOn, after.doneAt, Boolean(after.catalogSentAt)], ["2026-12-05", null, true]);

  // limpeza de dados: apagar cliente solta o vínculo; apagar vendedor leva as visitas dele
  await run(`DELETE FROM b2b_clients WHERE id = $1`, [CLIENTE_ANA]);
  assert.equal((await server.listVisits(run, ANA))[0].clientId, null);
  await run(`DELETE FROM b2b_responsibles WHERE id = $1`, [ANA]);
  assert.equal((await run(`SELECT count(*)::int AS n FROM b2b_visits`))[0].n, 0);
  await pg.close();
});

test("relatório: voltar hoje e atrasadas, próximas, catálogo, quem chamar (importantes primeiro)", () => {
  const base = { sendCatalog: false, catalogSentAt: null, returnOn: null, salesChance: false, important: false, doneAt: null };
  const report = view.buildVisitReport(
    [
      { ...base, id: V1, returnOn: "2026-11-30", salesChance: true },
      { ...base, id: V2, returnOn: "2026-11-20", important: true, sendCatalog: true },
      { ...base, id: V3, returnOn: TODAY, doneAt: "x", important: true },
    ],
    TODAY
  );
  assert.deepEqual(
    [report.due, report.upcoming, report.catalog, report.call].map((list) => list.map((visit) => visit.id)),
    [[V2], [V1], [V2], [V2, V1]]
  );
  assert.equal(view.todaySaoPaulo(new Date("2026-11-29T01:30:00Z")), TODAY, "dia de Brasília");
  assert.equal(view.addDays(TODAY, 7), "2026-12-05");
  assert.equal(view.catalogMessage("Maria Silva", "https://x/p"), "Olá, Maria! Aqui está o catálogo da Bio Florais com preço de lojista: https://x/p");
});

test("telas e rotas: sessão obrigatória, localização só no toque do botão, menu e card só depois do SQL", () => {
  for (const route of ["src/app/api/b2b/visits/route.ts", "src/app/api/b2b/visits/[id]/route.ts"]) {
    const source = read(route);
    assert.ok(source.includes("requireResponsible(request)") && source.includes("visitsReady(run)") && source.includes("status: 503"), route);
  }
  const screen = read("src/components/b2b/VisitsScreen.tsx");
  assert.equal(screen.split("getCurrentPosition").length, 2);
  assert.ok(screen.includes("onClick={locate}") && !screen.includes("useEffect"), "nada pede localização sozinho");
  for (const label of ["Enviar catálogo", "Voltar semana que vem", "Chance de venda", "Importante"]) assert.ok(screen.includes(label), label);
  assert.ok(read("src/app/b2b/painel/layout.tsx").includes("{showVisits && ("));
  assert.ok(read("src/app/b2b/painel/page.tsx").includes("visitReminders(getAppSqlRunner(), responsible.id, todaySaoPaulo()).catch(() => null)"));
});
