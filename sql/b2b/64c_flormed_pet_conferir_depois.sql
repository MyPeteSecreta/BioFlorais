-- ============================================================================
-- BIO FLORAIS — 64c: CONFERÊNCIA DEPOIS (SÓ LEITURA) do 64b. Projeto Neon: bio-florais.
-- Esperado: 11 linhas, todas line_slug = pet, category = Floral em gotas, price_cents = 2990, active = true,
-- peso e medidas preenchidos; e pet_ativos_depois = pet_ativos_antes (do 64a) + 11.
-- ============================================================================
SELECT slug, name, line_slug, category, price_cents, weight_grams, length_cm, width_cm, height_cm, active
  FROM products
 WHERE slug LIKE 'pet-flormed-%'
 ORDER BY slug;

SELECT count(*) AS pet_ativos_depois FROM products WHERE line_slug = 'pet' AND active;
