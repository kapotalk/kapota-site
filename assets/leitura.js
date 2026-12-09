/* Visitas e leitura até o fim dos artigos (09/12/2026). Spec: docs/2026-12-09-artigos-no-conteudo-e-visitas.md no
   repositório do DS kapota. Roda só em /blog/<slug>/. Sem cookie e sem nada que identifique quem lê: conta uma vez por
   aba (sessionStorage) e manda pro /api/leitura deste site (tools/site/index.js), que repassa pro banco da newsletter.
   As partes puras ficam em globalThis.KpLeitura pro teste (scripts/teste-leitura.mjs). */
(function () {
  "use strict";
  const MARCAS = ["linkedin", "threads", "x", "instagram", "newsletter", "bio"];
  const BUSCAS = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|yandex\.[a-z]+|ecosia\.org|search\.brave\.com)$/;
  const SITES = [
    [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
    [/(^|\.)instagram\.com$/, "instagram"],
    [/(^|\.)threads\.(net|com)$/, "threads"],
    [/(^|\.)facebook\.com$/, "facebook"],
    [/^(t\.co|x\.com|twitter\.com|mobile\.twitter\.com)$/, "x"],
    [/(^|\.)klysman\.com\.br$/, "site"]
  ];
  /** De onde veio: ?origem= conhecido, senão o site anterior, senão "direto". */
  function origemDe(busca, referrer) {
    const marca = new URLSearchParams(busca || "").get("origem");
    if (marca && MARCAS.includes(marca)) return marca;
    let host = "";
    try { host = new URL(referrer).hostname.toLowerCase(); } catch (e) { return "direto"; }
    if (!host) return "direto";
    if (BUSCAS.test(host)) return "busca";
    for (const [re, nome] of SITES) if (re.test(host)) return nome;
    return "outros";
  }
  const slugDe = (caminho) => { const m = /^\/blog\/([a-z0-9-]{1,140})\/?$/.exec(caminho || ""); return m ? m[1] : null; };
  /** O endereço sem a marca, pra quem copiar o link não levar a origem adiante. */
  const semMarca = (href) => { const u = new URL(href); u.searchParams.delete("origem"); return u.pathname + u.search + u.hash; };
  globalThis.KpLeitura = { origemDe, slugDe, semMarca };

  if (typeof document === "undefined" || typeof navigator === "undefined") return;
  if (navigator.webdriver || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  const slug = slugDe(location.pathname);
  if (!slug || !navigator.sendBeacon) return;
  const manda = (tipo, origem) => { try { navigator.sendBeacon("/api/leitura", JSON.stringify({ slug, tipo, origem })); } catch (e) { /* sem contagem */ } };
  const chave = `kp-leitura:${slug}`;
  let estado = null;
  try { estado = JSON.parse(sessionStorage.getItem(chave) || "null"); } catch (e) { estado = null; }
  const guarda = () => { try { sessionStorage.setItem(chave, JSON.stringify(estado)); } catch (e) { /* aba sem storage conta de novo */ } };
  if (!estado) { estado = { origem: origemDe(location.search, document.referrer), fim: false }; guarda(); manda("abriu", estado.origem); }
  if (new URLSearchParams(location.search).has("origem")) history.replaceState(history.state, "", semMarca(location.href));
  if (estado.fim) return;
  const marco = document.querySelector("[data-leitura-fim]");
  if (!marco || !("IntersectionObserver" in window)) return;
  const olho = new IntersectionObserver((itens) => {
    if (!itens.some((i) => i.isIntersecting)) return;
    olho.disconnect();
    estado.fim = true;
    guarda();
    manda("fim", estado.origem);
  });
  olho.observe(marco);
})();
