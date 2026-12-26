/**
 * /llms.txt (item 64): resumo do site em texto simples para assistentes de IA que leem esse arquivo. O Google informa
 * que ignora o llms.txt na Busca; é um complemento sem custo. Só fatos publicados no site, sem promessa de saúde.
 */

import { bioLines } from "@/lib/catalog/bio-products";
import { B2C_FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/checkout/benefits";
import { LINE_SEO } from "@/lib/seo/metadata";

export const HEALTH_NOTICE = "Florais não são medicamento e não substituem avaliação ou acompanhamento médico, psicológico ou veterinário.";

/** Guia da linha Pet: slug termina em "-pet", "ao-pet" ou fala de gatos. */
export const isPetGuide = (slug: string) => /(-pet$|-ao-pet$|gatos)/.test(slug);

export function buildLlmsTxt(siteUrl: string, guides: ReadonlyArray<{ slug: string; title: string; description: string }> = []): string {
  const base = siteUrl.replace(/\/+$/, "");
  const link = (title: string, path: string, about: string) => `- [${title}](${base}${path}): ${about}`;
  const guideSection = (heading: string, list: ReadonlyArray<{ slug: string; title: string; description: string }>) =>
    list.length ? [heading, ...list.map((guide) => link(guide.title, `/guia/${guide.slug}`, guide.description)), ""] : [];
  const freeShipping = `R$ ${(B2C_FREE_SHIPPING_THRESHOLD_CENTS / 100).toFixed(2).replace(".", ",")}`;

  return [
    "# Bio Florais",
    "",
    "> Marca brasileira de essências florais em gotas, sem álcool (exceto a linha Dose Única, conservada em brandy), desde 1997, com produtos para adultos, bebês, crianças, adolescentes e pets, além de cosméticos e itens para a casa. Loja oficial: " + base,
    "",
    `Importante: ${HEALTH_NOTICE}`,
    "",
    "## Informações práticas",
    "- Florais em gotas: frasco de 31 ml (Virtudes Divinas: 15 ml). O modo de uso é o do rótulo de cada produto.",
    "- Flormed: as mesmas essências em bisnaga de 31 g, sem álcool, nas linhas Adulto, Baby e Pet (Flormed Pet, uso veterinário).",
    "- Dose Única: frascos de 7 ml que contêm álcool (conservados em brandy).",
    `- Entrega em todo o Brasil; frete grátis a partir de ${freeShipping} em produtos, na modalidade indicada no checkout.`,
    "- Pagamento: Pix ou cartão de crédito.",
    "- Atendimento: WhatsApp (21) 3955-3713 e sac@angelblanc.com.",
    "- Operado por Pharma e Natural Distribuidora Ltda., CNPJ 27.707.550/0001-00.",
    "",
    // 26/12: guias separados entre pessoas e pets, para a IA não misturar um floral Pet com o de uso adulto.
    ...guideSection("## Guias: florais para pessoas", guides.filter((guide) => !isPetGuide(guide.slug))),
    ...guideSection("## Guias: florais para pets (cães e gatos)", guides.filter((guide) => isPetGuide(guide.slug))),
    "## Páginas principais",
    link("Terapia floral", "/terapia-floral", "o que é e o que não é"),
    link("Sobre a Bio Florais", "/sobre", "a marca"),
    link("Frete e entrega", "/frete-e-entrega", "como o frete é calculado"),
    link("Trocas e devoluções", "/trocas-e-devolucoes", "prazos e como pedir"),
    link("Atendimento", "/atendimento", "canais de contato"),
    "",
    "## Linhas de produtos",
    ...bioLines.map((line) => link(line.name, `/linha/${line.slug}`, LINE_SEO[line.slug]?.description ?? "linha Bio Florais")),
    "",
    "## Mapa do site",
    `- ${base}/sitemap.xml`,
    "",
  ].join("\n");
}
