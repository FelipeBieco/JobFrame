(function () {
  'use strict';

  // O site tem um tema só, o escuro. As chaves de tema de versões anteriores não servem mais.
  function iniciarTema() {
    document.body.classList.remove('dark-theme');
    try { ['jobframe-theme', 'jobframe-tema'].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* sem armazenamento */ }
  }

  function iniciarMenuCelular() {
    const botao = document.getElementById('mobile-menu-toggle');
    const menu = document.getElementById('menu-principal');
    if (!botao || !menu) return;
    const definir = (aberto) => {
      menu.classList.toggle('jf-aberto', aberto);
      botao.setAttribute('aria-expanded', String(aberto));
      botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    };
    botao.addEventListener('click', () => definir(!menu.classList.contains('jf-aberto')));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) definir(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('jf-aberto')) { definir(false); botao.focus(); }
    });
  }

  let caixaAvisos = null;
  function avisar(mensagem, tipo = 'info', duracao) {
    if (!caixaAvisos) {
      caixaAvisos = document.createElement('div');
      caixaAvisos.className = 'jf-avisos';
      caixaAvisos.setAttribute('role', 'status');
      caixaAvisos.setAttribute('aria-live', 'polite');
      document.body.appendChild(caixaAvisos);
    }
    const aviso = document.createElement('div');
    aviso.className = `jf-aviso jf-aviso--${tipo}`;
    aviso.setAttribute('data-a11y-aviso', '');
    aviso.textContent = mensagem;
    caixaAvisos.appendChild(aviso);
    // Quem liga os "alertas visuais" no menu de acessibilidade precisa de mais tempo para ler.
    const longo = document.documentElement.hasAttribute('data-a11y-alertas');
    setTimeout(() => aviso.remove(), duracao || (longo ? 10000 : tipo === 'erro' ? 7000 : 4500));
  }

  function confirmar({ titulo, texto, ok = 'Confirmar', cancelar = 'Cancelar', perigo = false, extra }) {
    return new Promise((resolver) => {
      const dialogo = document.createElement('dialog');
      dialogo.className = 'jf-dialogo';
      dialogo.setAttribute('aria-labelledby', 'jf-dialogo-titulo');
      dialogo.innerHTML = `<h2 id="jf-dialogo-titulo" class="jf-dialogo-titulo"></h2><div class="jf-dialogo-texto"></div>
        <div class="jf-dialogo-acoes"><button type="button" class="jf-botao jf-botao--secundario" data-r="nao"></button>${extra ? '<button type="button" class="jf-botao jf-botao--secundario" data-r="extra"></button>' : ''}<button type="button" class="jf-botao ${perigo ? 'jf-botao--perigo-cheio' : 'jf-botao--primario'}" data-r="sim"></button></div>`;
      dialogo.querySelector('h2').textContent = titulo;
      const corpo = dialogo.querySelector('.jf-dialogo-texto');
      if (typeof texto === 'string') corpo.textContent = texto; else if (texto) corpo.appendChild(texto);
      dialogo.querySelector('[data-r="nao"]').textContent = cancelar;
      dialogo.querySelector('[data-r="sim"]').textContent = ok;
      if (extra) dialogo.querySelector('[data-r="extra"]').textContent = extra;
      const anterior = document.activeElement;
      let resposta = false;
      dialogo.addEventListener('click', (e) => {
        const b = e.target.closest('[data-r]');
        if (b) { resposta = b.dataset.r === 'sim' ? true : b.dataset.r === 'extra' ? 'extra' : false; dialogo.close(); }
        else if (e.target === dialogo) dialogo.close();
      });
      dialogo.addEventListener('close', () => {
        dialogo.remove();
        if (anterior && anterior.focus) anterior.focus();
        resolver(resposta);
      });
      document.body.appendChild(dialogo);
      dialogo.showModal();
      dialogo.querySelector('[data-r="sim"]').focus();
    });
  }

  const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-a11y-sem-animacao');

  function iniciarMenuCompleto() {
    const painel = document.getElementById('jf-menu-completo');
    const abrir = document.querySelector('.jf-nav-inferior-menu');
    if (!painel || typeof painel.showModal !== 'function') return;
    let origem = null;
    const mostrar = () => {
      if (painel.open) return;
      origem = document.activeElement;
      painel.showModal();
      if (abrir) abrir.setAttribute('aria-expanded', 'true');
    };
    let fechando = 0;
    const entrar = () => { clearTimeout(fechando); mostrar(); painel.getBoundingClientRect(); painel.classList.add('jf-entrou'); };
    const sair = () => {
      if (!painel.open) return;
      painel.classList.remove('jf-entrou', 'jf-arrastando');
      // Se abrir de novo enquanto desliza para fora, não fecha.
      const fim = () => { clearTimeout(fechando); if (painel.open && !painel.classList.contains('jf-entrou')) painel.close(); };
      if (semMovimento()) return fim();
      painel.addEventListener('transitionend', fim, { once: true });
      clearTimeout(fechando);
      fechando = setTimeout(fim, 400);
    };
    if (abrir) abrir.addEventListener('click', entrar);
    // Esc também desliza para fora, em vez de sumir de uma vez.
    painel.addEventListener('cancel', (e) => { e.preventDefault(); sair(); });
    painel.addEventListener('close', () => {
      painel.classList.remove('jf-entrou', 'jf-arrastando');
      if (abrir) abrir.setAttribute('aria-expanded', 'false');
      const volta = origem && origem.isConnected && origem !== document.body ? origem : abrir;
      if (volta && volta.focus) volta.focus();
    });
    painel.addEventListener('click', (e) => {
      // Clique no próprio <dialog> é clique no fundo escurecido, fora do painel.
      if (e.target === painel || e.target.closest('[data-fechar-menu]')) sair();
    });
    arrastarMenu(painel, mostrar, sair);
  }

  // Arrastar da direita para a esquerda abre o menu lateral; arrastar de volta fecha. Só em tela de toque.
  // O sentido contrário (da esquerda) é do menu de acessibilidade.
  function arrastarMenu(painel, mostrar, sair) {
    const OCUPADOS = '[data-a11y-sem-gesto], input, select, textarea, [contenteditable="true"], video, audio, canvas, [role="slider"], [aria-roledescription], .a11y-escopo';
    const ehToque = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
    const rolaDeLado = (el) => {
      for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
      }
      return false;
    };
    let g = null;
    document.addEventListener('touchstart', (e) => {
      g = null;
      if (e.touches.length !== 1 || !(e.target instanceof Element) || !ehToque()) return;
      // Com zoom, arrastar serve para passear pela página ampliada.
      if (window.visualViewport && window.visualViewport.scale > 1.01) return;
      const { clientX: x, clientY: y } = e.touches[0];
      const aberto = painel.open;
      if (aberto) {
        if (e.target.closest('input, select, textarea')) return;
      } else {
        // Perto da lateral (até 35% da largura), e não só na borda, que o celular usa para voltar de página.
        if (x < innerWidth - Math.min(innerWidth * 0.35, 160)) return;
        if (e.target.closest(OCUPADOS) || document.querySelector('[aria-modal="true"], dialog[open]') || rolaDeLado(e.target) || String(getSelection ? getSelection() : '')) return;
      }
      g = { x, y, aberto, travado: false, fracao: aberto ? 1 : 0, largura: painel.offsetWidth || Math.min(352, innerWidth * 0.88), antes: [0, e.timeStamp], velocidade: 0 };
    }, { passive: true });
    // passive: false para a página não rolar junto com o painel.
    document.addEventListener('touchmove', (e) => {
      if (!g) return;
      const { clientX, clientY } = e.touches[0];
      const andouX = g.aberto ? clientX - g.x : g.x - clientX;
      const dy = Math.abs(clientY - g.y);
      if (!g.travado) {
        if (Math.abs(andouX) < 10 && dy < 10) return;
        if (andouX < dy * 1.5 || !e.cancelable || e.defaultPrevented) { g = null; return; }
        g.travado = true;
        if (!g.aberto) mostrar();
        painel.style.setProperty('--arraste', String(g.fracao));
        painel.classList.add('jf-arrastando');
      }
      if (e.cancelable) e.preventDefault();
      const [antes, t] = g.antes;
      if (e.timeStamp > t) g.velocidade = (andouX - antes) / (e.timeStamp - t);
      g.antes = [andouX, e.timeStamp];
      const parte = Math.min(1, Math.max(0, andouX / g.largura));
      g.fracao = g.aberto ? 1 - parte : parte;
      painel.style.setProperty('--arraste', String(g.fracao));
    }, { passive: false });
    const soltar = (valeu) => {
      const gesto = g;
      g = null;
      if (!gesto || !gesto.travado) return;
      const parte = gesto.aberto ? 1 - gesto.fracao : gesto.fracao;
      // Abre se já apareceu quase metade ou se o movimento foi rápido; senão volta.
      const concluiu = valeu && (parte > 0.4 || gesto.velocidade > 0.4);
      const ficaAberto = concluiu ? !gesto.aberto : gesto.aberto;
      if (ficaAberto) { painel.classList.add('jf-entrou'); painel.classList.remove('jf-arrastando'); } else sair();
    };
    document.addEventListener('touchend', () => soltar(true));
    document.addEventListener('touchcancel', () => soltar(false));
  }

  function iniciarBotoesAcessibilidade() {
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-abrir-acessibilidade]')) return;
      const menu = document.getElementById('jf-menu-completo');
      if (menu && menu.open) menu.close();
      if (window.JF.acessibilidade) window.JF.acessibilidade.abrirPainel();
    });
  }

  function iniciar() {
    iniciarTema();
    iniciarMenuCelular();
    iniciarMenuCompleto();
    iniciarBotoesAcessibilidade();
    document.querySelectorAll('[data-ano-atual]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
    if (window.JF.icones) window.JF.icones.trocar(document);
  }

  window.JF = window.JF || {};
  function romano(n) {
    let r = '';
    [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
      .forEach(([v, l]) => { while (n >= v) { r += l; n -= v; } });
    return r;
  }
  window.JF.romano = romano;
  window.JF.avisar = avisar;
  window.JF.confirmar = confirmar;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
