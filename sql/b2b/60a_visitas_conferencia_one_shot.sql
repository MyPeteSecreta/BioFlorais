-- ============================================================================
-- BIO FLORAIS — 60a: CONFERENCIA das visitas dos vendedores (item 44). Projeto Neon: bio-florais.
-- SOMENTE LEITURA, uma linha JSON. Rode ANTES e DEPOIS do 60b.
--   antes:  tabela_visitas_existe = false, pode_prosseguir = true
--   depois: tabela_visitas_existe = true,  colunas = 18
-- ============================================================================
SELECT json_build_object(
  'tabela_vendedores_existe', to_regclass('public.b2b_responsibles') IS NOT NULL,
  'tabela_clientes_existe', to_regclass('public.b2b_clients') IS NOT NULL,
  'tabela_visitas_existe', to_regclass('public.b2b_visits') IS NOT NULL,
  'colunas', (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'b2b_visits'),
  'colunas_esperadas_depois', 18,
  'pode_prosseguir', to_regclass('public.b2b_responsibles') IS NOT NULL AND to_regclass('public.b2b_clients') IS NOT NULL
) AS conferencia_visitas;
