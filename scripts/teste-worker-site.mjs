// Confere o Worker do site (tools/site/index.js) sem rede: 301 dos endereços antigos, /api/leitura e o limite.
// Uso: node scripts/teste-worker-site.mjs
import assert from "node:assert/strict";
import worker, { passouDoLimite } from "../tools/site/index.js";

const repassados = [];
const ASSETS = { fetch: async (r) => new Response(`arquivo ${new URL(r.url).pathname}`) };
const env = { ASSETS, LEITURAS: { registrar: async (d) => { repassados.push(d); return { ok: true }; } } };
const esperas = [];
const ctx = { waitUntil: (p) => esperas.push(p) };
const post = (corpo, ip = "203.0.113.1") =>
  new Request("https://www.klysman.com.br/api/leitura", { method: "POST", body: corpo, headers: { "cf-connecting-ip": ip } });

// repassa só slug, tipo e origem, responde 204
let r = await worker.fetch(post(JSON.stringify({ slug: "um-artigo", tipo: "abriu", origem: "linkedin", extra: "x" })), env, ctx);
assert.equal(r.status, 204);
await Promise.all(esperas);
assert.deepEqual(repassados, [{ slug: "um-artigo", tipo: "abriu", origem: "linkedin" }]);

// corpo que não é JSON: 204 e nada repassado
r = await worker.fetch(post("não é json"), env, ctx);
assert.equal(r.status, 204);
assert.equal(repassados.length, 1);

// sem o binding (wrangler dev): 204
r = await worker.fetch(post("{}"), { ASSETS }, ctx);
assert.equal(r.status, 204);

// banco fora do ar: 204 mesmo assim
const quebrado = { ASSETS, LEITURAS: { registrar: async () => { throw new Error("fora"); } } };
r = await worker.fetch(post(JSON.stringify({ slug: "a", tipo: "abriu", origem: "direto" }), "203.0.113.9"), quebrado, ctx);
assert.equal(r.status, 204);
await Promise.allSettled(esperas);

// GET em /api/leitura cai nos arquivos (404 do site)
r = await worker.fetch(new Request("https://www.klysman.com.br/api/leitura"), env, ctx);
assert.equal(await r.text(), "arquivo /api/leitura");

// limite: 30 por minuto por IP, zera no minuto seguinte
const mapa = new Map();
for (let i = 0; i < 30; i++) assert.equal(passouDoLimite("ip", 1000, mapa), false);
assert.equal(passouDoLimite("ip", 1000, mapa), true);
assert.equal(passouDoLimite("outro", 1000, mapa), false);
assert.equal(passouDoLimite("ip", 61000, mapa), false);

// o 301 continua igual
r = await worker.fetch(new Request("https://kapota.com.br/blog/um-artigo/?origem=linkedin"), env, ctx);
assert.equal(r.status, 301);
assert.equal(r.headers.get("location"), "https://www.klysman.com.br/blog/um-artigo/?origem=linkedin");
r = await worker.fetch(new Request("https://www.klysman.com.br/blog/um-artigo/"), env, ctx);
assert.equal(await r.text(), "arquivo /blog/um-artigo/");
console.log("teste-worker-site: ok");
