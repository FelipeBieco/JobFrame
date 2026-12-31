// VLibras: tradução de textos do site para Libras, com avatar 3D (serviço gratuito do Governo Federal).
// Só é carregado quando a pessoa liga a opção, porque baixa recursos de vlibras.gov.br.

const ENDERECO = "https://vlibras.gov.br/app";
let carregando = null;

function criarMarcacao() {
  const raiz = document.createElement("div");
  raiz.setAttribute("vw", "");
  raiz.className = "enabled";
  raiz.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
  document.body.append(raiz);
  return raiz;
}

/** Mostra o botão do VLibras (carrega o widget na primeira vez). */
export function ativarVLibras() {
  const existente = document.querySelector("[vw]");
  if (existente) {
    existente.style.display = "";
    return carregando ?? Promise.resolve();
  }
  criarMarcacao();
  carregando = new Promise((resolver, rejeitar) => {
    const script = document.createElement("script");
    script.src = `${ENDERECO}/vlibras-plugin.js`;
    script.async = true;
    script.onload = () => {
      new window.VLibras.Widget(ENDERECO);
      // O widget inicia no "load" da página, que já aconteceu numa aplicação React.
      if (typeof window.onload === "function") window.onload();
      resolver();
    };
    script.onerror = () => rejeitar(new Error("Não foi possível carregar o VLibras."));
    document.body.append(script);
  });
  return carregando;
}

/** Esconde o VLibras (o script fica em memória até a página ser recarregada). */
export function desativarVLibras() {
  const raiz = document.querySelector("[vw]");
  if (raiz) raiz.style.display = "none";
}
