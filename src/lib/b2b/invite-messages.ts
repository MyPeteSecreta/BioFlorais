/**
 * BIO FLORAIS B2B — avisos de link de convite que não abre mais (item 57).
 * A tela do convite e a resposta do envio usam o MESMO texto. Quem já fez o cadastro e volta pelo link
 * inicial precisa saber que o caminho é a página de login, e não pedir um link novo.
 */

/** Endereço do login como o vendedor lê na tela. */
export const B2B_LOGIN_LABEL = "bioflorais.com.br/b2b/login";

const ALREADY_REGISTERED = `Se você já fez o cadastro, entre em ${B2B_LOGIN_LABEL} com seu e-mail (ou login) e senha.`;

export const INVITE_LINK_MESSAGES = {
  invalid: `Este link de convite não existe. ${ALREADY_REGISTERED}`,
  expired: `Este link de convite expirou. ${ALREADY_REGISTERED} Se ainda não fez, ou esqueceu a senha, peça um link novo ao administrador da Bio Florais.`,
  revoked: `Este link foi substituído por um mais novo ou revogado. ${ALREADY_REGISTERED} Se ainda não fez, ou esqueceu a senha, use o link mais recente que você recebeu ou peça outro ao administrador da Bio Florais.`,
  used: `Este link de convite já foi usado. ${ALREADY_REGISTERED} Se esqueceu a senha, peça um link novo ao administrador da Bio Florais.`,
} as const;

export const INVITE_LINK_TITLES = {
  invalid: "Link indisponível",
  expired: "Link expirado",
  revoked: "Link indisponível",
  used: "Link já usado",
} as const;
