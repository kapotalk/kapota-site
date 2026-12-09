// Site no ar em www.klysman.com.br desde 03/12/2026 (antes era kapota.com.br).
// O Worker roda antes dos arquivos (run_worker_first no wrangler.jsonc): quem chega por outro endereço
// do site (klysman.com.br sem www, kapota.com.br) recebe 301 pro www.klysman.com.br com o mesmo caminho
// e os mesmos parâmetros, então link antigo de artigo, de newsletter e do Radar cai no artigo certo.
// O www.kapota.com.br é outro Worker (tools/www), que manda direto pra cá também.
// Desde 09/12/2026 também recebe POST /api/leitura do contador dos artigos (assets/leitura.js) e repassa pro
// Worker da newsletter (binding LEITURAS, entrypoint Leituras). Responde 204 sempre, mesmo quando descarta.
const CASA = "www.klysman.com.br";
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/; // wrangler dev: serve os arquivos, sem redirecionar
const LIMITE_POR_MINUTO = 30;
const contagem = new Map(); // só em memória, some quando o Worker recicla; nada vai pro banco

/** true quando a mesma origem de rede passou de 30 leituras no minuto. */
export function passouDoLimite(chave, agora = Date.now(), mapa = contagem) {
  const minuto = Math.floor(agora / 60e3);
  const c = mapa.get(chave);
  if (!c || c.minuto !== minuto) {
    if (mapa.size > 5000) mapa.clear();
    mapa.set(chave, { minuto, n: 1 });
    return false;
  }
  c.n++;
  return c.n > LIMITE_POR_MINUTO;
}

async function leitura(request, env, ctx) {
  try {
    if (env.LEITURAS && !passouDoLimite(request.headers.get("cf-connecting-ip") || "")) {
      const d = JSON.parse((await request.text()).slice(0, 2000));
      const feito = env.LEITURAS.registrar({ slug: d.slug, tipo: d.tipo, origem: d.origem }).catch(() => {});
      if (ctx && ctx.waitUntil) ctx.waitUntil(feito); else await feito;
    }
  } catch (e) { /* corpo ruim: descarta */ }
  return new Response(null, { status: 204 });
}

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname !== CASA && !LOCAL.test(url.hostname)) {
      url.hostname = CASA;
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/api/leitura" && request.method === "POST") return leitura(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
