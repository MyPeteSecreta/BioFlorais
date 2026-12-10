/**
 * Aviso "Adicionado ✓" (conversão, 10/12): todo clique de adicionar (produto, combo, kit) avisa a tela com este evento.
 * O CartAddedToast mostra "Ver sacola / Continuar comprando". Fica fora do CartProvider para poder ser testado sozinho.
 */

export const CART_ADDED_EVENT = "bio:cart-added";

export type CartAddedDetail = { name: string; qty: number };

export function announceCartAdded(detail: CartAddedDetail) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new CustomEvent<CartAddedDetail>(CART_ADDED_EVENT, { detail }));
}

/** Texto do aviso: "S.O.S. foi para a sacola" / "2 × S.O.S. foram para a sacola". */
export function cartAddedText({ name, qty }: CartAddedDetail) {
  const count = Math.max(1, Math.floor(qty || 1));

  return count > 1 ? `${count} × ${name} foram para a sacola` : `${name} foi para a sacola`;
}

/** Páginas onde o aviso não aparece: a própria sacola, o pagamento e o B2B. */
export function hideCartAddedOn(pathname: string) {
  return (
    pathname.startsWith("/carrinho") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/pagar") ||
    pathname.startsWith("/b2b") ||
    pathname.startsWith("/admin")
  );
}
