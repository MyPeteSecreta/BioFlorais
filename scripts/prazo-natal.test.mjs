/*
 * Prazo de entrega de Natal (Luis, 10/12/2026): 18–22/12 +10 dias; 23–25/12 +7; 26–30/12 +4;
 * 31/12 e 01/01 +3 (Luis, 11/12); fora disso (a partir de 02/01), normal.
 * Horário de São Paulo (UTC-3): "17/12 23h59 em SP" = 18/12 02h59 UTC.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { diasExtrasNatal, prazoComNatal, diaEmSaoPaulo, NATAL_FAIXAS } from "../src/lib/shipping/prazo-natal.ts";

const sp = (iso) => new Date(`${iso}-03:00`); // hora de São Paulo

test("limites de cada faixa, no horário de São Paulo", () => {
  assert.equal(diasExtrasNatal(sp("2026-12-17T23:59:59")), 0);
  assert.equal(diasExtrasNatal(sp("2026-12-18T00:00:00")), 10);
  assert.equal(diasExtrasNatal(sp("2026-12-22T23:59:59")), 10);
  assert.equal(diasExtrasNatal(sp("2026-12-23T00:00:00")), 7);
  assert.equal(diasExtrasNatal(sp("2026-12-25T23:59:59")), 7);
  assert.equal(diasExtrasNatal(sp("2026-12-26T00:00:00")), 4);
  assert.equal(diasExtrasNatal(sp("2026-12-30T23:59:59")), 4);
  assert.equal(diasExtrasNatal(sp("2026-12-31T00:00:00")), 3);
  assert.equal(diasExtrasNatal(sp("2026-12-31T23:59:59")), 3);
  assert.equal(diasExtrasNatal(sp("2027-01-01T00:00:00")), 3); // a faixa atravessa a virada do ano
  assert.equal(diasExtrasNatal(sp("2027-01-01T23:59:59")), 3);
  assert.equal(diasExtrasNatal(sp("2027-01-02T00:00:00")), 0);
});

test("o fuso é o de São Paulo, não o do servidor (UTC)", () => {
  // 18/12 01h UTC ainda é 17/12 22h em SP: sem acréscimo.
  assert.equal(diaEmSaoPaulo(new Date("2026-12-18T01:00:00Z")), "2026-12-17");
  assert.equal(diasExtrasNatal(new Date("2026-12-18T01:00:00Z")), 0);
  // 31/12 02h UTC ainda é 30/12 23h em SP: +4.
  assert.equal(diasExtrasNatal(new Date("2026-12-31T02:00:00Z")), 4);
  // 02/01 02h UTC ainda é 01/01 23h em SP: +3; 02/01 03h UTC já é 02/01 00h em SP: normal.
  assert.equal(diasExtrasNatal(new Date("2027-01-02T02:00:00Z")), 3);
  assert.equal(diasExtrasNatal(new Date("2027-01-02T03:00:00Z")), 0);
});

test("fora do Natal o prazo fica igual; dentro, soma", () => {
  assert.equal(prazoComNatal(5, sp("2026-12-10T12:00:00")), 5);
  assert.equal(prazoComNatal(5, sp("2026-12-19T12:00:00")), 15);
  assert.equal(prazoComNatal(5, sp("2026-12-24T12:00:00")), 12);
  assert.equal(prazoComNatal(5, sp("2026-12-28T12:00:00")), 9);
  assert.equal(prazoComNatal(5, sp("2026-12-31T12:00:00")), 8);
  assert.equal(prazoComNatal(5, sp("2027-01-01T12:00:00")), 8);
  assert.equal(prazoComNatal(5, sp("2027-01-02T12:00:00")), 5);
  assert.equal(prazoComNatal(0, sp("2026-12-19T12:00:00")), 0); // prazo desconhecido não vira 10
});

test("datas num lugar só e a cotação do Melhor Envio usa a regra", () => {
  assert.equal(NATAL_FAIXAS.length, 4);
  const me = fs.readFileSync("src/lib/shipping/melhorenvio.ts", "utf8");
  assert.match(me, /etaDays: prazoComNatal\(/);
});
