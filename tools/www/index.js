// www.kapota.com.br -> www.klysman.com.br, mantendo caminho e parâmetros (301). Desde 03/12/2026 o site
// mora no www.klysman.com.br; antes este Worker mandava pro kapota.com.br. Ir direto evita dois saltos.
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.hostname = "www.klysman.com.br";
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  },
};
