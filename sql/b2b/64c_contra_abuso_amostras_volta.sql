-- BIO FLORAIS - VOLTA DO 64b. NAO RODAR sem ordem da Mestre/Luis. Antes: desligar ACADEMIA_CONTRA_ABUSO e publicar.
-- Nao apaga nada: so renomeia (a tabela e a coluna ficam guardadas com outro nome; o codigo sem a chave nao as usa).
BEGIN;
SET LOCAL lock_timeout = '10s';
DO $$
BEGIN
  IF to_regclass('public.creator_sample_reviews') IS NOT NULL AND to_regclass('public.creator_sample_reviews_guardada') IS NULL THEN
    ALTER TABLE creator_sample_reviews RENAME TO creator_sample_reviews_guardada;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = 'creator_sample_orders' AND column_name = 'two_valid_profiles')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = 'creator_sample_orders' AND column_name = 'two_valid_profiles_guardada') THEN
    ALTER TABLE creator_sample_orders RENAME COLUMN two_valid_profiles TO two_valid_profiles_guardada;
  END IF;
END $$;
COMMIT;
SELECT 'ok' AS resultado;
