/**
 * Cotação da amostra: itens, preço e limite do servidor + frete REAL do Melhor Envio para o CEP (decisão do Luis, 11/12).
 * A tarifa fixa do mostruário do vendedor não entra aqui.
 */

import type { SqlRunner } from "@/lib/b2b/ownership";
import { validateShowcaseCart } from "@/lib/b2b/showcase";
import { checkOnePerVersion, type SampleState } from "@/lib/samples/state";
import { verifyCepMatchesState } from "@/lib/shipping/cep-lookup";
import { melhorEnvioProvider } from "@/lib/shipping/melhorenvio";

type Deps = { verifyCep: typeof verifyCepMatchesState; calculate: typeof melhorEnvioProvider.calculate };

export async function computeSampleQuote(
  run: SqlRunner,
  state: SampleState,
  input: { items?: unknown; cep?: unknown; state?: unknown },
  deps: Deps = { verifyCep: verifyCepMatchesState, calculate: (cep, items) => melhorEnvioProvider.calculate(cep, items) }
) {
  const fail = (error: string, status = 400) => ({ ok: false as const, error, status });
  // Regra só da criadora (ACA-3055), antes da conta do mostruário, que segue igual para o vendedor.
  const oneEach = checkOnePerVersion(input.items, state.bought);
  if (oneEach) return fail(oneEach, 409);
  const cart = validateShowcaseCart(input.items, state.catalog, state.quotas, state.lineQuotas);
  if (!cart.ok) return fail(cart.error.replaceAll("do mostruário", "de amostras").replace("para mostruário", "como amostra"), cart.status);

  const cep = String(input.cep ?? "").replace(/\D/g, "");
  const uf = String(input.state ?? "").trim().toUpperCase();
  if (cep.length !== 8 || uf.length !== 2) return fail("Informe o CEP e a UF de entrega.");

  const check = await deps.verifyCep(cep, uf);
  if (!check.verified) return fail("Não foi possível conferir o CEP agora. Tente novamente em instantes.", 503);
  if (!check.matches) return fail("O estado informado não corresponde ao CEP. Verifique o endereço de entrega.");

  const rows = await run(`SELECT id, weight_grams, length_cm, width_cm, height_cm FROM products WHERE id = ANY($1::uuid[])`, [
    cart.lines.map((line) => line.productId),
  ]);
  const dims = new Map(rows.map((row) => [String(row.id), row]));
  const items = cart.lines.map((line) => {
    const row = dims.get(line.productId);
    return {
      productSlug: line.slug,
      qty: line.qty,
      weightGrams: Number(row?.weight_grams ?? 0),
      lengthCm: Number(row?.length_cm ?? 0),
      widthCm: Number(row?.width_cm ?? 0),
      heightCm: Number(row?.height_cm ?? 0),
    };
  });
  if (items.some((item) => !item.weightGrams || !item.lengthCm || !item.widthCm || !item.heightCm)) {
    return fail("Peso ou dimensões não cadastrados para um dos itens.");
  }

  const options = (await deps.calculate(cep, items)).map((option) => ({
    serviceName: option.serviceName,
    etaDays: option.etaDays,
    priceCents: option.priceCents,
    totalCents: cart.subtotalCents + option.priceCents,
  }));
  if (options.length === 0) return fail("Nenhuma opção de frete disponível para este endereço no momento.");

  return { ok: true as const, quote: { cep, state: check.resolvedUf, lines: cart.lines, subtotalCents: cart.subtotalCents, options } };
}
