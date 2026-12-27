/**
 * CHAVE ÚNICA do cupom único da Bio (COM-026). DESLIGADA. Lida só no servidor.
 * Liga com BIO_CUPOM_UNICO_ON=1 na Vercel, DEPOIS de ligar ACADEMIA_COMISSAO_COMBO_ON=1 na Academia. Ela liga junto:
 *  - a comparação combo × cupom (cupomXComboOn), a premiação da criadora (premiacaoComboOn) e o limite de um cupom por pedido.
 * As chaves antigas (BIO_CUPOM_X_COMBO_PREVIA e BIO_PREMIACAO_COMBO_ON) não ligam mais nada sozinhas: separadas, deixavam a
 * criadora sem premiação.
 */
export const CUPOM_UNICO_ON = false;

export function cupomUnicoOn(env: Record<string, string | undefined> = process.env): boolean {
  return CUPOM_UNICO_ON || env["BIO_CUPOM_UNICO_ON"] === "1";
}
