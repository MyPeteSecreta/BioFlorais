import { redirect } from "next/navigation";

/**
 * /b2b (item 53, Mestre 02/01/2027): o endereço sozinho dava "página não encontrada". Leva para a loja de lojista (/parceiros).
 * Só o desvio: as subpáginas (/b2b/entrar, /b2b/oferta/...) não mudam. Não é a página do Revendedor Autorizado.
 */
export default function B2BRootPage() {
  redirect("/parceiros");
}
