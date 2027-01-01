/** Nome curto de cada item no combo (sem promessa; só o nome do produto). Sem dependência de servidor: a sacola também usa. */
export function comboV42Label(slug: string, name: string): string {
  if (slug.startsWith("home-care-aromatizador-spray-")) return `Aromatizador ${name}`;
  if (slug.startsWith("pet-floral-em-gotas-")) return `Floral Pet ${name}`;

  return name;
}
