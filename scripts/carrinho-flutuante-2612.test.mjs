// Carrinho flutuante x "Leve 2 florais" (Mestre 26/12/2026): no celular, com itens na sacola, o botão fixo do carrinho
// encostava no bloco. O bloco reserva espaço à direita (como "Veja mais sugestões"); o carrinho continua na tela.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("bloco dos dois florais: espaço do carrinho só no celular e só com itens; carrinho não some", () => {
  const block = read("src/components/product/TwoFloralsHighlight.tsx");
  assert.ok(block.includes("const { itemCount } = useCart();"));
  assert.ok(block.includes('itemCount > 0 ? "py-3 pl-3 pr-[88px] sm:p-4" : "p-3 sm:p-4"'), "88 px à direita no celular, normal no computador");
  assert.ok(block.includes("${cartButtonSpace}"));

  const combos = read("src/components/product/ComboSuggestionsV42.tsx");
  assert.ok(combos.includes('pr-[88px]'), "mesma medida das sugestões");

  const cart = read("src/components/cart/GlobalCartButton.tsx");
  assert.ok(cart.includes('data-testid="sacola-flutuante"') && cart.includes("fixed right-6 top-24"), "carrinho segue fixo e visível");
  assert.ok(!/hidden|opacity-0|invisible/.test(cart.slice(cart.indexOf("className=\"fixed right-6"), cart.indexOf("className=\"fixed right-6") + 120)));
});
