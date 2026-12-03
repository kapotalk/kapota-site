// Site no ar em www.klysman.com.br desde 03/12/2026 (antes era kapota.com.br).
// O Worker roda antes dos arquivos (run_worker_first no wrangler.jsonc): quem chega por outro endereço
// do site (klysman.com.br sem www, kapota.com.br) recebe 301 pro www.klysman.com.br com o mesmo caminho
// e os mesmos parâmetros, então link antigo de artigo, de newsletter e do Radar cai no artigo certo.
// O www.kapota.com.br é outro Worker (tools/www), que manda direto pra cá também.
const CASA = "www.klysman.com.br";
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/; // wrangler dev: serve os arquivos, sem redirecionar

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== CASA && !LOCAL.test(url.hostname)) {
      url.hostname = CASA;
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
