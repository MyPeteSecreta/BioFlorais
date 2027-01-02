import type { Metadata } from "next";

import InfoPage from "@/components/layout/InfoPage";
import { cupomUnicoOn } from "@/lib/commerce/single-coupon-switch";

/**
 * Combos com frete grátis (item 4, Mestre 02/01/2027). Só com a chave do cupom único (BIO_CUPOM_UNICO_ON=1), hoje desligada.
 * O que o código faz: os combos V4.2 (offers.ts, freeShipping) dão frete econômico grátis mesmo abaixo de R$ 70
 * (shipping-b2c.ts, freeShippingBaseCents); com a chave, combo e cupom não somam e vale o menor valor final
 * (combo-vs-coupon.ts): se o cupom vencer, o combo sai e o frete volta à regra geral (orders/create).
 */
const COMBO_FRETE_GRATIS_TEXT =
  "Os combos de florais, Flormed Pet e aromatizadores sugeridos na página do produto têm frete grátis na modalidade mais econômica, mesmo abaixo de R$ 70,00. Combos e cupons não se somam: se o cupom der um valor final menor, ele é aplicado e o frete segue a regra acima.";

export const metadata: Metadata = {
  title: "Frete e Entrega | Bio Florais",
  description: "Como calculamos o frete, prazos de entrega, frete grátis e acompanhamento do pedido na Bio Florais.",
  alternates: { canonical: "/frete-e-entrega" },
};

/* TEXTO PADRÃO — o Luis/operação deve revisar prazos, valores e transportadoras antes de divulgar. */
export default function Page() {
  return (
    <InfoPage
      title="Frete e Entrega"
      intro="Entregamos em todo o Brasil. O valor e o prazo do frete aparecem antes de você finalizar a compra, e você acompanha o pedido pelo nosso site."
      sections={[
        {
          heading: "1. Como o frete é calculado",
          paragraphs: [
            "O frete é calculado no carrinho e no checkout, pelo CEP de entrega, com base no peso e nas dimensões dos produtos. Você escolhe a modalidade (preço e prazo) que preferir entre as opções exibidas.",
          ],
        },
        {
          heading: "2. Frete grátis",
          paragraphs: [
            "Compras a partir de R$ 70,00 em produtos têm frete grátis na modalidade mais econômica indicada no checkout (condição sujeita à região e à promoção vigente).",
            "Abaixo de R$ 70,00 o frete tem desconto de 35% e nunca passa de R$ 9,90 (ou de R$ 15,90 em alguns estados, conforme o CEP de entrega). Modalidades mais rápidas são opcionais e têm o próprio valor, calculado no checkout.",
            ...(cupomUnicoOn() ? [COMBO_FRETE_GRATIS_TEXT] : []),
          ],
        },
        {
          heading: "3. Prazos",
          paragraphs: [
            "O prazo de entrega informado no checkout começa a contar depois da confirmação do pagamento e do envio do pedido. Pedidos pagos por Pix são confirmados em minutos; no cartão, após a aprovação da operadora.",
            "Preparamos e despachamos os pedidos em dias úteis. Datas especiais, greves e condições climáticas podem alterar os prazos das transportadoras.",
          ],
        },
        {
          heading: "4. Acompanhe o seu pedido",
          paragraphs: [
            "Quando o pedido é enviado, você recebe o código de rastreio. Acompanhe a qualquer momento em “Acompanhe seu pedido”, no menu do site, usando o número do pedido e o e-mail da compra.",
          ],
        },
        {
          heading: "5. Recebimento",
          paragraphs: [
            "Confira a embalagem no ato da entrega. Se houver avaria ou violação, recuse o recebimento ou registre a ocorrência com o entregador e fale com a gente em seguida.",
            "Se ninguém estiver no endereço, a transportadora costuma tentar novamente ou deixar o aviso de retirada. Endereço incorreto ou incompleto pode gerar atraso ou devolução ao remetente.",
          ],
        },
      ]}
    />
  );
}
