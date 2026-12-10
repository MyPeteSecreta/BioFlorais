/**
 * Convite flutuante "Seja uma criadora": nunca fica por cima de um botão de compra (Luis, 01/12; mesma ideia da My Pet, 8e8cad2).
 *  - Na compra (sacola, checkout, pagamento, retomada do pedido e sacola recuperada) ele não aparece.
 *  - Nas outras páginas: some ao rolar e enquanto estiver por cima de um botão ou campo; volta com a página parada e a área livre.
 */

const PURCHASE_ROUTES = ["/carrinho", "/checkout", "/pagar", "/retomar", "/sacola"];

export function isPurchaseRoute(pathname: string): boolean {
  return PURCHASE_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/"));
}

/** O "botão" desenhado dentro de um cartão que é todo um link (o cartão é alto demais para a regra geral) leva esta marca. */
export const PROTECTED_MARK = "data-botao-compra";

export const PROTECTED_SELECTOR = `[${PROTECTED_MARK}], button, input, select, textarea, [role="button"], a[class*="rounded"]`;

/** Fora da conta: o próprio convite (e a janela dele) e a barra de linhas, que fica sempre logo abaixo dele. */
export const IGNORED_SELECTOR = '[data-ugc-invite], nav[aria-label="Linhas Bio Florais"]';

/**
 * Conversão (10/12): no celular o convite não aparece na primeira tela (tirava a atenção da compra). Só depois de rolar
 * INVITE_MIN_SCROLL px. No computador (>= INVITE_DESKTOP_WIDTH) segue como antes.
 */
export const INVITE_MIN_SCROLL = 600;
export const INVITE_DESKTOP_WIDTH = 768;

export function inviteAllowedAt(scrollY: number, viewportWidth: number): boolean {
  return viewportWidth >= INVITE_DESKTOP_WIDTH || scrollY >= INVITE_MIN_SCROLL;
}

/** Mais alto que isto é cartão, não botão. */
export const PROTECTED_MAX_HEIGHT = 90;

/** Folga em px em volta do convite: o dedo precisa de espaço. */
export const INVITE_MARGIN = 8;

export type Box = { left: number; top: number; right: number; bottom: number };

export function coversProtected(invite: Box, targets: readonly Box[], margin = INVITE_MARGIN): boolean {
  return targets.some((target) => {
    const height = target.bottom - target.top;

    // Escondido (tamanho zero) ou grande demais (cartão inteiro) não conta.
    if (height <= 0 || target.right <= target.left || height > PROTECTED_MAX_HEIGHT) return false;

    return (
      target.left < invite.right + margin &&
      target.right > invite.left - margin &&
      target.top < invite.bottom + margin &&
      target.bottom > invite.top - margin
    );
  });
}
