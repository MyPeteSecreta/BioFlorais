-- ============================================================================
-- BIO FLORAIS - 64b: CONTRA ABUSO NAS AMOSTRAS (ACA-3064). SOMENTE ADITIVO, idempotente, transacao unica, termina em "ok".
-- NAO RODAR ainda: so depois da Academia nova no ar com o SQL 16 e da ordem da Mestre/Luis.
-- Neon: projeto bio-florais. Ordem: backup -> 64a (antes) -> este arquivo -> 64a (depois) -> codigo -> ligar a chave.
-- 1 coluna nova em creator_sample_orders (vazia = "nao") e 1 tabela nova. Nenhum dado existente muda.
-- Volta: 64c_contra_abuso_amostras_volta.sql (so se a Mestre mandar).
-- Conferido no schema da Bio: addresses(cep, number), orders(shipping_address_id, customer_id, status), customers(email, phone).
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

-- Trava de banco errado: precisa do 63b (amostras) e da linha Virtudes Divinas, que so existe na Bio.
DO $$
BEGIN
  IF to_regclass('public.creator_sample_orders') IS NULL
     OR to_regclass('public.addresses') IS NULL
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns
                     WHERE table_schema = 'public' AND table_name = 'addresses' AND column_name = 'number')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns
                     WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'line_slug')
     OR NOT EXISTS (SELECT 1 FROM products WHERE line_slug = 'virtudes-divinas') THEN
    RAISE EXCEPTION '64b: este nao parece ser o banco da Bio Florais com o 63b. Nada foi aplicado.';
  END IF;
END $$;

-- Resposta da Academia na compra da amostra: a criadora tem Instagram E TikTok bem formados. Vazio (pedidos antigos) = nao.
ALTER TABLE creator_sample_orders ADD COLUMN IF NOT EXISTS two_valid_profiles boolean;

-- Mesmo endereco (CEP + numero) com CPF diferente e sem dois perfis validos nas duas: a equipe confere e libera no painel.
CREATE TABLE IF NOT EXISTS creator_sample_reviews (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id       text NOT NULL,
  cpf              text NOT NULL CHECK (cpf ~ '^[0-9]{11}$'),
  cep              text NOT NULL CHECK (cep ~ '^[0-9]{8}$'),
  number_key       text NOT NULL,
  other_partner_id text,
  status           text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'liberado')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  released_at      timestamptz
);
CREATE INDEX IF NOT EXISTS creator_sample_reviews_partner_idx ON creator_sample_reviews (partner_id, cep, number_key);
CREATE INDEX IF NOT EXISTS creator_sample_reviews_status_idx ON creator_sample_reviews (status, created_at);

COMMIT;
SELECT 'ok' AS resultado;
