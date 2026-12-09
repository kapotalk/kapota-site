// Confere o contador dos artigos (assets/leitura.js) e o modelo do artigo. Uso: node scripts/teste-leitura.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { lePost, renderiza } from "./lib/artigo.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
await import("../assets/leitura.js");
const { origemDe, slugDe, semMarca } = globalThis.KpLeitura;

/* ---------- Origem ---------- */
for (const m of ["linkedin", "threads", "x", "instagram", "newsletter", "bio"]) assert.equal(origemDe(`?origem=${m}`, "https://www.google.com/"), m);
assert.equal(origemDe("?origem=orkut", "https://www.google.com/"), "busca");
assert.equal(origemDe("?a=1&origem=linkedin", ""), "linkedin");
assert.equal(origemDe("", "https://www.google.com.br/"), "busca");
assert.equal(origemDe("", "https://www.bing.com/search?q=x"), "busca");
assert.equal(origemDe("", "https://duckduckgo.com/"), "busca");
assert.equal(origemDe("", "https://www.linkedin.com/feed/"), "linkedin");
assert.equal(origemDe("", "https://lnkd.in/abc"), "linkedin");
assert.equal(origemDe("", "https://l.instagram.com/"), "instagram");
assert.equal(origemDe("", "https://www.instagram.com/"), "instagram");
assert.equal(origemDe("", "https://www.threads.net/"), "threads");
assert.equal(origemDe("", "https://l.threads.com/"), "threads");
assert.equal(origemDe("", "https://m.facebook.com/"), "facebook");
assert.equal(origemDe("", "https://t.co/xyz"), "x");
assert.equal(origemDe("", "https://x.com/"), "x");
assert.equal(origemDe("", "https://twitter.com/"), "x");
assert.equal(origemDe("", "https://www.klysman.com.br/blog/"), "site");
assert.equal(origemDe("", "https://exemplo.com/"), "outros");
assert.equal(origemDe("", ""), "direto");
assert.equal(origemDe("", "lixo"), "direto");

/* ---------- Slug e marca ---------- */
assert.equal(slugDe("/blog/um-artigo/"), "um-artigo");
assert.equal(slugDe("/blog/um-artigo"), "um-artigo");
assert.equal(slugDe("/blog/"), null);
assert.equal(slugDe("/sobre/"), null);
assert.equal(semMarca("https://www.klysman.com.br/blog/a/?origem=linkedin"), "/blog/a/");
assert.equal(semMarca("https://www.klysman.com.br/blog/a/?x=1&origem=linkedin#fim"), "/blog/a/?x=1#fim");

/* ---------- Modelo: todo artigo carrega o script e tem o marcador de fim ---------- */
const slug = readdirSync(join(ROOT, "blog")).find((s) => existsSync(join(ROOT, "blog", s, "index.html")));
const html = renderiza(lePost(slug, readFileSync(join(ROOT, "blog", slug, "index.html"), "utf8")));
assert.match(html, /<script src="\/assets\/leitura\.js" defer><\/script>/);
assert.match(html, /<!-- CORPO:FIM -->\s*<div data-leitura-fim aria-hidden="true"><\/div>\s*<\/article>/);
console.log("teste-leitura: ok");
