-- ============================================================================
-- BIO FLORAIS — 61b: aviso de venda do ChatGPT Ads pelo SERVIDOR. Projeto Neon: bio-florais.
-- SOMENTE ADITIVO, idempotente, transacao unica, termina em "ok". Ordem: backup -> 61a -> 61b -> 61a -> publicar.
--   orders.ads_server_sent_at  quando o servidor avisou a venda (uma vez por pedido)
-- Depende das colunas do 44b (oppref, ads_event_id). Sem a coluna o aviso pelo servidor fica desligado; nada quebra.
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE orders ADD COLUMN IF NOT EXISTS ads_server_sent_at timestamptz;

COMMIT;

SELECT 'ok' AS resultado;
