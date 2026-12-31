// Leitura em voz alta com a síntese de voz do próprio navegador (nada é enviado a servidores).

export const vozDisponivel = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Fala o texto na voz do idioma escolhido (ou a mais próxima disponível). */
export function falar(texto, { idioma = "pt-BR", velocidade = 1 } = {}) {
  if (!vozDisponivel() || !texto?.trim()) return;
  window.speechSynthesis.cancel();
  const fala = new SpeechSynthesisUtterance(texto.trim().slice(0, 4000));
  fala.lang = idioma;
  fala.rate = velocidade;
  const vozes = window.speechSynthesis.getVoices();
  const base = idioma.split("-")[0];
  // Vozes do próprio aparelho primeiro: algumas vozes do navegador (como as "Google" do Chrome) funcionam
  // pela internet e mandam o trecho lido para fora. Só sem voz local usa uma dessas.
  const doIdioma = vozes.filter((v) => v.lang === idioma);
  const daBase = vozes.filter((v) => v.lang.startsWith(base));
  const local = (lista) => lista.find((v) => v.localService);
  fala.voice = local(doIdioma) ?? local(daBase) ?? doIdioma[0] ?? daBase[0] ?? null;
  window.speechSynthesis.speak(fala);
}

export function pararFala() {
  if (vozDisponivel()) window.speechSynthesis.cancel();
}

/** Texto selecionado na página (fora de campos de senha). */
export function textoSelecionado() {
  return window.getSelection()?.toString() ?? "";
}
