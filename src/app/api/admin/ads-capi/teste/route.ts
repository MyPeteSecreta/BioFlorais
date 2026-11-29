/**
 * GET /api/admin/ads-capi/teste — o admin abre no navegador para saber se a chave da API de Conversões da OpenAI
 * está certa. Usa o modo de validação (nada é registrado) e nunca mostra a chave.
 */

import { checkAdsCapiKey, type AdsKeyCheck } from "@/lib/ads-capi";
import { isAdminRequest } from "@/lib/admin/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MESSAGES: Record<AdsKeyCheck, [string, string]> = {
  accepted: ["Chave CERTA", "A OpenAI aceitou a chave. Este foi só um teste: nenhuma venda foi registrada."],
  no_key: ["A chave NÃO chegou ao site", "Confira na Vercel o nome OPENAI_CONVERSIONS_API_KEY, marcado em Production, e faça um Redeploy."],
  refused: ["Chave RECUSADA", "Esta não é a chave certa. Crie, em ads.openai.com, em Conversões, a chave da API de Conversões desta fonte, troque na Vercel e faça um Redeploy."],
  error: ["Não deu para confirmar", "A OpenAI não respondeu como esperado. Tente de novo em alguns minutos e mande esta tela para a janela da Bio."],
};

function page(title: string, text: string, status: number) {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:Segoe UI,Arial,sans-serif;font-size:22px;line-height:1.5;max-width:640px;margin:40px auto;padding:0 16px"><h1>${title}</h1><p>${text}</p></body></html>`;

  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return page("Entre no admin primeiro", "Abra bioflorais.com.br/admin/login, entre com a sua senha e volte a este endereço.", 401);
  }

  const { result, status } = await checkAdsCapiKey();
  const [title, text] = MESSAGES[result];

  return page(title, `${text}${status ? ` (resposta ${status})` : ""}`, 200);
}
