-- ============================================================================
-- BIO FLORAIS — 64b: FLORMED PET no catálogo (B2C e B2B), Luis 24/12. Projeto Neon: bio-florais (NUNCA My Pet/Secreta:
-- as colunas são diferentes).
-- SOMENTE ADITIVO, idempotente, transação única, sem UPDATE/DELETE. Rode o 64a antes e guarde o resultado.
--  * 11 produtos, os mesmos da My Pet: Agressividade, Ansiedade, Carência e Síndrome do Abandono, Coprofagia, Filhotes,
--    Hiperatividade, Lambedura, Latido Excessivo, Medo, Rescue, Stress.
--  * Preço B2C R$ 29,90 (= My Pet hoje). Categoria "Floral em gotas" (no B2B vale o preço fixo dos florais).
--  * Peso e medidas: copiados do Flormed Adulto Ansiedade (mesma bisnaga); se ele não existir, 60 g e 4 x 4 x 13 cm.
--  * SKU/EAN do Omie: NÃO gravados aqui (sem fonte confirmada). Ficam vazios até o Luis informar.
-- ============================================================================
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

INSERT INTO products (slug, name, line_slug, category, price_cents, weight_grams, length_cm, width_cm, height_cm, active)
SELECT v.slug, v.name, 'pet', 'Floral em gotas', 2990,
       COALESCE(m.weight_grams, 60), COALESCE(m.length_cm, 4), COALESCE(m.width_cm, 4), COALESCE(m.height_cm, 13), true
  FROM (VALUES
    ('pet-flormed-agressividade',                   'Flormed Pet Agressividade'),
    ('pet-flormed-ansiedade',                       'Flormed Pet Ansiedade'),
    ('pet-flormed-carencia-e-sindrome-do-abandono', 'Flormed Pet Carência e Síndrome do Abandono'),
    ('pet-flormed-coprofagia',                      'Flormed Pet Coprofagia'),
    ('pet-flormed-filhotes',                        'Flormed Pet Filhotes'),
    ('pet-flormed-hiperatividade',                  'Flormed Pet Hiperatividade'),
    ('pet-flormed-lambedura',                       'Flormed Pet Lambedura'),
    ('pet-flormed-latido-excessivo',                'Flormed Pet Latido Excessivo'),
    ('pet-flormed-medo',                            'Flormed Pet Medo'),
    ('pet-flormed-rescue',                          'Flormed Pet Rescue'),
    ('pet-flormed-stress',                          'Flormed Pet Stress')
  ) AS v(slug, name)
  LEFT JOIN products m ON m.slug = 'adulto-flormed-ansiedade'
 WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.slug = v.slug);

-- Tem de mostrar 11. Se mostrar outro número, rode ROLLBACK; em vez do COMMIT e avise.
SELECT count(*) AS flormed_pet_no_banco FROM products WHERE slug LIKE 'pet-flormed-%';

COMMIT;
