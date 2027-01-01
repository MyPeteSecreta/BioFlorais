-- ============================================================================
-- BIO FLORAIS - CONTAGEM INTERNA ANONIMA DO FUNIL (b2c_contagem_funil.sql, TEC-3032). ASCII. SOMENTE ADITIVO, idempotente,
-- uma transacao, sem UPDATE/DELETE/DROP, termina em "ok". Neon: banco da BIO FLORAIS (NAO rodar no banco da My Pet nem da Secreta: colunas diferentes).
-- NAO EXECUTAR sem: backup, a conferencia b2c_contagem_funil_conferencia.sql (pasta sql/) colada ANTES e DEPOIS, e o OK do Luis.
--
--   site_funnel_counts: SO CONTADORES por dia (Brasilia) + etapa + origem + campanha + anuncio + aparelho + produto
--   (na Bio o produto e SO o codigo neutro do catalogo, ex.: BF0001, ou "outros"; nunca o nome do floral).
--   Nenhum dado pessoal: sem IP, navegador, cookie, codigo da pessoa, e-mail ou codigo de clique (gclid/fbclid).
--   O site so grava com a chave CONTAGEM_FUNIL=1 (Vercel). Sem a chave ou sem a tabela, o site fica igual.
--   Nao toca em nenhuma tabela existente (checkout_etapas e orders ficam como estao).
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS "site_funnel_counts" (
  "day"         date      NOT NULL,
  "step"        text      NOT NULL CHECK ("step" IN ('entrada','pagina','produto','sacola','frete','checkout')),
  "source"      text      NOT NULL DEFAULT 'direto' CHECK (char_length("source") <= 40),
  "campaign"    text      NOT NULL DEFAULT '' CHECK (char_length("campaign") <= 40),
  "content"     text      NOT NULL DEFAULT '' CHECK (char_length("content") <= 40),
  "device"      text      NOT NULL CHECK ("device" IN ('celular','computador')),
  "product"     text      NOT NULL DEFAULT '' CHECK (char_length("product") <= 80),
  "count"       integer   NOT NULL DEFAULT 0,
  "value_cents" bigint    NOT NULL DEFAULT 0,
  "updated_at"  timestamp NOT NULL DEFAULT now(),
  PRIMARY KEY ("day", "step", "source", "campaign", "content", "device", "product")
);

CREATE INDEX IF NOT EXISTS "site_funnel_counts_day_idx" ON "site_funnel_counts" ("day");

COMMIT;

SELECT 'ok' AS resultado;
