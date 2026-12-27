-- TEC-2702: etapas da compra, sem dado pessoal. SÓ ADITIVO. O mesmo arquivo para Bio, My Pet e Secreta (um banco por vez).
-- Só o Luis roda, depois do backup, no banco da BIO. O site funciona igual sem esta tabela.
BEGIN;
CREATE TABLE IF NOT EXISTS checkout_etapas (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  loja text NOT NULL CHECK (loja IN ('bio', 'mypet', 'secreta')),
  etapa text NOT NULL CHECK (etapa IN ('checkout_aberto','botao_visivel','dados_ok','entrega_ok','forma_escolhida','pedido_criado','cartao_aberto','cartao_pronto','cartao_enviado','cartao_recusado','erro_tecnico','pix_gerado','pix_copiado','pago')),
  codigo text CHECK (length(codigo) <= 60),
  tela text CHECK (tela IN ('ate_374', '375_429', '430_767', '768_mais')),
  visita text CHECK (length(visita) <= 36), -- número aleatório da aba do navegador, sem ligação com a pessoa
  pedido_id uuid,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS checkout_etapas_criado_idx ON checkout_etapas (criado_em);
CREATE UNIQUE INDEX IF NOT EXISTS checkout_etapas_pedido_uma_vez ON checkout_etapas (pedido_id, etapa, COALESCE(codigo, '')) WHERE pedido_id IS NOT NULL;
COMMIT;
SELECT 'ok' AS resultado, count(*) AS linhas FROM checkout_etapas;
