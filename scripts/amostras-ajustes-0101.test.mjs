/*
 * #92 (01/01): página de amostras da criadora. CEP preenche o endereço (mesma consulta do checkout, nunca trava);
 * itens por linha com foto e saldo; "Quer ver as outras linhas?" volta sem perder nada; carrinho mudou = frete refeito.
 * ViaCEP falso: nada sai daqui. Bio (01/01): mesmo ajuste da My Pet (f482d04), no modelo da Bio (id, label, bought por lista).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const { lookupCepAddress, formatCepDigits, CEP_LOOKUP_MESSAGES } = await import("../src/lib/cep-lookup.ts");
const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const screen = read("src/components/samples/SampleStore.tsx");

const fakeFetch = (body, ok = true) => {
  const calls = [];
  const fn = async (url) => { calls.push(url); return { ok, json: async () => body }; };
  fn.calls = calls;
  return fn;
};

test("CEP: mesma consulta do checkout (ViaCEP) e preenche rua, bairro, cidade e UF", async () => {
  const fetcher = fakeFetch({ cep: "01001-000", logradouro: "Praça da Sé", bairro: "Sé", localidade: "São Paulo", uf: "sp" });
  const found = await lookupCepAddress("01001000", fetcher);
  assert.equal(fetcher.calls[0], "https://viacep.com.br/ws/01001000/json/");
  assert.match(read("src/app/checkout/page.tsx"), /https:\/\/viacep\.com\.br\/ws\/\$\{\w+\}\/json\//, "o checkout usa a mesma URL");
  assert.deepEqual(found, { ok: true, address: { cep: "01001-000", street: "Praça da Sé", district: "Sé", city: "São Paulo", state: "SP" } });
});

test("CEP: falha nunca trava (inválido, não encontrado, fora do ar, sem rede)", async () => {
  assert.deepEqual(await lookupCepAddress("123", fakeFetch({})), { ok: false, reason: "invalid" });
  assert.deepEqual(await lookupCepAddress("99999-999", fakeFetch({ erro: true })), { ok: false, reason: "not_found" });
  assert.deepEqual(await lookupCepAddress("99999-999", fakeFetch({}, false)), { ok: false, reason: "unavailable" });
  assert.deepEqual(await lookupCepAddress("99999-999", async () => { throw new Error("rede"); }), { ok: false, reason: "unavailable" });
  assert.match(CEP_LOOKUP_MESSAGES.unavailable, /preencher o endereço manualmente/);
  assert.equal(formatCepDigits("01001000"), "01001-000");
  assert.equal(formatCepDigits("0100"), "0100");
});

test("tela: CEP busca sozinho, não apaga número/complemento e os campos seguem editáveis", () => {
  assert.match(screen, /lookupCepAddress\(digits\)/);
  assert.match(screen, /setForm\(\(current\) => \(\{ \.\.\.current, cep: found\.address\.cep, street, district, city, state \}\)\)/, "só rua, bairro, cidade, UF e CEP");
  assert.match(screen, /if \(lastCep\.current !== digits\) return;/, "resposta velha não sobrescreve CEP novo");
  assert.doesNotMatch(screen, /<input[^>]*readOnly/, "nenhum campo do endereço travado (só o código Pix é de leitura)");
  // Frete continua sendo refeito quando CEP, UF ou CPF mudam.
  assert.match(screen, /const REQUOTE: ReadonlyArray<keyof Form> = \["cep", "state", "cpf"\];/);
});

test("tela: itens por linha, com foto, saldo e esgotado", () => {
  assert.match(screen, /data-testid="sample-line"/);
  assert.match(screen, /aria-expanded=\{isOpen\}/);
  assert.match(screen, /Ainda pode levar \$\{take\}/);
  assert.match(screen, /Esgotado para você/);
  assert.match(screen, /const ordered = \[\.\.\.sections\.filter\(\(section\) => !soldOut\(section\)\), \.\.\.sections\.filter\(soldOut\)\];/, "esgotadas por último");
});

test("tela: 'Quer ver as outras linhas?' volta sem perder seleção nem dados, e o frete é refeito se o carrinho mudar", () => {
  assert.match(screen, /Quer ver as outras linhas\?/);
  assert.match(screen, /function showLine\(key: string\) \{\r?\n\s+setOpen\(\(current\) => new Set\(current\)\.add\(key\)\);\r?\n\s+setFocusLine\(key\);\r?\n\s+setCheckout\(false\);\r?\n\s+\}/, "só troca a tela");
  assert.doesNotMatch(screen, /setQty\(\{\}\)|setForm\(EMPTY\)/, "nunca limpa itens nem dados");
  assert.match(screen, /if \(!checkout \|\| !quotedFor \|\| quotedFor === cartKey \|\| busy \|\| !complete \|\| !items\.length\) return;/);
  assert.match(screen, /void calculate\(\);\r?\n[^\n]*\r?\n\s+\}, \[checkout, cartKey\]\);/);
});

test("nada de preço, limite, prazo ou frete mudou na tela", () => {
  assert.match(screen, /disabled=\{chosen >= 1 \|\| already \|\| left\(section, product\) < 1\}/, "1 por versão e limites");
  assert.match(screen, /post\("\/api\/amostras-criadora\/quote", \{ items, cep: form\.cep, state: form\.state, cpf: form\.cpf \}\)/, "frete real do servidor");
  assert.doesNotMatch(screen, /frete grátis|subs[ií]dio|cupom aplicado/i);
});

test("375 px: nada flutuante cobre o rodapé das amostras (barra de linhas, convite de criadora e sacola)", () => {
  const hide = read("src/components/layout/HideOnB2B.tsx");
  assert.match(hide, /pathname === "\/amostras-criadora"/);
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /<HideOnB2B hideOnProductMobile>\s*<UgcFloatingButton \/>\s*<MobileLineBar \/>\s*<\/HideOnB2B>/);
  assert.match(layout, /<HideOnB2B>\s*<GlobalCartButton \/>/);
});

test("Bio: textos e regras próprios ficam (1 por versão, reembolso por produto, preço fixo sem riscado, WhatsApp)", () => {
  assert.match(screen, /data-testid="sample-one-per-version"/);
  assert.match(screen, /você recebe de volta o valor pago pela amostra de cada produto vendido/);
  assert.match(screen, /\{!section\.fixedPrice && <s/);
  assert.match(screen, /\(21\) 3955-3713/);
  assert.match(screen, /post\("\/api\/amostras-criadora\/orders"/);
});
