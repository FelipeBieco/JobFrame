// Acesso rápido por toque: arrastar da esquerda para a direita abre o painel; arrastar de volta fecha.

const FAIXA = 0.35;
const FAIXA_MAX = 160;
const TRAVA = 10;

// Aqui o dedo já tem outra função (carrossel, campo, controle) ou há outra janela por cima.
const OCUPADOS = [
  "[data-a11y-sem-gesto]", "input", "select", "textarea", "[contenteditable='true']", "video", "audio", "canvas",
  "dialog", "[role='dialog']", "[role='slider']", "[aria-roledescription]", ".swiper", ".slick-slider", ".embla", ".splide",
].join(",");

export const ehToque = () => typeof matchMedia === "function" && matchMedia("(hover: none) and (pointer: coarse)").matches;

function rolaDeLado(el) {
  for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
  }
  return false;
}

function podeAbrir(alvo, x) {
  return x <= Math.min(innerWidth * FAIXA, FAIXA_MAX)
    && !alvo.closest(OCUPADOS)
    && !document.querySelector("[aria-modal='true'], dialog[open]")
    && !rolaDeLado(alvo)
    && !String(getSelection?.() ?? "");
}

/**
 * `estado()` devolve { aberto, lado, largura }.
 * `aoComecar()`, `aoMover(fração visível de 0 a 1)` e `aoTerminar(deve ficar aberto?)` controlam o painel.
 */
export function vigiarArraste({ estado, aoComecar, aoMover, aoTerminar }) {
  let gesto = null;

  const comecar = (e) => {
    // Um segundo dedo é pinça de zoom, não arraste.
    if (e.touches.length !== 1) {
      terminar(false);
      return;
    }
    // Com zoom, arrastar serve para passear pela página ampliada.
    if (!(e.target instanceof Element) || !ehToque() || (window.visualViewport?.scale ?? 1) > 1.01) return;
    const { aberto, lado, largura } = estado();
    const { clientX: x, clientY: y } = e.touches[0];
    if (aberto ? !e.target.closest(".a11y-painel, .a11y-painel__fundo") || e.target.closest("input, select") : !podeAbrir(e.target, x)) return;
    gesto = { x, y, largura, aberto, sentido: aberto && lado === "esquerda" ? -1 : 1, travado: false, fracao: aberto ? 1 : 0, amostra: [x, e.timeStamp], velocidade: 0 };
  };

  const mover = (e) => {
    if (!gesto) return;
    const { clientX, clientY } = e.touches[0];
    const dx = (clientX - gesto.x) * gesto.sentido;
    const dy = Math.abs(clientY - gesto.y);
    if (!gesto.travado) {
      if (Math.abs(dx) < TRAVA && dy < TRAVA) return;
      if (dx < dy * 1.5 || !e.cancelable || e.defaultPrevented) {
        gesto = null;
        return;
      }
      gesto.travado = true;
      aoComecar();
    }
    if (e.cancelable) e.preventDefault();
    const [xAntes, tAntes] = gesto.amostra;
    if (e.timeStamp > tAntes) gesto.velocidade = ((clientX - xAntes) * gesto.sentido) / (e.timeStamp - tAntes);
    gesto.amostra = [clientX, e.timeStamp];
    const andou = Math.min(1, Math.max(0, dx / gesto.largura));
    gesto.fracao = gesto.aberto ? 1 - andou : andou;
    aoMover(gesto.fracao);
  };

  function terminar(valeu) {
    const g = gesto;
    gesto = null;
    if (!g?.travado) return;
    const andou = g.aberto ? 1 - g.fracao : g.fracao;
    const concluiu = valeu && (andou > 0.4 || g.velocidade > 0.4);
    aoTerminar(concluiu ? !g.aberto : g.aberto);
  }

  const soltar = () => terminar(true);
  const cancelar = () => terminar(false);
  document.addEventListener("touchstart", comecar, { passive: true });
  // passive: false é necessário para a página não rolar junto com o painel.
  document.addEventListener("touchmove", mover, { passive: false });
  document.addEventListener("touchend", soltar);
  document.addEventListener("touchcancel", cancelar);
  return () => {
    document.removeEventListener("touchstart", comecar);
    document.removeEventListener("touchmove", mover);
    document.removeEventListener("touchend", soltar);
    document.removeEventListener("touchcancel", cancelar);
  };
}
