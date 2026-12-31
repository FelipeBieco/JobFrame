// Ponto de entrada do arquivo pronto (assets/acessibilidade/acessibilidade.js).
// Expõe window.Acessibilidade para qualquer página, sem React e sem etapa de build no site.
import { iniciar, obter, iconeAcessibilidade, CONFIG_PADRAO, RECURSOS_PADRAO, piscarTela, falar, pararFala } from "./menu.js";
import { IDIOMAS, CONJUNTOS_PRANCHA } from "./origem/textos.js";

window.Acessibilidade = {
  versao: "2.1.0-js",
  iniciar, obter, iconeAcessibilidade, piscarTela, falar, pararFala,
  CONFIG_PADRAO, RECURSOS_PADRAO, CONJUNTOS_PRANCHA, idiomas: Object.keys(IDIOMAS),
};
