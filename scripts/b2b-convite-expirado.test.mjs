// Item 57: quem já se cadastrou e volta pelo link inicial (expirado, revogado ou usado) é mandado ao login.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { B2B_LOGIN_LABEL, INVITE_LINK_MESSAGES, INVITE_LINK_TITLES } from "../src/lib/b2b/invite-messages.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("todo aviso de link que não abre manda quem já se cadastrou para o login", () => {
  assert.equal(B2B_LOGIN_LABEL, "bioflorais.com.br/b2b/login");
  for (const reason of ["invalid", "expired", "revoked", "used"]) {
    assert.ok(INVITE_LINK_MESSAGES[reason].includes(`Se você já fez o cadastro, entre em ${B2B_LOGIN_LABEL}`), reason);
    assert.ok(INVITE_LINK_TITLES[reason], reason);
  }
  assert.match(INVITE_LINK_MESSAGES.expired, /expirou/);
  assert.equal(INVITE_LINK_TITLES.expired, "Link expirado");
});

test("quem ainda não se cadastrou (ou esqueceu a senha) continua sabendo que precisa de um link novo", () => {
  assert.match(INVITE_LINK_MESSAGES.expired, /peça um link novo ao administrador/);
  assert.match(INVITE_LINK_MESSAGES.revoked, /link mais recente/);
});

test("tela, resposta do envio e formulário usam o mesmo texto e levam ao login", () => {
  const page = read("src/app/b2b/convite/[token]/page.tsx");
  const route = read("src/app/api/b2b/invites/accept/route.ts");
  const form = read("src/app/b2b/convite/[token]/InviteForm.tsx");
  assert.ok(page.includes("INVITE_LINK_MESSAGES[lookup.reason]") && page.includes('href="/b2b/login"'));
  assert.ok(route.includes("INVITE_LINK_MESSAGES[lookup.reason]") && !route.includes("INVITE_ERRORS"));
  assert.ok(form.includes("error.includes(B2B_LOGIN_LABEL)") && form.includes('href="/b2b/login"'));
});
