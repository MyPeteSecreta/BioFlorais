-- BIO FLORAIS - CONFERENCIA da CONTAGEM INTERNA ANONIMA DO FUNIL (SO LEITURA, uma consulta, uma linha JSON, ASCII).
-- Neon: banco da BIO FLORAIS (nunca My Pet/Secreta). Rodar ANTES e DEPOIS de b2c_contagem_funil.sql e colar a celula.
-- Antes: tabela_existe = false, pode_prosseguir = true. Depois: tabela_existe = true, colunas_ok = true, chave_ok = true,
-- indices = 1, colunas_pessoais = 0, pedidos_utm_ok = true, pedidos_colunas_ok = true.
-- pedidos_origin_existe so informa (true = pedido do vendedor/mostruario fica fora do painel; false = nada a excluir).
SELECT json_build_object(
  'tabela_existe', to_regclass('public.site_funnel_counts') IS NOT NULL,
  'colunas', (SELECT json_agg(column_name || ':' || data_type ORDER BY ordinal_position)
                FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'site_funnel_counts'),
  'colunas_ok', (SELECT count(*) = 10 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'site_funnel_counts'
                    AND column_name IN ('day','step','source','campaign','content','device','product','count','value_cents','updated_at')),
  'colunas_pessoais', (SELECT count(*) FROM information_schema.columns
                        WHERE table_schema = 'public' AND table_name = 'site_funnel_counts'
                          AND column_name ~ '(ip|email|user_agent|cookie|gclid|fbclid|session|visitor|cpf|phone|nome)'),
  'chave_ok', EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.site_funnel_counts') AND contype = 'p'),
  'indices', (SELECT count(*) FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'site_funnel_counts'
               AND indexname = 'site_funnel_counts_day_idx'),
  'linhas', CASE WHEN to_regclass('public.site_funnel_counts') IS NULL THEN NULL
                 ELSE (xpath('/row/c/text()', query_to_xml('SELECT count(*) AS c FROM public.site_funnel_counts', false, true, '')))[1]::text::int END,
  'pedidos_utm_ok', (SELECT count(*) = 3 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders'
                      AND column_name IN ('utm_source','utm_campaign','referrer_domain')),
  'pedidos_colunas_ok', (SELECT count(*) = 4 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders'
                          AND column_name IN ('status','created_at','b2b_offer_id','b2b_client_id')),
  'pedidos_origin_existe', EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'origin'),
  'pode_prosseguir', to_regclass('public.orders') IS NOT NULL
) AS conferencia_contagem_funil;
