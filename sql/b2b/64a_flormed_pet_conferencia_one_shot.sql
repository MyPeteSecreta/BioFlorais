-- ============================================================================
-- BIO FLORAIS — 64a: CONFERÊNCIA ANTES (one-shot, SÓ LEITURA) do 64b (Flormed Pet). Projeto Neon: bio-florais (NUNCA My Pet/Secreta).
-- Esperado: bloco 1 = 0 linhas (os 11 ainda não existem); bloco 2 = o Flormed Adulto Ansiedade (o 64b copia dele peso e medidas).
-- ============================================================================
-- 1) Os 11 Flormed Pet já existem?
SELECT slug, name, line_slug, category, price_cents, active
  FROM products
 WHERE slug LIKE 'pet-flormed-%'
 ORDER BY slug;

-- 2) Modelo de peso e medidas (Flormed da Bio que já vende).
SELECT slug, name, price_cents, weight_grams, length_cm, width_cm, height_cm, active
  FROM products
 WHERE slug = 'adulto-flormed-ansiedade';

-- 3) Quantos produtos ativos na linha Pet hoje (para comparar depois: deve subir 11).
SELECT count(*) AS pet_ativos_antes FROM products WHERE line_slug = 'pet' AND active;
