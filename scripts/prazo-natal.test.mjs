/*
 * Prazo de entrega de fim de ano (Luis, 17/12/2026; substitui 10/12 e 11/12): 30/12, 31/12 e 01/01 = +3 dias;
 * 02/01 e 03/01 = +1; qualquer outro dia (inclusive 18 a 29/12) = normal.
 * Horário de São Paulo (UTC-3): "17/12 23h59 em SP" = 18/12 02h59 UTC.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { diasExtrasNatal, prazoComNatal, diaEmSaoPaulo, NATAL_FAIXAS } from "../src/lib/shipping/prazo-natal.ts";

const sp = (iso) => new Date(`${iso}-03:00`); // hora de São Paulo

test("viradas de cada faixa, no horário de São Paulo", () => {
  assert.equal(diasExtrasNatal(sp("2026-12-17T23:59:59")), 0);
  assert.equal(diasExtrasNatal(sp("2026-12-18T00:00:00")), 0); // os +10 de 10/12 não existem mais
  assert.equal(diasExtrasNatal(sp("2026-12-24T12:00:00")), 0);
  assert.equal(diasExtrasNatal(sp("2026-12-29T23:59:59")), 0);
  assert.equal(diasExtrasNatal(sp("2026-12-30T00:00:00")), 3);
  assert.equal(diasExtrasNatal(sp("2026-12-31T12:00:00")), 3);
  assert.equal(diasExtrasNatal(sp("2027-01-01T23:59:59")), 3); // a faixa atravessa a virada do ano
  assert.equal(diasExtrasNatal(sp("2027-01-02T00:00:00")), 1);
  assert.equal(diasExtrasNatal(sp("2027-01-03T23:59:59")), 1);
  assert.equal(diasExtrasNatal(sp("2027-01-04T00:00:00")), 0);
});

test("o fuso é o de São Paulo, não o do servidor (UTC)", () => {
  // 30/12 02h UTC ainda é 29/12 23h em SP: normal; 30/12 03h UTC já é 30/12 00h em SP: +3.
  assert.equal(diaEmSaoPaulo(new Date("2026-12-30T02:00:00Z")), "2026-12-29");
  assert.equal(diasExtrasNatal(new Date("2026-12-30T02:00:00Z")), 0);
  assert.equal(diasExtrasNatal(new Date("2026-12-30T03:00:00Z")), 3);
  // 04/01 02h UTC ainda é 03/01 23h em SP: +1; 04/01 03h UTC já é 04/01 00h em SP: normal.
  assert.equal(diasExtrasNatal(new Date("2027-01-04T02:00:00Z")), 1);
  assert.equal(diasExtrasNatal(new Date("2027-01-04T03:00:00Z")), 0);
});

test("fora das faixas o prazo fica igual; dentro, soma", () => {
  assert.equal(prazoComNatal(5, sp("2026-12-19T12:00:00")), 5);
  assert.equal(prazoComNatal(5, sp("2026-12-28T12:00:00")), 5);
  assert.equal(prazoComNatal(5, sp("2026-12-30T12:00:00")), 8);
  assert.equal(prazoComNatal(5, sp("2027-01-01T12:00:00")), 8);
  assert.equal(prazoComNatal(5, sp("2027-01-02T12:00:00")), 6);
  assert.equal(prazoComNatal(5, sp("2027-01-03T12:00:00")), 6);
  assert.equal(prazoComNatal(5, sp("2027-01-04T12:00:00")), 5);
  assert.equal(prazoComNatal(0, sp("2026-12-31T12:00:00")), 0); // prazo desconhecido não vira 3
});

test("datas num lugar só e a cotação do Melhor Envio usa a regra", () => {
  assert.deepEqual(NATAL_FAIXAS, [
    { de: "2026-12-30", ate: "2027-01-01", diasExtras: 3 },
    { de: "2027-01-02", ate: "2027-01-03", diasExtras: 1 },
  ]);
  const me = fs.readFileSync("src/lib/shipping/melhorenvio.ts", "utf8");
  assert.match(me, /etaDays: prazoComNatal\(/);
});
