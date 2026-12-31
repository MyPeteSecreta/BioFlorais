-- BIO FLORAIS - VOLTA da CONTAGEM INTERNA ANONIMA DO FUNIL. ASCII. NAO apaga nada.
-- 1o passo da volta (sem banco): na Vercel, tirar a chave CONTAGEM_FUNIL (ou por 0) e Redeploy. O site para de contar na hora.
-- 2o passo, SO se o Luis pedir: este arquivo RENOMEIA a tabela (os numeros ficam guardados; o site, sem a tabela, nao grava).
-- Para desfazer a volta: ALTER TABLE "site_funnel_counts_desligada_3112" RENAME TO "site_funnel_counts";
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF to_regclass('public.site_funnel_counts') IS NOT NULL AND to_regclass('public.site_funnel_counts_desligada_3112') IS NULL THEN
    ALTER TABLE "site_funnel_counts" RENAME TO "site_funnel_counts_desligada_3112";
  END IF;
END $$;

COMMIT;

SELECT to_regclass('public.site_funnel_counts') IS NULL AS desligada, to_regclass('public.site_funnel_counts_desligada_3112') IS NOT NULL AS guardada;
