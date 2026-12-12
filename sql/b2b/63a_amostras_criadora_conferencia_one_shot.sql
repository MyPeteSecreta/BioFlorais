-- BIO FLORAIS - 63a: conferencia das amostras da criadora. SO LEITURA. Rodar ANTES e DEPOIS do 63b.
-- ANTES: colunas_novas = 0, tabela_nova = false. DEPOIS: colunas_novas = 4, tabela_nova = true, grupos_abertos = 0.
-- produtos_virtudes tem de ser MAIOR que zero (a trava do 63b usa essa linha para reconhecer o banco da Bio).
-- grupos e pedidos_mostruario tem de ser IGUAIS antes e depois.
SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'b2b_showcase_groups' AND column_name LIKE 'creator\_%') AS colunas_novas,
  to_regclass('public.creator_sample_orders') IS NOT NULL AS tabela_nova,
  (SELECT count(*) FROM b2b_showcase_groups) AS grupos,
  (SELECT count(*) FROM b2b_showcase_groups g WHERE to_jsonb(g) ->> 'creator_enabled' = 'true') AS grupos_abertos,
  (SELECT count(*) FROM orders o WHERE to_jsonb(o) ->> 'origin' = 'mostruario') AS pedidos_mostruario,
  (SELECT count(*) FROM products WHERE line_slug = 'virtudes-divinas') AS produtos_virtudes,
  (SELECT value FROM b2b_settings WHERE key = 'showcase_price_percent') AS percentual_mostruario,
  (SELECT value FROM b2b_settings WHERE key = 'showcase_window_days') AS janela_dias;
