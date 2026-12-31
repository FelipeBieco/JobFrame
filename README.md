# JobFrame

Currículos e cartas de apresentação de graça, sem cadastro e sem enviar dados: o que a pessoa escreve fica no navegador dela. Site estático em HTML, CSS e JavaScript, publicado pelo GitHub Pages.

Tem 25 modelos com filtros e recomendação, prévia ao vivo, vários currículos no aparelho, carta de apresentação, dicas e download em PDF, Word, PNG e JPG.

## Rodar no computador

Só precisa do Node.js 22 ou mais novo, no Windows, no macOS ou no Linux.

```bash
npm install                        # ferramentas de desenvolvimento; o site em si não precisa
npx playwright install chromium    # navegador dos testes, uma vez só
npm run servir                     # http://localhost:8766 (Ctrl + C desliga)
```

## Depois de mudar algo

```bash
npm run construir    # monta as páginas, ícones, menu de acessibilidade, bibliotecas e prévias de link
npm test             # testes de navegador do site e do menu de acessibilidade (o servidor sobe sozinho)
npm run empacotar    # gera ../revisaoNN-jobframe.zip, com o número da última revisão do PROGRESSO.md
```

As páginas `.html` da raiz são geradas: edite em `ferramentas/paginas/`. Para usar um Chrome já instalado: `CHROME_PATH=/caminho/do/chrome npm test`.

## Onde ficam os dados

- **Da pessoa:** só no `localStorage` do navegador dela (`jobframe_curriculos`, `jobframe-a11y`, `jobframe-a11y-prancha`). Não há servidor.
- **Do site:** modelos em `assets/js/modelos.js`, pessoas de exemplo (fictícias) em `assets/js/inicio.js`, endereço do site em `ferramentas/site.json`.
- **Histórico das revisões:** `PROGRESSO.md`.

## Licenças de terceiros

- Letras: Libre Bodoni, Jost e as letras dos modelos, do Google Fonts (SIL OFL 1.1); OpenDyslexic e Atkinson Hyperlegible no menu de acessibilidade (SIL OFL 1.1).
- Ícones: [Lucide](https://lucide.dev) (ISC). Imagens do currículo: [html2canvas](https://html2canvas.hertzen.com) (MIT), em `assets/vendor/`.
