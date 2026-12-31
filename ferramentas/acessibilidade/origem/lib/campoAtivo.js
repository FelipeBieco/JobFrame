// Lembra o último campo de texto usado, para a prancha de comunicação escrever nele.

let ultimoCampo = null;

const TIPOS_TEXTO = new Set(["text", "search", ""]);

function aceitaTexto(elemento) {
  if (!(elemento instanceof HTMLElement) || elemento.closest("[data-sem-captura]")) return false;
  if (elemento.isContentEditable) return true;
  if (elemento instanceof HTMLTextAreaElement) return !elemento.readOnly && !elemento.disabled;
  return elemento instanceof HTMLInputElement && TIPOS_TEXTO.has(elemento.type) && !elemento.readOnly && !elemento.disabled;
}

export function vigiarCampos() {
  const aoFocar = (evento) => {
    if (aceitaTexto(evento.target)) ultimoCampo = evento.target;
  };
  document.addEventListener("focusin", aoFocar);
  return () => document.removeEventListener("focusin", aoFocar);
}

export const temCampoParaEscrever = () => Boolean(ultimoCampo?.isConnected);

/**
 * Escreve o texto no último campo usado, como se a pessoa tivesse digitado
 * (funciona com campos controlados pelo React e com o editor de relatórios).
 */
export function escreverNoCampo(texto) {
  const campo = ultimoCampo;
  if (!campo?.isConnected) return false;
  campo.focus();
  if (campo.isContentEditable) {
    return document.execCommand("insertText", false, texto);
  }
  const prototipo = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const definirValor = Object.getOwnPropertyDescriptor(prototipo, "value").set;
  const inicio = campo.selectionStart ?? campo.value.length;
  const fim = campo.selectionEnd ?? campo.value.length;
  const separador = inicio > 0 && !/\s$/.test(campo.value.slice(0, inicio)) ? " " : "";
  const novo = `${campo.value.slice(0, inicio)}${separador}${texto}${campo.value.slice(fim)}`;
  definirValor.call(campo, novo.slice(0, campo.maxLength > 0 ? campo.maxLength : undefined));
  campo.dispatchEvent(new Event("input", { bubbles: true }));
  const posicao = inicio + separador.length + texto.length;
  campo.setSelectionRange?.(posicao, posicao);
  return true;
}
