-- ============================================================================
-- BIO FLORAIS — 62b: PRECOS EXCLUSIVOS POR DISTRIBUIDOR (item 105). SOMENTE ADITIVO, idempotente, transacao unica, termina em "ok".
-- Neon: projeto bio-florais. Ordem: backup -> 62a (antes) -> 62b -> 62a (depois) -> publicar o codigo.
-- Cria 1 tabela nova e 3 indices. Nenhuma tabela ou dado existente muda.
-- Sem esta tabela o site continua igual: nenhum preco exclusivo e a aba do admin avisa que falta o SQL.
-- Regra: (linha OU produto) e (desconto % OU preco fixo). Nada se apaga: "desativar" = active false.
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS b2b_client_special_prices (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id            uuid NOT NULL REFERENCES b2b_clients(id),
  commercial_group_id  uuid REFERENCES b2b_commercial_groups(id),
  product_id           uuid REFERENCES products(id),
  discount_percent     numeric(5,2),
  fixed_price_cents    integer,
  starts_at            timestamptz,
  ends_at              timestamptz,
  note                 text,
  active               boolean NOT NULL DEFAULT true,
  created_by           text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  deactivated_by       text,
  deactivated_at       timestamptz,
  CONSTRAINT b2b_csp_target_chk CHECK ((commercial_group_id IS NULL) <> (product_id IS NULL)),
  CONSTRAINT b2b_csp_value_chk CHECK ((discount_percent IS NULL) <> (fixed_price_cents IS NULL)),
  CONSTRAINT b2b_csp_percent_chk CHECK (discount_percent IS NULL OR (discount_percent > 0 AND discount_percent < 100)),
  CONSTRAINT b2b_csp_fixed_chk CHECK (fixed_price_cents IS NULL OR fixed_price_cents > 0),
  CONSTRAINT b2b_csp_dates_chk CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS b2b_csp_client_idx ON b2b_client_special_prices (client_id) WHERE active;
-- Uma regra ATIVA por cliente + produto e por cliente + linha (a tela troca a antiga ao salvar uma nova).
CREATE UNIQUE INDEX IF NOT EXISTS b2b_csp_client_product_uq ON b2b_client_special_prices (client_id, product_id) WHERE active AND product_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS b2b_csp_client_group_uq ON b2b_client_special_prices (client_id, commercial_group_id) WHERE active AND commercial_group_id IS NOT NULL;

COMMIT;

SELECT 'ok' AS resultado;
