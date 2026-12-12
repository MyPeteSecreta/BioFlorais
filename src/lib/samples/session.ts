/**
 * Cookie da criadora na compra de amostras: assinado (HMAC), 24 h. A assinatura leva um propósito próprio, então o cookie do
 * vendedor ou do admin nunca vale aqui, nem este vale lá.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export const SAMPLE_COOKIE = "bio_amostras";
export const SAMPLE_SESSION_MAX_AGE = 24 * 60 * 60;
const PURPOSE = "amostras-criadora:v1:";

export type SampleSession = { passId: string; partnerId: string; salesRuleOk: boolean };

function sign(payload: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET não configurado.");
  return createHmac("sha256", secret).update(PURPOSE + payload).digest("hex");
}

export function createSampleSession(session: SampleSession, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ a: session.passId, p: session.partnerId, s: session.salesRuleOk, e: now + SAMPLE_SESSION_MAX_AGE * 1000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSampleSession(cookie: string | undefined, now = Date.now()): SampleSession | null {
  const [payload, signature, extra] = (cookie ?? "").split(".");
  if (!payload || !signature || extra !== undefined) return null;

  try {
    const expected = Buffer.from(sign(payload));
    const received = Buffer.from(signature);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
    if (typeof data.e !== "number" || data.e <= now || !data.a || !data.p) return null;
    return { passId: String(data.a), partnerId: String(data.p), salesRuleOk: data.s === true };
  } catch {
    return null;
  }
}

export const sampleCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SAMPLE_SESSION_MAX_AGE,
};
