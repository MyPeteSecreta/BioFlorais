-- ============================================================================
-- BIO FLORAIS - 63b: AMOSTRAS DA CRIADORA. SOMENTE ADITIVO, idempotente, transacao unica, termina em "ok".
-- Neon: projeto bio-florais. Ordem: backup -> 63a (antes) -> 63b -> 63a (depois) -> publicar o codigo.
-- Cria 4 colunas em b2b_showcase_groups e 1 tabela nova. Nenhum dado existente muda; o mostruario do vendedor fica igual.
-- Todo grupo nasce FECHADO para criadora (creator_enabled = false).
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

-- Trava de banco errado: sem as tabelas do mostruario da Bio, nada e aplicado.
DO $$
BEGIN
  IF to_regclass('public.b2b_showcase_groups') IS NULL
     OR to_regclass('public.orders') IS NULL
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns
                     WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'origin')
     OR NOT EXISTS (SELECT 1 FROM products WHERE line_slug = 'virtudes-divinas') THEN
    RAISE EXCEPTION '63b: este nao parece ser o banco da Bio Florais. Nada foi aplicado.';
  END IF;
END $$;

ALTER TABLE b2b_showcase_groups ADD COLUMN IF NOT EXISTS creator_enabled boolean NOT NULL DEFAULT false;
-- vazio = limite e periodo do RCA
ALTER TABLE b2b_showcase_groups ADD COLUMN IF NOT EXISTS creator_limit_qty integer CHECK (creator_limit_qty BETWEEN 0 AND 99);
ALTER TABLE b2b_showcase_groups ADD COLUMN IF NOT EXISTS creator_window_days integer CHECK (creator_window_days BETWEEN 1 AND 365);
ALTER TABLE b2b_showcase_groups ADD COLUMN IF NOT EXISTS creator_requires_sale boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS creator_sample_orders (
  order_id     uuid PRIMARY KEY REFERENCES orders(id),
  pass_id      text NOT NULL,
  partner_id   text NOT NULL,
  cpf          text NOT NULL CHECK (cpf ~ '^[0-9]{11}$'),
  created_at   timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz
);
CREATE INDEX IF NOT EXISTS creator_sample_orders_partner_idx ON creator_sample_orders (partner_id, created_at);
CREATE INDEX IF NOT EXISTS creator_sample_orders_cpf_idx ON creator_sample_orders (cpf, created_at);

COMMIT;
SELECT 'ok' AS resultado;
