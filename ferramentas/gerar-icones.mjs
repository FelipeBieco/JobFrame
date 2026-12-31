// Ícone novo no site (data-lucide="nome") só aparece depois de rodar de novo: npm run icones
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as lucide from 'lucide';
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL('..', import.meta.url));
const arquivos = [
  ...readdirSync(raiz).filter((f) => f.endsWith('.html')).map((f) => join(raiz, f)),
  ...readdirSync(join(raiz, 'assets/js')).filter((f) => f.endsWith('.js') && f !== 'icones.js').map((f) => join(raiz, 'assets/js', f)),
];
const nomes = new Set();
for (const f of arquivos) for (const m of readFileSync(f, 'utf8').matchAll(/data-lucide="([a-z0-9-]+)"/g)) nomes.add(m[1]);

const pascal = (n) => n.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('');
const atributos = (o) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
const icones = {};
for (const nome of [...nomes].sort()) {
  const no = lucide[pascal(nome)];
  if (!no) { console.error(`Ícone não encontrado no Lucide: ${nome}`); process.exitCode = 1; continue; }
  const filhos = Array.isArray(no[2]) ? no[2] : no; // formatos diferentes entre versões
  icones[nome] = filhos.map(([tag, attrs]) => `<${tag} ${atributos(attrs)}/>`).join('');
}

const versao = JSON.parse(readFileSync(join(raiz, 'node_modules/lucide/package.json'), 'utf8')).version;
const js = `/* Gerado por ferramentas/gerar-icones.mjs a partir do Lucide ${versao} (licença ISC). Não edite à mão. */
(function () {
  'use strict';
  var ICONES = ${JSON.stringify(icones, null, 0)};
  function svg(nome, classe) {
    var corpo = ICONES[nome];
    if (!corpo) return '';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" class="lucide lucide-' + nome + (classe ? ' ' + classe : '') + '">' + corpo + '</svg>';
  }
  function trocar(raiz) {
    (raiz || document).querySelectorAll('i[data-lucide]').forEach(function (el) {
      var html = svg(el.getAttribute('data-lucide'), el.className);
      if (html) el.outerHTML = html;
    });
  }
  window.JF = window.JF || {};
  window.JF.icones = { svg: svg, trocar: trocar };
})();
`;
writeFileSync(join(raiz, 'assets/js/icones.js'), js);
console.log(`icones.js: ${Object.keys(icones).length} ícones (${(js.length / 1024).toFixed(1)} KB)`);
