(function () {
  'use strict';
  if (!window.Acessibilidade) return;
  window.JF = window.JF || {};
  window.JF.acessibilidade = window.Acessibilidade.iniciar({
    chaveArmazenamento: 'jobframe-a11y',
    idioma: 'pt-BR',
    // As cores vêm do CSS do site (--jf-a11y-*), nos temas claro e escuro.
    tema: {
      primaria: 'var(--jf-a11y-primaria)', textoPrimaria: 'var(--jf-a11y-texto-primaria)',
      destaque: 'var(--jf-a11y-destaque)', textoDestaque: 'var(--jf-a11y-texto-destaque)',
      fundo: 'var(--jf-a11y-fundo)', texto: 'var(--jf-a11y-texto)', textoSuave: 'var(--jf-a11y-texto-suave)',
      superficie: 'var(--jf-a11y-superficie)', superficieHover: 'var(--jf-a11y-superficie-hover)', borda: 'var(--jf-a11y-borda)', raio: '2px',
    },
    // Flutua só na página inicial; nas outras, o botão fica no topo (guia 7.8).
    mostrarBotao: document.body.classList.contains('pagina-inicio'),
    lugarDoBotao: '.jf-pular',
    textos: { painel: { abrir: 'Acessibilidade' } },
    // Quem usa o JobFrame procura trabalho: cartões básicos e de trabalho e atendimento.
    prancha: ['basico', 'trabalho'],
    // Avisos do menu saem no mesmo lugar dos avisos do site.
    aoAvisar: function (mensagem, tipo) { if (window.JF.avisar) window.JF.avisar(mensagem, tipo); },
  });
})();
