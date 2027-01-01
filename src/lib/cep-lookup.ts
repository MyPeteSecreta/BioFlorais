/**
 * Endereço pelo CEP: a MESMA consulta do checkout (src/app/checkout/page.tsx, lookupCep), no ViaCEP.
 * Só preenche; nunca trava: se falhar, a pessoa digita o endereço à mão e o frete segue pelo CEP e UF digitados.
 * Arquivo igual nas lojas (My Pet, Secreta, Bio): copiar sem mudar.
 */

export type CepAddress = { cep: string; street: string; district: string; city: string; state: string };
export type CepLookup = { ok: true; address: CepAddress } | { ok: false; reason: "invalid" | "not_found" | "unavailable" };

const digitsOf = (value: string) => value.replace(/\D/g, "");

export const formatCepDigits = (value: string) => {
  const digits = digitsOf(value).slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
};

export const CEP_LOOKUP_MESSAGES = {
  not_found: "CEP não encontrado. Confira o número ou preencha o endereço à mão.",
  unavailable: "Não conseguimos buscar o endereço automaticamente. Você pode preencher o endereço manualmente.",
} as const;

type ViaCep = { cep?: string; logradouro?: string; bairro?: string; localidade?: string; uf?: string; erro?: boolean | string };

export async function lookupCepAddress(cepValue: string, fetcher: typeof fetch = fetch): Promise<CepLookup> {
  const digits = digitsOf(cepValue);
  if (digits.length !== 8) return { ok: false, reason: "invalid" };
  try {
    const response = await fetcher(`https://viacep.com.br/ws/${digits}/json/`);
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const data = (await response.json()) as ViaCep;
    if (data.erro) return { ok: false, reason: "not_found" };
    return {
      ok: true,
      address: {
        cep: formatCepDigits(data.cep ?? digits),
        street: data.logradouro ?? "",
        district: data.bairro ?? "",
        city: data.localidade ?? "",
        state: (data.uf ?? "").toUpperCase(),
      },
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
