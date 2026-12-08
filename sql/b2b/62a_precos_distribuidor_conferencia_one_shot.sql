-- ============================================================================
-- BIO FLORAIS — 62a: CONFERENCIA dos precos exclusivos por distribuidor (item 105). Projeto Neon: bio-florais.
-- SOMENTE LEITURA, uma linha JSON. Rode ANTES e DEPOIS do 62b.
--   antes:  tabela_precos_existe = false, pode_prosseguir = true
--   depois: tabela_precos_existe = true,  colunas = 15, regras_ativas = 0
-- ============================================================================
SELECT json_build_object(
  'tabela_clientes_existe', to_regclass('public.b2b_clients') IS NOT NULL,
  'tabela_linhas_existe', to_regclass('public.b2b_commercial_groups') IS NOT NULL,
  'tabela_produtos_existe', to_regclass('public.products') IS NOT NULL,
  'tabela_precos_existe', to_regclass('public.b2b_client_special_prices') IS NOT NULL,
  'colunas', (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'b2b_client_special_prices'),
  'colunas_esperadas_depois', 15,
  'regras_ativas', CASE WHEN to_regclass('public.b2b_client_special_prices') IS NULL THEN NULL
                        ELSE (xpath('/row/c/text()', query_to_xml('SELECT count(*) AS c FROM b2b_client_special_prices WHERE active', false, true, '')))[1]::text::int END,
  'pode_prosseguir', to_regclass('public.b2b_clients') IS NOT NULL AND to_regclass('public.b2b_commercial_groups') IS NOT NULL
                     AND to_regclass('public.products') IS NOT NULL
) AS conferencia_precos_distribuidor;
