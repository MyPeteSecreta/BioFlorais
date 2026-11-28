-- ============================================================================
-- BIO FLORAIS — 60b: VISITAS DOS VENDEDORES (item 44). SOMENTE ADITIVO, idempotente, transacao unica, termina em "ok".
-- Neon: projeto bio-florais. Ordem: backup -> 60a (antes) -> 60b -> 60a (depois) -> publicar o codigo.
-- Cria 1 tabela nova e 1 indice. Nenhuma tabela ou dado existente muda.
-- Sem esta tabela o site continua funcionando: o menu e o card "Visitas" simplesmente nao aparecem.
-- Apagar um vendedor (limpeza de demonstracao) leva as visitas dele; apagar um cliente so solta o vinculo.
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS b2b_visits (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  responsible_id    uuid NOT NULL REFERENCES b2b_responsibles(id) ON DELETE CASCADE,
  client_id         uuid REFERENCES b2b_clients(id) ON DELETE SET NULL,
  store_name        text NOT NULL,
  contact_name      text,
  phone             text,
  result            text,
  send_catalog      boolean NOT NULL DEFAULT false,
  catalog_sent_at   timestamptz,
  return_on         date,
  sales_chance      boolean NOT NULL DEFAULT false,
  important         boolean NOT NULL DEFAULT false,
  followup_done_at  timestamptz,
  latitude          double precision,
  longitude         double precision,
  accuracy_m        integer,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS b2b_visits_responsible_idx ON b2b_visits (responsible_id, created_at DESC);

COMMIT;

SELECT 'ok' AS resultado;
