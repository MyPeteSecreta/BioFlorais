/*
 * Roda a TELA do cartão de verdade (React e o pacote @mercadopago/sdk-react instalados) num navegador mínimo em memória, com um
 * formulário do Mercado Pago de mentira que conta quantas vezes foi criado e desmontado. Sem rede e sem dado real.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

import * as steps from "../src/lib/payments/card-steps.ts";
import * as timeouts from "../src/lib/payments/checkout-timeouts.ts";

const require = createRequire(import.meta.url);

/** O pacote do Mercado Pago guarda a primeira instância: o formulário de mentira sempre escreve na tela aberta por último. */
let current = null;

class Node {
  constructor(type, name, doc) { Object.assign(this, { nodeType: type, nodeName: name, tagName: name, ownerDocument: doc, childNodes: [], parentNode: null, attributes: {}, style: {}, namespaceURI: "http://www.w3.org/1999/xhtml" }); }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes.at(-1) ?? null; }
  get nextSibling() { const all = this.parentNode?.childNodes ?? []; return all[all.indexOf(this) + 1] ?? null; }
  get textContent() { return this.nodeType === 3 ? this.data : this.childNodes.map((n) => n.textContent).join(""); }
  set textContent(v) { this.childNodes = []; if (v) this.appendChild(this.ownerDocument.createTextNode(v)); }
  get nodeValue() { return this.data; }
  set nodeValue(v) { this.data = v; }
  insertBefore(n, ref) { n.parentNode?.removeChild(n); const at = ref ? this.childNodes.indexOf(ref) : this.childNodes.length; this.childNodes.splice(at, 0, n); n.parentNode = this; if (n.nodeName === "SCRIPT") setTimeout(() => n.fire("load"), 0); return n; }
  appendChild(n) { return this.insertBefore(n, null); }
  removeChild(n) { this.childNodes = this.childNodes.filter((x) => x !== n); n.parentNode = null; return n; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  removeAttribute(k) { delete this.attributes[k]; }
  addEventListener(name, fn) { (this.handlers ??= {})[name] = [...(this.handlers[name] ?? []), fn]; }
  removeEventListener() {}
  fire(name) { this[`on${name}`]?.({}); for (const fn of this.handlers?.[name] ?? []) fn({}); }
  contains() { return false; }
  find(test) { for (const n of this.childNodes) { const hit = test(n) ? n : n.find(test); if (hit) return hit; } return null; }
}

/** Monta o componente e devolve o que o teste precisa: contagens, chamadas de rede, texto da tela e um clique. */
export async function openCardScreen({ file, source, props, fetchImpl }) {
  const doc = new Node(9, "#document", null);
  doc.createElement = (n) => new Node(1, n.toUpperCase(), doc);
  doc.createElementNS = (_ns, n) => doc.createElement(n);
  doc.createTextNode = (t) => Object.assign(new Node(3, "#text", doc), { data: t });
  doc.createComment = () => new Node(8, "#comment", doc);
  doc.getElementById = (id) => doc.find((n) => n.attributes.id === id || n.id === id);
  doc.querySelector = () => null;
  doc.querySelectorAll = () => [];
  doc.documentElement = doc.appendChild(doc.createElement("html"));
  doc.head = doc.documentElement.appendChild(doc.createElement("head"));
  doc.body = doc.documentElement.appendChild(doc.createElement("body"));
  const win = globalThis;
  const brick = { created: 0, unmounted: 0, settings: null, typed: "" };
  current = brick;
  const calls = [];
  Object.assign(win, {
    window: win, document: doc, HTMLIFrameElement: class {}, HTMLElement: Node, Node, innerWidth: 375, IS_REACT_ACT_ENVIRONMENT: true,
    addEventListener() {}, removeEventListener() {},
    fetch: async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return url.endsWith("/step") ? new Response(null, { status: 204 }) : fetchImpl(url, init); },
    MercadoPago: class {
      bricks() {
        return { create: async (_name, _id, settings) => {
          const brick = current;
          brick.created += 1; brick.settings = settings; brick.typed = "";
          setTimeout(() => settings.callbacks.onReady(), 0);
          return { unmount: () => { brick.unmounted += 1; brick.typed = ""; } };
        } };
      }
    },
  });
  doc.defaultView = win;
  process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY = "chave-de-teste";

  const ts = require("typescript");
  const React = require("react");
  const { createRoot } = require("react-dom/client");
  const text = source ?? readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const js = ts.transpileModule(text, { compilerOptions: { module: "CommonJS", target: "ES2022", jsx: "react-jsx" } }).outputText;
  const known = {
    "@/lib/payments/card-steps": steps, "@/lib/payments/checkout-timeouts": timeouts,
    "@/lib/b2b/format": { formatB2BCents: String }, "@/lib/b2b/pricing": { B2B_MIN_INSTALLMENT_CENTS: 50000, resolveB2BAllowedInstallments: () => 1 },
  };
  const mod = { exports: {} };
  new Function("require", "module", "exports", js)((name) => known[name] ?? require(name), mod, mod.exports);

  const act = React.act;
  const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 700)); });
  const box = doc.body.appendChild(doc.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(React.createElement(mod.exports.default, props)));
  await settle();
  await settle();

  const propsOf = (n) => n[Object.keys(n).find((k) => k.startsWith("__reactProps$"))] ?? {};
  return {
    brick, calls, settle, act,
    text: () => box.textContent,
    clickInstallment: (n) => act(async () => propsOf(box.find((x) => x.nodeName === "BUTTON" && x.textContent.startsWith(`${n}x`))).onClick()),
    close: () => act(async () => root.unmount()),
  };
}
