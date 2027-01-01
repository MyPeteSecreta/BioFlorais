-- BIO FLORAIS - CONFERENCIA DO 64b (so leitura). Antes do 64b: as 2 primeiras com "NAO". Depois: as 3 linhas com "sim".
SELECT 'coluna two_valid_profiles' AS item,
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns
                          WHERE table_schema = 'public' AND table_name = 'creator_sample_orders' AND column_name = 'two_valid_profiles')
            THEN 'sim' ELSE 'NAO' END AS ok
UNION ALL
SELECT 'tabela creator_sample_reviews',
       CASE WHEN to_regclass('public.creator_sample_reviews') IS NOT NULL THEN 'sim' ELSE 'NAO' END
UNION ALL
SELECT 'pedidos de amostra intactos (sem perfis marcados ainda)',
       CASE WHEN to_regclass('public.creator_sample_orders') IS NULL THEN 'sem 63b'
            WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns
                              WHERE table_schema = 'public' AND table_name = 'creator_sample_orders' AND column_name = 'two_valid_profiles') THEN 'sim'
            WHEN NOT EXISTS (SELECT 1 FROM creator_sample_orders WHERE (to_jsonb(creator_sample_orders) ->> 'two_valid_profiles') IS NOT NULL) THEN 'sim'
            ELSE 'ja ha pedidos novos' END;
