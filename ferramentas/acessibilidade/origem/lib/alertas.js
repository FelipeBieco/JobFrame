// Recursos para quem não ouve: alertas visuais e legendas sempre ligadas.

/**
 * Seletores dos avisos (toasts) mais comuns. Funciona com Sonner, React-Toastify,
 * react-hot-toast, Notistack e com qualquer elemento role="alert".
 * Dá para trocar pela prop `seletorAvisos` do provedor.
 */
export const SELETOR_AVISOS_PADRAO = [
  "[data-sonner-toast]",
  ".Toastify__toast",
  "[data-hot-toast]",
  ".notistack-SnackbarContainer > *",
  '[role="alert"]',
  "[data-a11y-aviso]",
].join(", ");

const raiz = () => document.documentElement;
let tempoPiscar;

/** Pisca uma borda na tela inteira. Pode ser chamado direto pelo projeto (ex.: ao tocar um som). */
export function piscarTela() {
  const html = raiz();
  html.classList.remove("a11y-alerta");
  // Força o navegador a reiniciar a animação.
  void html.offsetWidth;
  html.classList.add("a11y-alerta");
  clearTimeout(tempoPiscar);
  tempoPiscar = setTimeout(() => html.classList.remove("a11y-alerta"), 1600);
}

/** Pisca a tela sempre que aparece um aviso novo na página. */
export function vigiarAvisos(seletor = SELETOR_AVISOS_PADRAO) {
  const ehAviso = (n) => n instanceof Element && (n.matches(seletor) || n.querySelector(seletor));
  const observador = new MutationObserver((mudancas) => {
    if (mudancas.some((m) => [...m.addedNodes].some(ehAviso))) piscarTela();
  });
  observador.observe(document.body, { childList: true, subtree: true });
  return () => {
    observador.disconnect();
    clearTimeout(tempoPiscar);
    raiz().classList.remove("a11y-alerta");
  };
}

/** Liga as legendas de todos os vídeos que tiverem legenda (inclusive os que aparecerem depois). */
export function vigiarLegendas() {
  const ligar = (video) => {
    for (const faixa of video.textTracks ?? []) {
      if (["captions", "subtitles"].includes(faixa.kind)) faixa.mode = "showing";
    }
  };
  document.querySelectorAll("video").forEach(ligar);
  const observador = new MutationObserver((mudancas) => {
    for (const m of mudancas) {
      for (const n of m.addedNodes) {
        if (!(n instanceof Element)) continue;
        if (n.matches("video")) ligar(n);
        n.querySelectorAll?.("video").forEach(ligar);
      }
    }
  });
  observador.observe(document.body, { childList: true, subtree: true });
  return () => observador.disconnect();
}
