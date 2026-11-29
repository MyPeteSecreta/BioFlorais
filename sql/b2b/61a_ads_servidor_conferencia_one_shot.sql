-- ============================================================================
-- BIO FLORAIS — 61a: CONFERENCIA do aviso de venda do ChatGPT Ads pelo SERVIDOR. Projeto Neon: bio-florais.
-- SOMENTE LEITURA, uma linha JSON, sem dado pessoal. Rode ANTES e DEPOIS do 61b (e depois, para acompanhar).
--   antes do 61b: coluna_servidor = false    depois: coluna_servidor = true
-- ============================================================================
SELECT json_build_object(
  'colunas_do_44b', (SELECT count(*) FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'orders' AND column_name IN ('oppref', 'ads_event_id', 'ads_tag_sent_at')),
  'colunas_do_44b_esperadas', 3,
  'coluna_servidor', EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'ads_server_sent_at'),
  'pedidos_pagos_30_dias_com_codigo_do_anuncio', (SELECT count(*) FROM orders o
      WHERE o.status IN ('paid', 'approved') AND o.created_at > now() - interval '30 days' AND to_jsonb(o) ->> 'oppref' IS NOT NULL),
  'avisos_pelo_navegador_30_dias', (SELECT count(*) FROM orders o
      WHERE o.created_at > now() - interval '30 days' AND to_jsonb(o) ->> 'ads_tag_sent_at' IS NOT NULL),
  'avisos_pelo_servidor_30_dias', (SELECT count(*) FROM orders o
      WHERE o.created_at > now() - interval '30 days' AND to_jsonb(o) ->> 'ads_server_sent_at' IS NOT NULL),
  'pode_prosseguir', to_regclass('public.orders') IS NOT NULL
) AS conferencia_ads_servidor;
