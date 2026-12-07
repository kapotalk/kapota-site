#!/usr/bin/env node
// Publica um rascunho do Leitura de Mercado (07/12/2026). Quem chama é o workflow "Publicar artigo", disparado pelo
// painel na hora que o Klysman marcou no Calendário (spec no painel: docs/2026-12-07-artigo-no-site.md).
//   rascunhos/<slug>/index.html  ->  blog/<slug>/index.html, com a data exibida e o datePublished do dia da publicação
// Rascunho não vai pro ar (.assetsignore) e o generate-site.mjs só lê blog/. Depois deste script vem o generate-site.mjs.
//
// Uso: node scripts/publicar-artigo.mjs <slug> <AAAA-MM-DD>
// Artigo já em blog/ e sem rascunho: "já publicado", sai sem erro (o painel pode disparar duas vezes sem estrago).
// SITE_RAIZ=<pasta> troca a raiz do site (só pra teste).
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "07 de dezembro de 2026" de "2026-12-07". */
export function dataExibida(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} de ${MESES[m - 1]} de ${a}`;
}

/** Troca a data exibida (o <span> depois da série) e as datas do JSON-LD. Falha se o artigo não tiver as duas. */
export function comData(html, iso) {
  const exibida = /(<span class="cat">[^<]+<\/span>\s*<span>)[^<]+(<\/span>)/;
  if (!exibida.test(html)) throw new Error("Não achei a data exibida no artigo (o <span> depois da série).");
  if (!/"datePublished":\s*"[0-9-]+"/.test(html)) throw new Error("Não achei o datePublished no artigo.");
  return html
    .replace(exibida, `$1${dataExibida(iso)}$2`)
    .replace(/("datePublished":\s*")[0-9-]+(")/, `$1${iso}$2`)
    .replace(/("dateModified":\s*")[0-9-]+(")/, `$1${iso}$2`);
}

export function publica(raiz, slug, iso) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug || "") || slug.length > 100) throw new Error(`Slug inválido: "${slug}".`);
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(iso || "")) throw new Error(`Data inválida: "${iso}" (use AAAA-MM-DD).`);
  const rascunho = join(raiz, "rascunhos", slug), destino = join(raiz, "blog", slug);
  const temRascunho = existsSync(join(rascunho, "index.html"));
  if (!temRascunho && existsSync(join(destino, "index.html"))) return { feito: false, msg: `blog/${slug}/ já publicado.` };
  if (!temRascunho) throw new Error(`Não achei rascunhos/${slug}/index.html.`);
  if (existsSync(destino)) throw new Error(`Já existe blog/${slug}/ e também o rascunho. Confira qual vale antes de publicar.`);
  const html = comData(readFileSync(join(rascunho, "index.html"), "utf8"), iso);
  mkdirSync(join(raiz, "blog"), { recursive: true });
  renameSync(rascunho, destino);
  writeFileSync(join(destino, "index.html"), html);
  const pasta = join(raiz, "rascunhos");
  if (existsSync(pasta) && !readdirSync(pasta).length) rmSync(pasta, { recursive: true });
  return { feito: true, msg: `blog/${slug}/ publicado com a data ${dataExibida(iso)}.` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raiz = process.env.SITE_RAIZ || join(dirname(fileURLToPath(import.meta.url)), "..");
  try {
    console.log(publica(raiz, process.argv[2], process.argv[3]).msg);
  } catch (e) {
    console.error("Erro: " + e.message);
    process.exit(1);
  }
}
