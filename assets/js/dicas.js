(function () {
  'use strict';
  const JF = window.JF;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-a11y-sem-animacao');

  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-usar]');
    if (!b) return;
    const texto = b.closest('.jf-exemplo').querySelector('p').textContent.trim();
    let e = JF.dados.atual();
    if (!e) { JF.dados.novo(); e = JF.dados.atual(); }
    const d = e.dados;
    if (d.objective && d.objective.trim() && d.objective.trim() !== texto) {
      const ok = await JF.confirmar({ titulo: 'Trocar o objetivo?', texto: `Seu objetivo atual é: “${d.objective.trim()}”. Quer trocar pelo exemplo?`, ok: 'Trocar' });
      if (!ok) return;
    }
    d.objective = texto;
    JF.dados.salvar(d);
    JF.dados.definirEtapa(1);
    JF.avisar('Pronto: o exemplo virou o objetivo. Abra o editor para ajustar com as suas palavras.', 'sucesso', 7000);
    b.textContent = 'Usado ✓';
  });

  function montarCarrosseis() {
    $$('[data-carrossel]').forEach((c) => {
      const itens = $$('.dc-ad-item', c);
      if (itens.length < 2) return;
      c.dataset.pronto = '1';
      let i = 0;
      const nav = document.createElement('div');
      nav.className = 'dc-ad-nav';
      nav.innerHTML = '<button type="button" class="jf-botao jf-botao--secundario" data-ad="-1">← <span class="jf-visualmente-oculto">Exemplo anterior</span></button><span aria-live="polite"></span><button type="button" class="jf-botao jf-botao--secundario" data-ad="1"><span class="jf-visualmente-oculto">Próximo exemplo</span> →</button>';
      c.appendChild(nav);
      const mostrar = () => {
        itens.forEach((x, k) => x.classList.toggle('dc-ad-atual', k === i));
        $('span[aria-live]', nav).textContent = `Exemplo ${i + 1} de ${itens.length}`;
      };
      const ir = (sentido) => { i = (i + sentido + itens.length) % itens.length; mostrar(); };
      nav.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-ad]');
        if (b) ir(Number(b.dataset.ad));
      });
      let toqueX = null;
      c.addEventListener('touchstart', (ev) => { toqueX = ev.touches[0].clientX; }, { passive: true });
      c.addEventListener('touchend', (ev) => {
        if (toqueX === null) return;
        const dx = ev.changedTouches[0].clientX - toqueX;
        toqueX = null;
        if (Math.abs(dx) > 40) ir(dx < 0 ? 1 : -1);
      }, { passive: true });
      mostrar();
    });
  }

  const perguntas = () => $$('.dc-q');
  function guardarOriginais() {
    perguntas().forEach((q) => { q.dataset.estavaAberta = q.open ? '1' : ''; });
  }
  function limparMarcas() {
    $$('mark.dc-marca').forEach((m) => m.replaceWith(document.createTextNode(m.textContent)));
    $$('.dc-q summary').forEach((s) => s.normalize());
  }
  function marcar(el, termos) {
    // Marca o termo só nos títulos das perguntas (texto simples).
    const texto = el.textContent;
    const n = normal(texto);
    const faixas = [];
    termos.forEach((t) => { let k = n.indexOf(t); while (k >= 0) { faixas.push([k, k + t.length]); k = n.indexOf(t, k + t.length); } });
    if (!faixas.length) return;
    faixas.sort((a, b) => a[0] - b[0]);
    let html = '', ult = 0;
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    faixas.forEach(([a, b]) => { if (a < ult) return; html += esc(texto.slice(ult, a)) + `<mark class="dc-marca">${esc(texto.slice(a, b))}</mark>`; ult = b; });
    el.innerHTML = html + esc(texto.slice(ult));
  }
  let buscando = false;
  function buscar(valor) {
    limparMarcas();
    // Palavras longas valem pelo começo: “salario” acha “salarial”, “experiencias” acha “experiência”.
    const termos = normal(valor).split(/\s+/).filter((t) => t.length > 1).map((t) => (t.length > 5 ? t.slice(0, Math.max(5, t.length - 2)) : t));
    if (!termos.length) {
      perguntas().forEach((q) => { q.classList.remove('dc-sem-resultado'); if (buscando) q.open = q.dataset.estavaAberta === '1'; });
      $$('.dc-grupo').forEach((g) => g.classList.remove('dc-sem-resultado'));
      $('#dc-nada').hidden = true;
      $('#dc-resultado').textContent = '';
      buscando = false;
      return;
    }
    if (!buscando) { guardarOriginais(); buscando = true; }
    let n = 0;
    perguntas().forEach((q) => {
      const grupo = q.closest('.dc-grupo');
      const alvo = normal(`${q.textContent} ${$('.dc-grupo-titulo', grupo).textContent}`);
      const achou = termos.every((t) => alvo.includes(t));
      q.classList.toggle('dc-sem-resultado', !achou);
      if (achou) { n += 1; marcar($('summary', q), termos); }
      q.open = achou && n <= 2;
    });
    $$('.dc-grupo').forEach((g) => g.classList.toggle('dc-sem-resultado', !$$('.dc-q:not(.dc-sem-resultado)', g).length));
    $('#dc-nada').hidden = n > 0;
    $('#dc-resultado').textContent = n ? `${n} ${n === 1 ? 'pergunta encontrada' : 'perguntas encontradas'}` : 'Nenhuma pergunta encontrada';
  }

  function abrirDoEndereco(rolar) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const alvo = document.getElementById(id);
    if (!alvo) return;
    let q = alvo.matches('.dc-q') ? alvo : null;
    if (!q && alvo.matches('.dc-grupo-titulo')) q = $('.dc-q', alvo.closest('.dc-grupo'));
    if (q) {
      if ($('#dc-campo').value) { $('#dc-campo').value = ''; buscar(''); }
      q.open = true;
    }
    if (rolar) {
      alvo.scrollIntoView({ behavior: reduzir() ? 'auto' : 'smooth', block: 'start' });
      const foco = q ? $('summary', q) : alvo;
      setTimeout(() => foco.focus({ preventScroll: true }), reduzir() ? 0 : 350);
    }
  }

  function ligarGuia() {
    const grupos = $$('.dc-grupo');
    const lidos = new Set();
    const marcarAtual = (id) => $$('.dc-guia-lista a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.parte === id)));
    const marcarLido = (id) => {
      if (lidos.has(id)) return;
      lidos.add(id);
      const a = $(`.dc-guia-lista a[data-parte="${id}"]`);
      if (a) { $('.dc-lido', a).textContent = '✓ lido'; }
      $('#dc-guia-cheia').style.width = `${(lidos.size / grupos.length) * 100}%`;
    };
    // "Lida" quando alguma pergunta do grupo foi aberta.
    grupos.forEach((g) => $$('.dc-q', g).forEach((q) => q.addEventListener('toggle', () => { if (q.open) { marcarLido(g.dataset.grupo); marcarAtual(g.dataset.grupo); } })));
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((es) => {
        es.filter((e) => e.isIntersecting).forEach((e) => marcarAtual(e.target.dataset.grupo));
      }, { rootMargin: '-30% 0px -60% 0px' });
      grupos.forEach((g) => obs.observe(g));
    }
    marcarAtual(grupos[0].dataset.grupo);
  }

  function iniciar() {
    montarCarrosseis();
    ligarGuia();
    const campo = $('#dc-campo');
    let t = 0;
    campo.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => buscar(campo.value), 120); });
    campo.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { campo.value = ''; buscar(''); } });
    const todas = $('#dc-abrir-todas');
    todas.addEventListener('click', () => {
      const abrir = todas.getAttribute('aria-pressed') !== 'true';
      perguntas().forEach((q) => { if (!q.classList.contains('dc-sem-resultado')) q.open = abrir; });
      todas.setAttribute('aria-pressed', String(abrir));
      todas.textContent = abrir ? 'Fechar todas as respostas' : 'Abrir todas as respostas';
    });
    window.addEventListener('hashchange', () => abrirDoEndereco(true));
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest('a[href^="#"]');
      if (!a) return;
      // Mesmo endereço de novo não dispara "hashchange": abre assim mesmo.
      if (a.getAttribute('href') === location.hash) { ev.preventDefault(); abrirDoEndereco(true); }
    });
    if (location.hash) abrirDoEndereco(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
