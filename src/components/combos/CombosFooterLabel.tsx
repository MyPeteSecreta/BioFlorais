"use client";

import { usePathname } from "next/navigation";

/** O rodapé é o mesmo em todo o site: o nome novo vale só na loja; no B2B, no admin e em /parceiros nada muda (Luis, 01/12). */
export default function CombosFooterLabel() {
  return /^\/(b2b|admin|parceiros)(\/|$)/.test(usePathname() ?? "") ? "Combos" : "Combos Promocionais";
}
