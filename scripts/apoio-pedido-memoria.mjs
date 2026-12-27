/*
 * Apoio de teste (27/12): roda a ROTA REAL /api/orders/create com banco em memória (PGlite) e Academia, frete e saldo simulados.
 * Nada sai para a internet: todo fetch desconhecido é recusado. Não é usado pela aplicação.
 */
import { PGlite } from "@electric-sql/pglite";
import { is, SQL } from "drizzle-orm";
import { getTableConfig, PgDialect } from "drizzle-orm/pg-core";

export const FM = "pet-flormed-ansiedade";
export const ANS = "adulto-floral-em-gotas-sensacao-de-ansiedade";
export const DUPLA = { code: "BIO_V42_FLORMED_DUPLA", productSlugs: [FM, FM], qty: 1 };

const TABLES = ["integrationCredentials", "customers", "addresses", "products", "coupons", "couponRedemptions", "orders", "orderItems", "partnerEventOutbox"];

// O Neon devolve texto cru; o PGlite converte. Aqui a conversão fica desligada, para o drizzle fazer a dele.
const RAW = Object.fromEntries(
  [16, 20, 21, 23, 25, 114, 700, 701, 1043, 1082, 1114, 1184, 1700, 2950, 3802].map((oid) => [oid, (value) => value])
);

export async function prepararPedidos() {
  process.env.DATABASE_URL = "postgresql://teste:teste@memoria.local/teste";
  process.env.MELHORENVIO_CEP_ORIGEM = "20000000";
  process.env.MELHORENVIO_ACCESS_TOKEN = "teste";
  process.env.ACADEMIA_PARTNER_API_URL = "https://academia.local";
  process.env.ACADEMIA_PARTNER_CLIENT_ID = "teste";
  process.env.ACADEMIA_PARTNER_CLIENT_SECRET = "teste";

  const pg = new PGlite();
  const schema = await import("@/lib/db/schema");
  const dialect = new PgDialect();
  const literal = (value) => {
    if (is(value, SQL)) return dialect.sqlToQuery(value).sql;
    if (value && typeof value === "object") return `'${JSON.stringify(value)}'`;
    return typeof value === "string" ? `'${value}'` : String(value);
  };

  for (const name of TABLES) {
    const { name: table, columns } = getTableConfig(schema[name]);
    const cols = columns.map((c) => {
      const type = c.columnType === "PgEnumColumn" ? "text" : c.getSQLType();
      const parts = [`"${c.name}" ${type}`];
      if (c.default !== undefined) parts.push(`DEFAULT ${literal(c.default)}`);
      if (c.primary) parts.push("PRIMARY KEY");
      else if (c.isUnique) parts.push("UNIQUE");
      if (c.notNull && !c.primary) parts.push("NOT NULL");
      return parts.join(" ");
    });
    await pg.exec(`CREATE TABLE "${table}" (${cols.join(", ")});`);
  }
  await pg.exec("CREATE UNIQUE INDEX IF NOT EXISTS outbox_evento_unico ON partner_event_outbox (event_id);");

  const inserir = (table, row) => {
    const keys = Object.keys(row);
    const names = keys.map((key) => `"${key}"`).join(",");
    const marks = keys.map((_, i) => `$${i + 1}`).join(",");
    return pg.query(`INSERT INTO "${table}" (${names}) VALUES (${marks})`, Object.values(row));
  };

  const { bioProducts } = await import("@/lib/catalog/bio-products");
  // Um comando só: gravar produto por produto deixava o preparo lento.
  await pg.query(
    `INSERT INTO products (slug, name, category, price_cents, weight_grams, length_cm, width_cm, height_cm, active)
     SELECT p->>'slug', p->>'name', p->>'category', (p->>'price')::int, 100, 10, 10, 10, true FROM jsonb_array_elements($1::jsonb) AS p`,
    [JSON.stringify(bioProducts.filter((p) => p.priceCents != null).map((p) => ({ slug: p.slug, name: p.name, category: p.category ?? "", price: p.priceCents })))]
  );
  await inserir("integration_credentials", {
    provider: "melhorenvio", access_token: "teste", refresh_token: "teste", access_token_expires_at: "2099-01-01T00:00:00Z",
  });

  // Simulados: criadoras da Academia (código → % de desconto), frete (o mais barato primeiro) e valor do código de saldo.
  const mundo = { criadoras: {}, academiaForaDoAr: false, fretes: [10.45, 21.9], creditoCents: 0, consultas: [] };
  const responder = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  const noBanco = async (q) => {
    const r = await pg.query(q.query, q.params ?? [], { rowMode: "array", parsers: RAW });
    return {
      command: "", rowCount: r.affectedRows || r.rows.length, rows: r.rows, rowAsArray: true,
      fields: r.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })),
    };
  };

  globalThis.fetch = async (input, init = {}) => {
    const url = String(input?.url ?? input);
    const body = init.body ? JSON.parse(String(init.body)) : null;

    if (url.endsWith("/sql")) {
      try {
        return responder(body.queries ? { results: await Promise.all(body.queries.map(noBanco)) } : await noBanco(body));
      } catch (error) {
        return responder({ message: error.message, code: error.code }, 400);
      }
    }

    if (url.includes("melhorenvio.com.br")) {
      return responder(
        mundo.fretes.map((price, i) => ({ id: i + 1, name: i ? "Expressa" : "Economica", price: String(price), delivery_time: 5, company: { name: "Teste" } }))
      );
    }

    if (url.startsWith("https://academia.local")) {
      mundo.consultas.push(url);
      if (mundo.academiaForaDoAr) return responder({ error: { code: "internal_error", message: "Falha interna.", retryable: true } }, 500);
      if (!url.includes("validate-coupon")) return responder({ valid: true, valueCents: mundo.creditoCents, reason: null });

      const discountPercent = mundo.criadoras[body.couponCode];
      // Código inexistente ou vencido: a Academia responde 200 com valid:false (academia 3d6ca4c, validate-coupon.ts).
      if (!discountPercent) return responder({ valid: false, status: "invalid", reason: "cupom_nao_encontrado" });
      return responder({
        valid: true, partnerCouponId: `pc-${body.couponCode}`, partnerId: `p-${body.couponCode}`, couponCode: body.couponCode,
        brand: "bio-florais", campaign: { id: "camp", name: "Campanha" }, discountPercent, commissionPercent: 20,
        startsAt: null, expiresAt: null, status: "active",
      });
    }

    throw new Error(`fetch não simulado: ${url}`);
  };

  const { POST: criarPedido } = await import("@/app/api/orders/create/route");
  const { POST: cotarSacola } = await import("@/app/api/cart/quote/route");
  const { NextRequest } = await import("next/server");

  const quieto = async (fn) => {
    const erro = console.error;
    console.error = () => {};
    try {
      return await fn();
    } finally {
      console.error = erro;
    }
  };

  return {
    mundo,
    cupom: (code, type, value, extra = {}) =>
      inserir("coupons", {
        code, active: true, scope: "b2c", coupon_type: "normal", discount_type: type, discount_value: value,
        min_subtotal_cents: 0, used_count: 0, one_per_customer: false, ...extra,
      }),
    contar: async (table) => Number((await pg.query(`SELECT count(*)::int AS n FROM "${table}"`)).rows[0].n),
    pedido: async (id) => (await pg.query("SELECT * FROM orders WHERE id = $1", [id])).rows[0],
    avisosDe: async (id) =>
      (await pg.query("SELECT event_id, payload FROM partner_event_outbox")).rows
        .filter((row) => row.event_id.includes(id))
        .map((row) => (typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload)),
    usos: async (code) => Number((await pg.query("SELECT used_count AS n FROM coupons WHERE code = $1", [code])).rows[0].n),
    cotar: async (items, offers = []) =>
      (await cotarSacola(new Request("http://x/api/cart/quote", { method: "POST", body: JSON.stringify({ items, offers }) }))).json(),
    criar: (extra) =>
      quieto(async () => {
        const body = {
          customer: { personType: "pf", name: "Cliente Teste", email: "teste@exemplo.com", phone: "2100000000", cpf: "52998224725" },
          address: { cep: "20040002", street: "Rua Teste", number: "1", district: "Centro", city: "Rio de Janeiro", state: "RJ" },
          shippingServiceName: "Teste — Economica",
          paymentMethod: "card",
          ...extra,
        };
        const response = await criarPedido(new NextRequest("http://x/api/orders/create", { method: "POST", body: JSON.stringify(body) }));
        return { status: response.status, data: await response.json() };
      }),
  };
}
