// Descobre a cor principal do site quando o projeto não informou nenhuma.

const NOMES = [
  "--cor-principal", "--cor-primaria", "--primaria", "--primary", "--primary-color",
  "--color-primary", "--bs-primary", "--brand", "--brand-color",
];

function rgb(cor) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = cor;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a === 255 ? [r, g, b] : null;
}

export function contrasteComBranco(cor) {
  const [r, g, b] = cor.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** Quanto da cor manter ao misturar com preto. Pede 5,2:1 porque a cor também é texto sobre o fundo levemente tingido dos botões. */
export function quantoManter(cor) {
  for (let p = 100; p > 0; p -= 5) if (contrasteComBranco(cor.map((v) => (v * p) / 100)) >= 5.2) return p;
  return 0;
}

function procurar() {
  const css = getComputedStyle(document.documentElement);
  for (const nome of NOMES) {
    const valor = css.getPropertyValue(nome).trim();
    if (!valor) continue;
    // O shadcn/ui guarda só os números: "221 83% 53%".
    if (CSS.supports("color", valor)) return [`var(${nome})`, rgb(valor)];
    if (CSS.supports("color", `hsl(${valor})`)) return [`hsl(var(${nome}))`, rgb(`hsl(${valor})`)];
  }
  const meta = document.querySelector("meta[name='theme-color']")?.content;
  const cor = meta && CSS.supports("color", meta) && rgb(meta);
  // Muitos sites põem ali a cor do fundo; clara demais, não serve de cor principal.
  return cor && contrasteComBranco(cor) >= 3 ? [meta, cor] : null;
}

/** Mantém --a11y-cor-site igual à cor do site, inclusive quando o tema claro ou escuro muda. */
export function seguirCorDoSite() {
  const raiz = document.documentElement;
  const aplicar = () => {
    const [cor, valor] = procurar() ?? [];
    if (!valor) {
      raiz.style.removeProperty("--a11y-cor-site");
      return;
    }
    const manter = quantoManter(valor);
    raiz.style.setProperty("--a11y-cor-site", manter === 100 ? cor : `color-mix(in srgb, ${cor} ${manter}%, black)`);
  };
  aplicar();
  const vigia = new MutationObserver(aplicar);
  const opcoes = { attributes: true, attributeFilter: ["class", "data-theme", "data-bs-theme", "data-mode"] };
  vigia.observe(raiz, opcoes);
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  sistema.addEventListener("change", aplicar);
  window.addEventListener("load", aplicar);
  return () => {
    vigia.disconnect();
    sistema.removeEventListener("change", aplicar);
    window.removeEventListener("load", aplicar);
    raiz.style.removeProperty("--a11y-cor-site");
  };
}
