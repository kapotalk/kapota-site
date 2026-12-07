// Confere o scripts/publicar-artigo.mjs numa pasta temporária. Uso: node scripts/teste-publicar-artigo.mjs
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publica, comData, dataExibida } from "./publicar-artigo.mjs";

const ARTIGO = `<head><script type="application/ld+json">{"@type": "BlogPosting", "datePublished": "2026-12-01", "dateModified": "2026-12-02"}</script></head>
<div><span class="cat">Pensa Nisso #16</span><span>01 de dezembro de 2026</span><span>1 min de leitura</span></div>`;

assert.equal(dataExibida("2026-12-07"), "07 de dezembro de 2026");
assert.equal(dataExibida("2027-03-15"), "15 de março de 2027");
const novo = comData(ARTIGO, "2026-12-07");
assert.match(novo, /<span>07 de dezembro de 2026<\/span><span>1 min de leitura/);
assert.match(novo, /"datePublished": "2026-12-07"/);
assert.match(novo, /"dateModified": "2026-12-07"/);
assert.throws(() => comData("<p>sem data</p>", "2026-12-07"), /data exibida/);

const raiz = mkdtempSync(join(tmpdir(), "site-"));
try {
  mkdirSync(join(raiz, "rascunhos", "um-artigo"), { recursive: true });
  writeFileSync(join(raiz, "rascunhos", "um-artigo", "index.html"), ARTIGO);
  // entrada inválida não mexe em nada
  assert.throws(() => publica(raiz, "../fora", "2026-12-07"), /Slug inválido/);
  assert.throws(() => publica(raiz, "um-artigo", "07/12/2026"), /Data inválida/);
  assert.throws(() => publica(raiz, "outro", "2026-12-07"), /Não achei rascunhos\/outro/);
  assert.ok(existsSync(join(raiz, "rascunhos", "um-artigo", "index.html")));
  // publica: sai do rascunho, entra no blog com a data do dia, a pasta de rascunhos vazia some
  const r = publica(raiz, "um-artigo", "2026-12-07");
  assert.equal(r.feito, true);
  assert.match(readFileSync(join(raiz, "blog", "um-artigo", "index.html"), "utf8"), /07 de dezembro de 2026/);
  assert.ok(!existsSync(join(raiz, "rascunhos")));
  // disparo repetido: já publicado, sem erro
  assert.deepEqual(publica(raiz, "um-artigo", "2026-12-08"), { feito: false, msg: "blog/um-artigo/ já publicado." });
  assert.match(readFileSync(join(raiz, "blog", "um-artigo", "index.html"), "utf8"), /07 de dezembro de 2026/);
  // rascunho e artigo com o mesmo slug: recusa
  mkdirSync(join(raiz, "rascunhos", "um-artigo"), { recursive: true });
  writeFileSync(join(raiz, "rascunhos", "um-artigo", "index.html"), ARTIGO);
  assert.throws(() => publica(raiz, "um-artigo", "2026-12-07"), /também o rascunho/);
} finally {
  rmSync(raiz, { recursive: true, force: true });
}
console.log("publicar-artigo: ok");
