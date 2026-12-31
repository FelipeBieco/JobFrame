(function () {
  'use strict';

  const JF = window.JF;
  const TOTAL_ETAPAS = 9;
  const ETAPA_MODELO = 7;
  const A4_PX = 1122.52; // 297 mm a 96 dpi
  const CORES = [
    ['#1A2947', 'Marinho JobFrame'], ['#0F4D3F', 'Verde-garrafa'], ['#6B1E2E', 'Vinho'], ['#3A3F47', 'Grafite'], ['#7A5A28', 'Bronze'],
    ['#2563EB', 'Azul'], ['#0369A1', 'Azul-petróleo'], ['#0F766E', 'Verde'], ['#B45309', 'Âmbar'], ['#6D28D9', 'Roxo'], ['#111827', 'Preto'],
  ];
  const COMBOS = [
    { nome: 'Marinho clássico', cor: '#1A2947', fonte: 'padrao' },
    { nome: 'Verde-garrafa', cor: '#0F4D3F', fonte: 'lora' },
    { nome: 'Vinho discreto', cor: '#6B1E2E', fonte: 'inter' },
    { nome: 'Grafite', cor: '#3A3F47', fonte: 'libre-baskerville' },
  ];
  const RECOMENDA = {
    vagas: ['compacto', 'Uma coluna: os sites de vagas leem cada parte sem erro.'],
    email: ['carteira', 'Bonito na tela e no papel, para quem vai abrir e ler com calma.'],
    imprimir: ['direto', 'Letra grande e quase só preto: sai bem em qualquer impressora.'],
    whatsapp: ['lateral', 'Visual marcante, bom de ver numa imagem no celular.'],
  };
  const LISTAS = ['experience', 'education', 'courses', 'languages', 'results', 'projects', 'certifications', 'grants'];
  const ETAPAS = ['Pessoal', 'Objetivo', 'Experiência', 'Formação', 'Habilidades', 'Idiomas', 'Foto', 'Modelo e cor', 'Baixar'];
  const DICAS = ['dicas.html', 'dicas.html#objetivo', 'dicas.html#experiencia', 'dicas.html#primeiro-emprego', 'dicas.html#habilidades', 'dicas.html', 'dicas.html#nao-colocar', 'dicas.html', 'dicas.html#nao-colocar'];
  const ETAPA_BAIXAR = 8;

  const estado = { etapa: 0, modelo: 'carteira', cor: '#1A2947', fonte: 'padrao', foto: '', ultimoSalvo: null, aviso: null, paginas: 1, destino: 'vagas', destinoEscolhido: false, conf: null, vista: 'papel' };
  let form;
  let contadorIds = 0;
  const $ = (sel, raiz) => (raiz || document).querySelector(sel);
  const $$ = (sel, raiz) => [...(raiz || document).querySelectorAll(sel)];

  // Safari no computador e Firefox antigo não têm o campo "month": lá a data vira texto com máscara.
  const temCampoMes = (() => { const i = document.createElement('input'); i.setAttribute('type', 'month'); return i.type === 'month'; })();

  function lerMes(input) {
    const v = input.value.trim();
    if (/^\d{4}-\d{2}$/.test(v)) return v;
    const m = /^(\d{1,2})\s*[/.-]\s*(\d{4})$/.exec(v);
    if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, '0')}`;
    return '';
  }
  function escreverMes(input, valor) {
    if (temCampoMes) { input.value = valor || ''; return; }
    const m = /^(\d{4})-(\d{2})$/.exec(valor || '');
    input.value = m ? `${m[2]}/${m[1]}` : '';
  }

  function ligarRotulos(raiz, prefixo) {
    $$('.jf-campo', raiz).forEach((grupo) => {
      const campo = grupo.querySelector('input, select, textarea');
      const rotulo = grupo.querySelector('label');
      if (!campo || !rotulo) return;
      campo.id = `${prefixo}-${campo.dataset.campo}`;
      rotulo.htmlFor = campo.id;
      const dica = grupo.querySelector('.jf-dica');
      if (dica) { dica.id = `${campo.id}-dica`; campo.setAttribute('aria-describedby', dica.id); }
    });
  }

  function adicionarItem(tipo, valores, opcoes) {
    const molde = document.getElementById(`molde-${tipo}`);
    const lista = $(`[data-lista="${tipo}"]`);
    const item = molde.content.firstElementChild.cloneNode(true);
    item.dataset.tipo = tipo;
    ligarRotulos(item, `${tipo}-${++contadorIds}`);
    $$('input[type="month"]', item).forEach((i) => {
      if (!temCampoMes) { i.type = 'text'; i.placeholder = 'mm/aaaa'; i.inputMode = 'numeric'; }
    });
    if (valores) {
      $$('[data-campo]', item).forEach((c) => {
        const v = valores[c.dataset.campo];
        if (c.type === 'checkbox') c.checked = !!v;
        else if (/Date$|Year$/.test(c.dataset.campo)) escreverMes(c, v);
        else c.value = v == null ? '' : v;
      });
    }
    lista.appendChild(item);
    sincronizarAtual(item);
    if (JF.icones) JF.icones.trocar(item);
    renumerar(tipo);
    if (opcoes && opcoes.focar) {
      const primeiro = item.querySelector('input, select, textarea');
      if (primeiro) primeiro.focus();
    }
    return item;
  }

  function renumerar(tipo) {
    const itens = $$(`[data-lista="${tipo}"] > .jf-item`);
    itens.forEach((item, i) => {
      const n = item.querySelector('[data-numero]');
      if (n) n.textContent = String(i + 1);
      const sub = item.querySelector('[data-item="subir"]');
      const desce = item.querySelector('[data-item="descer"]');
      if (sub) sub.disabled = i === 0;
      if (desce) desce.disabled = i === itens.length - 1;
      const legenda = item.querySelector('legend').textContent.trim();
      $$('[data-item]', item).forEach((b) => b.setAttribute('aria-label', `${b.textContent.trim()}: ${legenda}`));
    });
  }

  /** "Trabalho aqui atualmente" desliga a data de fim daquele item, e só dele. */
  function sincronizarAtual(item) {
    const marca = item.querySelector('[data-campo="current"]');
    if (!marca) return;
    const fim = item.querySelector('[data-campo="endDate"], [data-campo="endYear"]');
    fim.disabled = marca.checked;
    fim.closest('.jf-campo').classList.toggle('jf-campo--desligado', marca.checked);
    // "Semestre e previsão" só faz sentido para quem ainda está cursando.
    const so = item.querySelector('.jf-so-cursando');
    if (so) so.hidden = !marca.checked;
  }

  function lerItem(item) {
    const saida = {};
    $$('[data-campo]', item).forEach((c) => {
      const chave = c.dataset.campo;
      if (c.type === 'checkbox') saida[chave] = c.checked;
      else if (/Date$|Year$/.test(chave)) saida[chave] = lerMes(c);
      else saida[chave] = c.value;
    });
    return saida;
  }

  function camposSoltos() {
    return $$('[data-campo]', form).filter((c) => !c.closest('.jf-item'));
  }

  function ler() {
    const bruto = { versao: JF.dados.VERSAO, modelo: estado.modelo, cor: estado.cor, fonte: estado.fonte, personal: { photo: estado.foto } };
    camposSoltos().forEach((c) => {
      const [a, b] = c.dataset.campo.split('.');
      if (b) (bruto[a] = bruto[a] || {})[b] = c.value; else bruto[a] = c.value;
    });
    LISTAS.forEach((tipo) => { bruto[tipo] = $$(`[data-lista="${tipo}"] > .jf-item`).map(lerItem); });
    return JF.dados.normalizar(bruto);
  }

  function preencher(entrada) {
    // Aceita dados de qualquer versão (cópias antigas não têm as seções novas).
    const d = JF.dados.normalizar(entrada);
    estado.modelo = JF.modelos.obter(d.modelo).id;
    estado.cor = d.cor;
    estado.fonte = d.fonte || 'padrao';
    estado.foto = d.personal.photo || '';
    camposSoltos().forEach((c) => {
      const [a, b] = c.dataset.campo.split('.');
      c.value = (b ? d[a][b] : d[a]) || '';
    });
    LISTAS.forEach((tipo) => {
      $(`[data-lista="${tipo}"]`).innerHTML = '';
      d[tipo].forEach((v) => adicionarItem(tipo, v));
    });
    // Um item vazio já aberto ajuda quem está começando; itens vazios não aparecem no currículo.
    ['experience', 'education', 'languages'].forEach((tipo) => { if (!d[tipo].length) adicionarItem(tipo); });
    // As seções "Mais" abrem sozinhas quando já têm algo, ou quando o modelo escolhido usa o que está nelas.
    abrirMais(d);
    mostrarFoto();
    marcarModeloECor();
  }
  const MAIS_DO_MODELO = { executivo: ['experiencia'], tecnico: ['pessoal', 'experiencia', 'formacao'], saude: ['pessoal', 'formacao'], academico: ['pessoal', 'formacao'], criativo: ['pessoal', 'experiencia'], transporte: ['pessoal'], juridico: ['pessoal'], publico: ['pessoal'] };
  function abrirMais(d) {
    const tem = { pessoal: !!(d.personal.site || d.personal.site2 || d.personal.registro || d.personal.license || d.personal.availability), experiencia: !!(d.results.length || d.projects.length), formacao: !!(d.certifications.length || d.publications || d.grants.length) };
    const doModelo = MAIS_DO_MODELO[JF.modelos.obter(d.modelo).id] || [];
    $$('[data-mais]').forEach((m) => { if (tem[m.dataset.mais] || doModelo.includes(m.dataset.mais)) m.open = true; });
  }

  let tempoMudanca = 0;
  function aoMudar() {
    clearTimeout(tempoMudanca);
    tempoMudanca = setTimeout(salvarEAtualizar, 250);
  }

  function salvarEAtualizar() {
    const d = ler();
    const r = JF.dados.salvar(d);
    const status = $('#jf-status-salvo');
    if (r.ok) {
      const h = new Date();
      const hora = `${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`;
      status.textContent = `Salvo neste aparelho · ${hora}`;
      $('#jf-recibo-salvo').textContent = `neste aparelho, ${hora}`;
      status.classList.remove('jf-status-salvo--alerta');
      estado.aviso = null;
    } else {
      const msg = r.motivo === 'cheio'
        ? 'Não coube no armazenamento deste navegador. Guarde uma cópia para não perder nada.'
        : 'Este navegador não deixa guardar dados (navegação privada?). Guarde uma cópia antes de sair.';
      status.textContent = msg;
      status.classList.add('jf-status-salvo--alerta');
      if (estado.aviso !== r.motivo) { JF.avisar(msg, 'erro'); estado.aviso = r.motivo; }
    }
    atualizarPrevia(d);
    if (estado.etapa === ETAPA_MODELO) { atualizarMiniaturas(d); marcarRecomendado(d); }
    if (estado.etapa === ETAPA_BAIXAR) desenharConferencia(d);
    atualizarEstados(d);
    mostrarTitulo();
  }

  function atualizarEstados(d) {
    const n = (k) => `${k} ${k === 1 ? 'item' : 'itens'}`;
    const p = d.personal;
    const est = [
      p.fullName ? (p.email || p.phone ? ['completo', true] : ['faltam contatos', false]) : ['vazio', false],
      d.objective ? ['preenchido', true] : ['vazio', false],
      d.experience.length ? [n(d.experience.length), true] : ['vazio', false],
      d.education.length + d.courses.length ? [n(d.education.length + d.courses.length), true] : ['vazio', false],
      null,
      d.languages.length ? [n(d.languages.length), true] : ['opcional', false],
      estado.foto ? ['com foto', true] : ['opcional', false],
      [JF.modelos.obter(estado.modelo).nome, true],
      null,
    ];
    const hab = String(d.skills || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).length;
    est[4] = hab ? [n(hab), true] : ['vazio', false];
    const c = estado.conf || JF.conferencia.conferir(d, { paginas: estado.paginas });
    est[8] = c.conta.arrumar || c.conta.sugestao ? [`${c.conta.arrumar + c.conta.sugestao} a ver`, false] : ['pronto', true];
    $$('[data-estado]').forEach((el) => {
      const [t, ok] = est[Number(el.dataset.estado)] || ['', false];
      el.textContent = t;
      el.classList.toggle('jf-ok', !!ok);
    });
    const m = JF.modelos.obter(estado.modelo);
    const cor = CORES.find(([x]) => x.toUpperCase() === estado.cor.toUpperCase());
    $('#jf-recibo-modelo').textContent = `${m.nome}${cor ? ` · ${cor[1].toLowerCase()}` : ` · ${estado.cor}`}`;
  }

  function mostrarTitulo() {
    const e = JF.dados.atual();
    $('#jf-titulo-cv').textContent = e ? JF.dados.tituloDe(e) : 'Meu currículo';
  }

  function irPara(n, opcoes) {
    n = Math.max(0, Math.min(TOTAL_ETAPAS - 1, n));
    estado.etapa = n;
    $$('.form-section', form).forEach((sec) => { sec.hidden = Number(sec.dataset.step) !== n; });
    $$('.jf-etapa').forEach((b) => {
      const i = Number(b.dataset.ir);
      b.classList.toggle('jf-etapa--atual', i === n);
      b.classList.toggle('jf-etapa--feita', i < n);
      if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('#jf-etapa-num').textContent = String(n + 1);
    $('#jf-etapa-nome').textContent = ETAPAS[n];
    $('#jf-barra-cheia').style.width = `${((n + 1) / TOTAL_ETAPAS) * 100}%`;
    const barra = $('#jf-progresso-barra');
    barra.setAttribute('aria-valuenow', String(n + 1));
    barra.setAttribute('aria-valuetext', `Etapa ${n + 1} de ${TOTAL_ETAPAS}, ${ETAPAS[n]}`);
    $('#jf-link-dica').href = DICAS[n];
    $('#jf-link-dica-trilho').href = DICAS[n];
    const papel = n >= ETAPA_MODELO;
    document.body.classList.toggle('jf-modo-papel', papel);
    document.body.classList.toggle('jf-na-entrega', n === ETAPA_BAIXAR);
    $$('[data-trilho]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.trilho === (n === ETAPA_BAIXAR ? 'baixar' : n === ETAPA_MODELO ? 'modelo' : 'escrever'))));
    $$('[data-rotulo="ver"]').forEach((el) => { el.textContent = papel ? 'Tela cheia' : 'Prévia'; });
    if (!papel) $('#jf-pinos').innerHTML = '';
    $('#jf-carimbo').hidden = true;
    requestAnimationFrame(medirPrevia);
    $$('[data-acao="anterior"]').forEach((b) => { b.disabled = n === 0; });
    $$('[data-acao="proximo"]').forEach((b) => { b.hidden = n === TOTAL_ETAPAS - 1; });
    $$('[data-rotulo="anterior"]').forEach((el) => { el.textContent = n > 0 ? ETAPAS[n - 1] : 'Voltar'; });
    $$('[data-rotulo="proximo"]').forEach((el) => { el.textContent = n < TOTAL_ETAPAS - 1 ? `Próximo: ${ETAPAS[n + 1]}` : ''; });
    $$('[data-rotulo="proximo-curto"]').forEach((el) => { el.textContent = n < TOTAL_ETAPAS - 1 ? ETAPAS[n + 1] : ''; });
    JF.dados.definirEtapa(n);
    if (n === ETAPA_MODELO) { const d = ler(); atualizarMiniaturas(d); marcarRecomendado(d); }
    if (n === ETAPA_BAIXAR) { desenharConferencia(ler()); desenharRecomendacao(); }
    if ($('#jf-secoes').classList.contains('jf-aberto')) alternarEtapas(false);
    if (!opcoes || opcoes.focar !== false) {
      const titulo = document.getElementById(`titulo-etapa-${n}`);
      const topo = $('.jf-painel').getBoundingClientRect().top + window.scrollY - $('.jf-topo').offsetHeight - 8;
      if (window.scrollY > topo) window.scrollTo({ top: topo, behavior: preferirSemAnimacao() ? 'auto' : 'smooth' });
      titulo.focus({ preventScroll: true });
    }
  }

  function alternarEtapas(abrir) {
    const lista = $('#jf-secoes');
    const botao = $('[data-acao="mostrar-etapas"]');
    const aberto = abrir === undefined ? !lista.classList.contains('jf-aberto') : abrir;
    lista.classList.toggle('jf-aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
  }

  const preferirSemAnimacao = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-a11y-sem-animacao');

  let quadro, docPrevia, prontaPrevia = false, pendente = null;

  function iniciarPrevia() {
    quadro = $('#jf-previa-quadro');
    quadro.addEventListener('load', () => {
      docPrevia = quadro.contentDocument;
      prontaPrevia = true;
      if (docPrevia.fonts) docPrevia.fonts.ready.then(medirPrevia);
      atualizarPrevia(pendente || ler());
    });
    quadro.srcdoc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>html,body{margin:0;padding:0;background:#fff;overflow:hidden}#raiz{position:relative;width:794px}
.jf-quebra{position:absolute;left:0;right:0;height:0;border-top:2px dashed rgba(37,99,235,.55);pointer-events:none;z-index:5}
.jf-quebra span{position:absolute;right:6px;top:4px;font:600 11px/1.2 Inter,Arial,sans-serif;color:#1d4ed8;background:#eff6ff;border:1px solid #bfdbfe;border-radius:4px;padding:2px 6px}</style>
<style id="cv-css"></style></head><body><div id="raiz"></div></body></html>`;
    const papel = $('#jf-previa-papel');
    if ('ResizeObserver' in window) new ResizeObserver(() => medirPrevia()).observe(papel);
    else window.addEventListener('resize', medirPrevia);
  }

  function atualizarPrevia(d) {
    if (!prontaPrevia) { pendente = d; return; }
    const { css, html } = JF.modelos.montar(d, { previa: true });
    // As letras do modelo (ou só a escolhida pela pessoa) são baixadas agora, dentro da prévia.
    const url = JF.modelos.urlFontes(d);
    let link = docPrevia.getElementById('cv-fonte');
    if (url && (!link || link.href !== url)) {
      if (link) link.remove();
      link = docPrevia.createElement('link');
      link.id = 'cv-fonte'; link.rel = 'stylesheet'; link.href = url;
      link.onload = () => { if (docPrevia.fonts) docPrevia.fonts.ready.then(medirPrevia); };
      docPrevia.head.appendChild(link);
    } else if (!url && link) link.remove();
    docPrevia.getElementById('cv-css').textContent = css;
    docPrevia.getElementById('raiz').innerHTML = html;
    $$('img', docPrevia).forEach((img) => { if (!img.complete) img.addEventListener('load', medirPrevia, { once: true }); });
    medirPrevia();
  }

  function medirPrevia() {
    if (!prontaPrevia) return;
    const raiz = docPrevia.getElementById('raiz');
    const cv = raiz.querySelector('.cv');
    // Prévia escondida (celular com a prévia fechada): não há o que medir agora; mede ao abrir.
    if (!cv || !$('#jf-previa-papel').clientWidth) return;
    $$('.jf-quebra', raiz).forEach((q) => q.remove());
    const altura = Math.max(cv.offsetHeight, A4_PX);
    const paginas = Math.max(1, Math.ceil((cv.scrollHeight - 4) / A4_PX));
    estado.paginas = paginas;
    for (let i = 1; i < paginas; i++) {
      const q = docPrevia.createElement('div');
      q.className = 'jf-quebra';
      q.style.top = `${i * A4_PX}px`;
      q.innerHTML = `<span>página ${i + 1}</span>`;
      raiz.appendChild(q);
    }
    // A redução acontece dentro do quadro: o Chrome do celular só pinta a parte de um quadro
    // que cabe na tela antes de uma redução feita por fora, e a prévia saía cortada.
    const papel = $('#jf-previa-papel');
    const escala = Math.min(1, papel.clientWidth / 794) || 0.5;
    raiz.style.transformOrigin = '0 0';
    raiz.style.transform = `scale(${escala})`;
    quadro.style.width = `${papel.clientWidth}px`;
    quadro.style.height = `${Math.ceil(altura * escala)}px`;
    papel.style.height = `${Math.ceil(altura * escala)}px`;
    $('#jf-previa-paginas').textContent = paginas === 1 ? 'Cabe em 1 página.' : `Cerca de ${paginas} páginas. As linhas tracejadas mostram onde cada página começa.`;
    $('#jf-recibo-paginas').textContent = String(paginas);
    estado.escala = escala;
    if (estado.etapa === ETAPA_BAIXAR) desenharPinos();
    if (estado.vista === 'texto') mostrarTexto();
  }

  /** Papel ou texto puro (a ordem em que os sistemas das empresas leem o currículo). */
  function mostrarTexto() {
    const pre = $('#jf-previa-texto');
    if (!prontaPrevia) return;
    const raiz = docPrevia.getElementById('raiz');
    const copia = raiz.cloneNode(true);
    $$('.jf-quebra', copia).forEach((q) => q.remove());
    // innerText precisa estar no documento para respeitar blocos e quebras de linha
    copia.style.cssText = 'position:absolute;left:-9999px;top:0;transform:none';
    docPrevia.body.appendChild(copia);
    pre.textContent = copia.innerText.replace(/\n{3,}/g, '\n\n').trim();
    copia.remove();
  }
  function trocarVista(vista) {
    estado.vista = vista;
    $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === vista)));
    $('#jf-previa-papel').hidden = vista === 'texto';
    $('#jf-previa-texto').hidden = vista !== 'texto';
    if (vista === 'texto') { $('#jf-carimbo').hidden = true; $('#jf-pinos').innerHTML = ''; } else if (estado.etapa === ETAPA_BAIXAR) desenharConferencia(ler());
    if (vista === 'texto') mostrarTexto(); else medirPrevia();
  }

  const ALVOS = { 0: '.cv-contatos, .cv-nome', 1: '.cv-secao--objetivo', 2: '.cv-secao--experiencia', 3: '.cv-secao--formacao, .cv-secao--cursos', 4: '.cv-secao--habilidades', 5: '.cv-secao--idiomas', 6: '.cv-foto' };
  function desenharPinos() {
    const caixa = $('#jf-pinos');
    caixa.innerHTML = '';
    if (!prontaPrevia || !estado.conf || estado.vista === 'texto') return;
    const papel = $('#jf-previa-papel');
    const largura = papel.clientWidth;
    const esc = estado.escala || largura / 794;
    const usados = [];
    estado.conf.pendencias.forEach((p, i) => {
      const sel = ALVOS[p.etapa];
      const el = sel && docPrevia.querySelector(sel);
      if (!el) return;
      let y = (el.getBoundingClientRect().top + 8) * esc;
      while (usados.some((u) => Math.abs(u - y) < 30)) y += 30;
      usados.push(y);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `jf-pino jf-pino--${p.nivel}`;
      b.style.top = `${Math.max(14, y)}px`;
      b.style[i % 2 ? 'left' : 'right'] = '-14px';
      b.textContent = String(i + 1);
      b.dataset.ir = String(p.etapa);
      b.tabIndex = -1;
      b.title = p.texto;
      caixa.appendChild(b);
    });
  }

  const telaLarga = window.matchMedia('(min-width: 1100px)');
  let focoAntesPrevia = null;

  function abrirPrevia() {
    const aside = $('#jf-previa');
    focoAntesPrevia = document.activeElement;
    aside.classList.add('jf-previa--aberta');
    aside.setAttribute('role', 'dialog');
    aside.setAttribute('aria-modal', 'true');
    document.body.classList.add('jf-sem-rolagem');
    $('[data-acao="abrir-previa"]').setAttribute('aria-expanded', 'true');
    medirPrevia();
    $('.jf-previa-fechar').focus();
  }
  function fecharPrevia() {
    const aside = $('#jf-previa');
    if (!aside.classList.contains('jf-previa--aberta')) return;
    aside.classList.remove('jf-previa--aberta');
    aside.removeAttribute('role');
    aside.removeAttribute('aria-modal');
    document.body.classList.remove('jf-sem-rolagem');
    $('[data-acao="abrir-previa"]').setAttribute('aria-expanded', 'false');
    medirPrevia();
    if (focoAntesPrevia && focoAntesPrevia.focus) focoAntesPrevia.focus();
  }

  function montarModelos() {
    const caixa = $('#jf-modelos');
    JF.modelos.lista().forEach((m, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'jf-modelo';
      b.setAttribute('role', 'radio');
      b.dataset.modelo = m.id;
      b.innerHTML = '<span class="jf-modelo-mini" aria-hidden="true"><iframe tabindex="-1" title=""></iframe></span><span class="jf-modelo-texto"><span class="jf-modelo-nome"></span><span class="jf-modelo-para"></span></span><span class="jf-modelo-tags"><span class="jf-tag jf-tag--uso">Em uso</span><span class="jf-tag jf-tag--reco" hidden>Recomendado</span></span>';
      b.querySelector('.jf-modelo-nome').textContent = m.nome;
      b.querySelector('.jf-modelo-para').textContent = `${m.paraQuem || ''}${m.paraQuem ? ' · ' : ''}Nº ${JF.romano(i + 1)}`;
      b.title = m.descricao || '';
      caixa.appendChild(b);
    });
    const combos = $('#jf-combos');
    COMBOS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'jf-combo';
      b.dataset.combo = `${c.cor}|${c.fonte}`;
      b.style.setProperty('--c', c.cor);
      b.innerHTML = '<i aria-hidden="true"></i><span><b></b><small></small></span>';
      b.querySelector('b').textContent = c.nome;
      b.querySelector('small').textContent = JF.modelos.fonte(c.fonte).nome;
      combos.appendChild(b);
    });
    caixa.addEventListener('click', (e) => { const b = e.target.closest('.jf-modelo'); if (b) escolherModelo(b.dataset.modelo); });
    caixa.addEventListener('keydown', (e) => {
      const botoes = $$('.jf-modelo:not([hidden])', caixa);
      const i = botoes.indexOf(document.activeElement);
      if (i < 0) return;
      const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!passo) return;
      e.preventDefault();
      const prox = botoes[(i + passo + botoes.length) % botoes.length];
      escolherModelo(prox.dataset.modelo);
      prox.focus();
    });
    montarFiltrosDeModelo();
  }

  const filtroModelo = { filtro: 'todos', busca: '' };
  function montarFiltrosDeModelo() {
    const caixa = $('#jf-filtros-modelo');
    if (!caixa) return;
    const filtros = [['todos', 'Todos'], ...JF.modelos.filtros()];
    caixa.innerHTML = filtros.map(([id, nome]) => `<button type="button" class="jf-chip" data-filtro-modelo="${id}" aria-pressed="${id === 'todos'}">${nome}</button>`).join('');
    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filtro-modelo]');
      if (!b) return;
      filtroModelo.filtro = b.dataset.filtroModelo;
      aplicarFiltroDeModelos();
    });
    const busca = $('#jf-busca-modelo');
    let t = 0;
    busca.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { filtroModelo.busca = busca.value; aplicarFiltroDeModelos(); }, 100); });
    aplicarFiltroDeModelos();
  }
  function aplicarFiltroDeModelos() {
    const termos = JF.modelos._util.semAcento(filtroModelo.busca).split(/\s+/).filter(Boolean);
    let n = 0;
    $$('.jf-modelo').forEach((b) => {
      const m = JF.modelos.obter(b.dataset.modelo);
      const noFiltro = filtroModelo.filtro === 'todos' || (m.filtros || []).includes(filtroModelo.filtro);
      const naBusca = termos.every((t) => JF.modelos.textoDeBusca(m).includes(t));
      // O modelo em uso nunca some: quem escolheu precisa continuar vendo o que escolheu.
      const mostrar = (noFiltro && naBusca) || m.id === estado.modelo;
      b.hidden = !mostrar;
      if (mostrar) n += 1;
    });
    $$('[data-filtro-modelo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtroModelo === filtroModelo.filtro)));
    const total = JF.modelos.lista().length;
    $('#jf-filtro-contagem').textContent = n === total ? `${total} modelos` : `${n} de ${total} modelos`;
  }

  function anosDeCarreira(d) {
    const inicios = d.experience.map((e) => e.startDate).filter(Boolean).sort();
    return inicios.length ? new Date().getFullYear() - Number(inicios[0].slice(0, 4)) : 0;
  }
  function recomendado(d) {
    // O que a pessoa preencheu diz mais do que o destino: o perfil vem primeiro.
    const p = d.personal;
    const links = `${p.site} ${p.site2}`.toLowerCase();
    const normal = JF.modelos._util.semAcento;
    const cargos = normal(d.experience.map((e) => e.title).join(' '));
    const tudo = `${cargos} ${normal(d.skills)} ${normal(d.certifications.map((c) => c.name).join(' '))} ${normal(d.courses.map((c) => c.name).join(' '))}`;
    const palavras = (t) => new Set(normal(t).split(/\W+/).filter((w) => w.length > 3));
    const empresas = normal(d.experience.map((e) => e.company).join(' '));
    if (/\boab\b/i.test(p.registro) || /advog|juridic|paralegal/.test(`${cargos} ${normal(p.headline)}`)) return ['juridico', 'Inscrição na OAB, áreas de atuação e formação em destaque, num papel sóbrio.'];
    if (p.registro) return ['saude', 'Seu registro profissional aparece em destaque, logo no topo.'];
    if (d.careerBreak.text || d.careerBreak.period) return ['retorno', 'A pausa entra na linha do tempo com naturalidade, e os cursos recentes vêm antes.'];
    if (d.publications || d.grants.length) return ['academico', 'Formação, publicações e bolsas ficam em primeiro plano.'];
    if (d.education.some((e) => e.current) && d.experience.length <= 2 && !d.experience.some((e) => e.current && !/estag|monitor|junior|jovem aprendiz|voluntari|empresa junior/.test(normal(`${e.title} ${e.company}`)))) {
      return ['estagio', 'Seu curso, o semestre e a previsão de formatura ficam logo no topo.'];
    }
    if (/prefeitura|secretaria (municipal|estadual|de estado)|tribunal|ministerio|camara municipal|assembleia legislativa|governo do|instituto federal|autarquia|\binss\b|receita federal/.test(empresas) || /concurs|servidor publico|servidora publica/.test(normal(`${p.headline} ${d.objective}`))) {
      return ['publico', 'Formação, cursos com carga horária e tempo de serviço público bem organizados.'];
    }
    if (p.headline && d.experience[0] && (d.projects.length || d.courses.length >= 2) && ![...palavras(p.headline)].some((w) => palavras(d.experience[0].title).has(w))) {
      return ['transicao', 'O que você leva para a nova área vem antes do histórico.'];
    }
    if (/professor|docente|pedagog|educador|auxiliar de classe|alfabetiz/.test(cargos)) return ['educacao', 'Turmas, disciplinas e formação para lecionar em primeiro plano.'];
    if (/\b[cde]\b/i.test(p.license) || /motorista|entregador|caminhoneir|motoboy|condutor/.test(cargos)) return ['transporte', 'CNH, rotas e cursos obrigatórios logo no topo.'];
    if (/cozinh|chef|confeit|padeir|garcom|garcon|garconete|barista|churrasq|pizzaiol|sushi|copeir|chapeir|salgadeir/.test(cargos)) return ['gastronomia', 'Especialidades, casas onde trabalhou e cursos de higiene em destaque.'];
    if (d.results.length && anosDeCarreira(d) >= 10) return ['executivo', 'Resumo e resultados em números logo no topo.'];
    if (/\bnr[- ]?\d|empilhadeira|logistic|producao|obra|pedreiro|soldador|mecanic|almoxarif/.test(tudo)) return ['operacional', 'Disponibilidade, NRs e máquinas em destaque.'];
    if (/behance|dribbble/.test(links) || (d.projects.length >= 2 && !/github|gitlab/.test(links) && !/:\s*\S/.test(d.skills))) return ['criativo', 'Seus trabalhos aparecem em destaque, com link.'];
    if (/github|gitlab/.test(links) || /^[^:,;\n]{1,32}:\s*\S/m.test(d.skills) || d.certifications.length >= 2) return ['tecnico', 'Habilidades em grupos, projetos e certificações bem à vista.'];
    if (/vend|caixa|atendente|atendimento|loja|balconist|repositor|recepcion/.test(cargos)) return ['comercio', 'Metas batidas e disponibilidade de horário em destaque.'];
    if (d.results.length || anosDeCarreira(d) >= 12) return ['executivo', 'Resumo e resultados em números logo no topo.'];
    if (d.experience.length <= 1 && d.education.length + d.courses.length > 0 && !d.experience.some((e) => e.description && e.description.length > 80)) {
      return ['primeiro', 'Com pouca experiência, estudos e cursos aparecem antes.'];
    }
    return estado.destinoEscolhido ? RECOMENDA[estado.destino] || null : null;
  }
  function marcarRecomendado(d) {
    const r = recomendado(d);
    $$('.jf-modelo').forEach((b) => { $('.jf-tag--reco', b).hidden = !r || b.dataset.modelo !== r[0]; });
    $$('[data-destino-rapido]').forEach((b) => b.setAttribute('aria-pressed', String(estado.destinoEscolhido && b.dataset.destinoRapido === estado.destino)));
    $('#jf-recomendado-motivo').textContent = r ? `Recomendado: ${JF.modelos.obter(r[0]).nome}. ${r[1]}` : 'Escolha um destino e o JobFrame sugere um modelo.';
  }
  function escolherDestino(destino, deOnde) {
    estado.destino = destino;
    estado.destinoEscolhido = true;
    const radio = $(`#jf-destinos input[value="${destino}"]`);
    if (radio && deOnde !== 'radio') radio.checked = true;
    marcarRecomendado(ler());
    desenharRecomendacao();
  }

  function montarCores() {
    $$('[data-cores]').forEach((caixa) => {
      CORES.forEach(([cor, nome]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'jf-cor';
        b.dataset.cor = cor;
        b.style.backgroundColor = cor;
        b.setAttribute('aria-label', nome);
        b.title = nome;
        caixa.appendChild(b);
      });
      caixa.addEventListener('click', (e) => { const b = e.target.closest('[data-cor]'); if (b) escolherCor(b.dataset.cor); });
    });
    $('#jf-cor-livre').addEventListener('input', (e) => escolherCor(e.target.value));
    const hexa = $('#jf-cor-hex');
    hexa.addEventListener('input', () => {
      let v = hexa.value.trim();
      if (v && v[0] !== '#') v = `#${v}`;
      if (/^#[0-9a-f]{6}$/i.test(v)) escolherCor(v, true);
    });
    const sel = $('#jf-fonte');
    JF.modelos.fontes().forEach((f) => {
      const o = document.createElement('option');
      o.value = f.id;
      o.textContent = f.id === 'padrao' ? f.nome : `${f.nome} — ${f.tipo}`;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => escolherFonte(sel.value));
  }

  function marcarModeloECor() {
    $$('.jf-modelo').forEach((b) => {
      const ativo = b.dataset.modelo === estado.modelo;
      b.setAttribute('aria-checked', String(ativo));
      b.tabIndex = ativo ? 0 : -1;
    });
    const cor = estado.cor.toUpperCase();
    $$('[data-combo]').forEach((b) => { const [c, f] = b.dataset.combo.split('|'); b.setAttribute('aria-pressed', String(c.toUpperCase() === cor && f === estado.fonte)); });
    mostrarContraste();
    $$('[data-cor]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cor.toUpperCase() === cor)));
    const livre = !CORES.some(([c]) => c.toUpperCase() === cor);
    $('#jf-cor-livre').value = cor.toLowerCase();
    $('.jf-cor-amostra').classList.toggle('jf-ativa', livre);
    const hexa = $('#jf-cor-hex');
    if (document.activeElement !== hexa) hexa.value = cor;
    $('#jf-fonte').value = estado.fonte;
    mostrarAmostraFonte();
  }

  function luminancia(hex) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const contraste = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  function mostrarContraste() {
    const caixa = $('#jf-contraste');
    if (!caixa) return;
    const cor = estado.cor;
    const bruto = contraste(cor, '#FFFFFF');
    const texto = ((JF.modelos._util.variaveisDeCor(cor).match(/--cv-cor-texto:\s*(#[0-9a-f]{6})/i) || [])[1] || cor).toUpperCase();
    const ajustado = contraste(texto, '#FFFFFF');
    const fmt = (v) => v.toFixed(1).replace('.', ',');
    if (bruto >= 4.5) {
      caixa.innerHTML = `<p class="jf-aviso-contraste jf-aviso-contraste--ok"><span aria-hidden="true">✓</span><span>Contraste bom para leitura (${fmt(bruto)}:1 contra o papel branco).</span></p>`;
    } else {
      caixa.innerHTML = `<p class="jf-aviso-contraste jf-aviso-contraste--ruim"><span aria-hidden="true">!</span><span><b>Contraste fraco para leitura (${fmt(bruto)}:1).</b> Esse tom some no papel branco. Nos títulos e textos, o JobFrame usa uma versão mais escura, como na prévia. Fundos e linhas ficam no tom escolhido.</span></p>
        <p class="jf-aviso-contraste jf-aviso-contraste--ok"><span aria-hidden="true">✓</span><span>Com o ajuste, o texto colorido fica com contraste ${fmt(ajustado)}:1${ajustado >= 4.5 ? ' (bom para leitura)' : ''}.</span></p>`;
    }
  }

  function mostrarAmostraFonte() {
    const f = JF.modelos.fonte(estado.fonte);
    const amostra = $('#jf-fonte-amostra');
    if (!f.familia) { amostra.style.fontFamily = ''; amostra.textContent = 'Cada modelo usa a sua letra.'; return; }
    const url = JF.modelos.urlFonte(f.id);
    if (!document.querySelector(`link[data-fonte="${f.id}"]`)) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = url; l.dataset.fonte = f.id;
      document.head.appendChild(l);
    }
    amostra.style.fontFamily = f.familia;
    const nome = ($('#fullName').value || 'Mariana Alves Costa').trim();
    amostra.textContent = `${nome} · ${f.nome}`;
  }

  function escolherModelo(id) {
    estado.modelo = JF.modelos.obter(id).id;
    marcarModeloECor();
    salvarEAtualizar();
    abrirMais(ler());
  }
  function escolherCor(cor, doCampo) {
    if (!/^#[0-9a-f]{6}$/i.test(cor)) return;
    estado.cor = cor.toUpperCase();
    marcarModeloECor();
    if (!doCampo) $('#jf-cor-hex').value = estado.cor;
    aoMudar();
  }
  function escolherFonte(id) {
    estado.fonte = JF.modelos.fonte(id).id;
    marcarModeloECor();
    salvarEAtualizar();
  }

  let tempoMini = 0;
  function atualizarMiniaturas(d) {
    clearTimeout(tempoMini);
    tempoMini = setTimeout(() => {
      $$('.jf-modelo').forEach((b) => {
        const mini = b.querySelector('.jf-modelo-mini');
        const esc = (mini.clientWidth || 56) / 794;
        const f = b.querySelector('iframe');
        f.srcdoc = JF.modelos.documento(Object.assign({}, d, { modelo: b.dataset.modelo, cor: estado.cor }), {
          previa: true,
          cssExtra: `html,body{overflow:hidden;background:#fff}body{width:794px;transform:scale(${esc});transform-origin:0 0}`,
        });
      });
    }, 150);
  }

  const DESTINOS = {
    vagas: { formato: 'pdf', tag: 'Para vagas', texto: 'Envie em PDF: os sites de vagas leem o texto e preenchem a sua ficha sozinhos. Na janela que abrir, escolha “Salvar como PDF”.' },
    email: { formato: 'pdf', tag: 'Para e-mail', texto: 'Envie em PDF anexado. No assunto: “Currículo – seu nome – vaga”.' },
    whatsapp: { formato: 'png', tag: 'Para WhatsApp', texto: 'PNG aparece na conversa como foto. Para empresas e recrutadores, mande também o PDF.' },
    imprimir: { formato: 'pdf', tag: 'Para imprimir', texto: 'Baixe em PDF e imprima em tamanho real (100%). Deixe marcado “Gráficos de plano de fundo” para manter as cores.' },
    editar: { formato: 'word', tag: 'Para editar', texto: 'Word abre no Word, no Google Docs ou no LibreOffice. Sai num layout simples, de uma coluna.' },
  };

  function desenharRecomendacao() {
    const marcado = $('#jf-destinos input:checked');
    const chave = marcado ? marcado.value : 'vagas';
    const dest = DESTINOS[chave];
    $('#jf-destino-texto').textContent = dest.texto;
    $$('.jf-formato[data-baixar]').forEach((b) => b.classList.toggle('jf-recomendado', b.dataset.baixar === dest.formato));
    $$('[data-tag-formato]').forEach((t) => { t.textContent = t.dataset.tagFormato === dest.formato ? dest.tag : ''; });
    const dica = $('#jf-rec-dica');
    if (chave === 'vagas' && estado.modelo === 'lateral') {
      dica.innerHTML = 'Dica: modelos de uma coluna são lidos com menos erro pelos sistemas das empresas. <button type="button" class="jf-botao jf-botao--link" data-trocar-modelo="compacto">Trocar para o Compacto</button>';
    } else dica.textContent = '';
    $('#jf-passo-destino').classList.add('jf-feito');
  }

  function desenharConferencia(d) {
    const r = JF.conferencia.conferir(d, { paginas: estado.paginas });
    const esc = JF.modelos._util.esc;
    const pend = r.itens.filter((i) => i.nivel !== 'ok');
    const oks = r.itens.filter((i) => i.nivel === 'ok');
    estado.conf = { ...r, pendencias: pend };
    const partes = [];
    if (r.conta.arrumar) partes.push(`${r.conta.arrumar} para arrumar`);
    if (r.conta.sugestao) partes.push(`${r.conta.sugestao} ${r.conta.sugestao === 1 ? 'sugestão' : 'sugestões'}`);
    $('#jf-conferencia-resumo').textContent = pend.length
      ? `${partes.join(' e ')}. Os números também aparecem no papel.`
      : 'Nada para arrumar.';
    const nome = (d.personal.fullName || '').trim().split(/\s+/)[0];
    const titulo = $('#titulo-etapa-8');
    titulo.innerHTML = nome
      ? (pend.length ? `Quase lá,<br><em>${esc(nome)}.</em>` : `Está pronto,<br><em>${esc(nome)}.</em>`)
      : 'Conferir e baixar';
    const NIVEL = { sugestao: 'Sugestão', arrumar: 'Arrumar' };
    let html = pend.map((i, k) => `<li class="jf-conf--${i.nivel}"><span class="jf-conf-marca" aria-hidden="true">${k + 1}</span><span class="jf-conf-texto"><span class="jf-conf-nivel">${NIVEL[i.nivel]}</span>${esc(i.texto)}</span>${i.acao ? `<button type="button" class="jf-botao jf-botao--secundario jf-botao--pequeno" data-ir="${i.etapa}" aria-label="${esc(i.acao)}">Ir</button>` : '<span></span>'}</li>`).join('');
    if (!pend.length) html += '<li class="jf-conf--ok"><span class="jf-conf-marca" aria-hidden="true">✓</span><span class="jf-conf-texto">Tudo em ordem.</span><span></span></li>';
    if (oks.length) html += `<li class="jf-conf--ok-resumo"><details class="jf-conf-ok-resumo"><summary>✓ ${oks.length} pontos em ordem</summary><ul>${oks.map((i) => `<li>${esc(i.texto)}</li>`).join('')}</ul></details></li>`;
    $('#jf-conferencia-lista').innerHTML = html;
    $('#jf-passo-conferir').classList.toggle('jf-feito', !pend.length);
    $('#jf-recibo-conf').textContent = pend.length ? partes.join(' · ') : 'tudo em ordem';
    const carimbo = $('#jf-carimbo');
    carimbo.hidden = !!pend.length || estado.vista === 'texto';
    const hoje = new Date();
    carimbo.querySelector('[data-carimbo-data]').textContent = `${String(hoje.getDate()).padStart(2, '0')} · ${String(hoje.getMonth() + 1).padStart(2, '0')} · ${hoje.getFullYear()}`;
    desenharPinos();
  }

  function mostrarFoto() {
    const img = $('#jf-foto-img');
    const tem = !!estado.foto;
    img.hidden = !tem;
    if (tem) img.src = estado.foto; else img.removeAttribute('src');
    $('#jf-foto-vazia').hidden = tem;
    $('[data-acao="remover-foto"]').hidden = !tem;
  }

  /** Corta no centro (um pouco acima, onde costuma estar o rosto) e reduz para 480 px. */
  function recortar(fonte, largura, altura) {
    const lado = Math.min(largura, altura);
    const x = (largura - lado) / 2;
    const y = altura > largura ? (altura - lado) * 0.3 : (altura - lado) / 2;
    const tela = document.createElement('canvas');
    tela.width = tela.height = Math.min(480, lado);
    const ctx = tela.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, tela.width, tela.height);
    ctx.drawImage(fonte, x, y, lado, lado, 0, 0, tela.width, tela.height);
    return tela.toDataURL('image/jpeg', 0.86);
  }

  function processarArquivoFoto(arquivo) {
    if (!arquivo) return;
    if (!/^image\//.test(arquivo.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(arquivo.name)) {
      JF.avisar('Esse arquivo não parece ser uma imagem. Escolha uma foto JPG ou PNG.', 'erro');
      return;
    }
    if (arquivo.size > 20 * 1024 * 1024) {
      JF.avisar('A foto passa de 20 MB. Escolha uma menor.', 'erro');
      return;
    }
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      estado.foto = recortar(img, img.naturalWidth, img.naturalHeight);
      URL.revokeObjectURL(url);
      mostrarFoto();
      salvarEAtualizar();
      JF.avisar('Foto adicionada.', 'sucesso');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      JF.avisar('Não consegui abrir essa imagem neste navegador. Tente uma foto JPG ou PNG.', 'erro');
    };
    img.src = url;
  }

  let fluxoCamera = null;
  async function tirarFoto() {
    const toque = window.matchMedia('(pointer: coarse)').matches;
    // No celular, a câmera do próprio sistema é mais simples e confiável.
    if (toque || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { $('#jf-foto-camera').click(); return; }
    const dialogo = $('#jf-camera');
    const video = $('#jf-camera-video');
    const msg = $('#jf-camera-msg');
    msg.textContent = 'Ligando a câmera…';
    dialogo.showModal();
    try {
      fluxoCamera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      video.srcObject = fluxoCamera;
      msg.textContent = '';
    } catch (e) {
      msg.textContent = 'Não foi possível usar a câmera. Verifique a permissão do navegador ou escolha uma foto do aparelho.';
    }
  }
  function fecharCamera() {
    if (fluxoCamera) fluxoCamera.getTracks().forEach((t) => t.stop());
    fluxoCamera = null;
    const video = $('#jf-camera-video');
    video.srcObject = null;
    const d = $('#jf-camera');
    if (d.open) d.close();
  }

  function guardarCopia() {
    const nome = JF.dados.exportarArquivo(ler());
    JF.avisar(`Cópia guardada: ${nome}. Para continuar em outro aparelho, use “Abrir cópia” lá.`, 'sucesso', 8000);
  }

  async function abrirCopia(arquivo) {
    try {
      const r = await JF.dados.importarArquivo(arquivo);
      if (r.tipo === 'varios') {
        r.lista.forEach((c) => { JF.dados.novo(c.dados, c.titulo); if (c.carta) JF.dados.salvarCarta(c.carta); });
        JF.avisar(`${r.lista.length} currículos abertos. Veja todos em Meus currículos.`, 'sucesso', 8000);
        preencher(JF.dados.ler());
      } else {
        if (!JF.dados.estaVazio(ler())) {
          const ok = await JF.confirmar({
            titulo: 'Trocar pelo conteúdo da cópia?',
            texto: 'O que está no formulário agora será substituído pelos dados do arquivo. Para manter os dois, abra a cópia em Meus currículos.',
            ok: 'Trocar', cancelar: 'Manter o atual',
          });
          if (!ok) return;
        }
        preencher(r.dados);
        if (r.carta) JF.dados.salvarCarta(r.carta);
        JF.avisar('Cópia aberta. Confira os dados na prévia.', 'sucesso');
      }
      salvarEAtualizar();
      irPara(0);
    } catch (e) {
      JF.avisar(e.message, 'erro', 8000);
    }
  }

  async function apagarTudo() {
    const r = await JF.confirmar({
      titulo: 'Apagar seus dados deste aparelho?',
      texto: 'O formulário fica em branco e nada do que você escreveu continua guardado neste navegador. Isso não pode ser desfeito.',
      ok: 'Apagar', cancelar: 'Cancelar', extra: 'Guardar cópia e apagar', perigo: true,
    });
    if (!r) return;
    if (r === 'extra') guardarCopia();
    clearTimeout(tempoMudanca); // uma gravação pendente não pode trazer os dados de volta
    JF.dados.apagar();
    preencher(JF.dados.vazio());
    clearTimeout(tempoMudanca);
    atualizarPrevia(ler());
    $('#jf-status-salvo').textContent = '';
    irPara(0);
    JF.avisar('Seus dados foram apagados deste aparelho.', 'sucesso');
  }

  async function baixar(tipo, botao) {
    const d = ler();
    if (JF.dados.estaVazio(d)) { JF.avisar('O currículo ainda está vazio. Preencha pelo menos seu nome.', 'erro'); irPara(0); return; }
    if (!d.personal.fullName) {
      const ok = await JF.confirmar({ titulo: 'Seu currículo está sem nome', texto: 'Quer baixar assim mesmo?', ok: 'Baixar assim', cancelar: 'Voltar e preencher' });
      if (!ok) { irPara(0); $('#fullName').focus(); return; }
    }
    if (tipo === 'pdf') {
      const dialogo = $('#jf-dialogo-pdf');
      dialogo.showModal();
      $('[data-pdf="ok"]', dialogo).focus();
      return;
    }
    if (tipo === 'word') {
      try { JF.avisar(`Arquivo Word baixado: ${JF.exportar.word(d)}`, 'sucesso'); } catch (e) { JF.avisar('Não consegui gerar o arquivo Word. Tente de novo.', 'erro'); }
      return;
    }
    const nome = botao.querySelector('.jf-formato-desc') || botao;
    const original = nome.innerHTML;
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
    nome.textContent = 'Gerando imagem…';
    try {
      const arquivo = await JF.exportar.imagem(d, tipo);
      JF.avisar(`Imagem baixada: ${arquivo}`, 'sucesso');
    } catch (e) {
      JF.avisar(e.message || 'Não consegui gerar a imagem. Tente de novo.', 'erro', 8000);
    } finally {
      botao.disabled = false;
      botao.removeAttribute('aria-busy');
      nome.innerHTML = original;
    }
  }

  function ligarEventos() {
    form.addEventListener('input', aoMudar);
    form.addEventListener('change', (e) => {
      if (e.target.matches('[data-campo="current"]')) sincronizarAtual(e.target.closest('.jf-item'));
      aoMudar();
    });
    form.addEventListener('submit', (e) => e.preventDefault());

    const email = $('#email');
    email.addEventListener('blur', () => {
      const ruim = email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      $('#email-erro').hidden = !ruim;
      if (ruim) email.setAttribute('aria-invalid', 'true'); else email.removeAttribute('aria-invalid');
    });

    document.addEventListener('click', (e) => {
      const alvo = e.target.closest('[data-acao], [data-adicionar], [data-item], [data-ir], [data-baixar], [data-trocar-modelo], [data-vista], [data-aba], [data-destino-rapido], [data-combo]');
      if (!alvo) return;
      if (alvo.dataset.ir) { if (alvo.closest('#jf-previa.jf-previa--aberta')) fecharPrevia(); irPara(Number(alvo.dataset.ir)); return; }
      if (alvo.dataset.vista) { trocarVista(alvo.dataset.vista); return; }
      if (alvo.dataset.aba) { mostrarAba(alvo.dataset.aba); return; }
      if (alvo.dataset.destinoRapido) { escolherDestino(alvo.dataset.destinoRapido); return; }
      if (alvo.dataset.combo) { const [c, f] = alvo.dataset.combo.split('|'); estado.cor = c.toUpperCase(); estado.fonte = f; marcarModeloECor(); salvarEAtualizar(); return; }
      if (alvo.dataset.trocarModelo) { escolherModelo(alvo.dataset.trocarModelo); desenharRecomendacao(); JF.avisar(`Modelo trocado para o ${JF.modelos.obter(alvo.dataset.trocarModelo).nome}.`, 'sucesso'); return; }
      if (alvo.dataset.adicionar) { adicionarItem(alvo.dataset.adicionar, null, { focar: true }); aoMudar(); return; }
      if (alvo.dataset.baixar) { baixar(alvo.dataset.baixar, alvo); return; }
      if (alvo.dataset.item) {
        const item = alvo.closest('.jf-item');
        const tipo = item.dataset.tipo;
        if (alvo.dataset.item === 'remover') {
          const lista = item.parentElement;
          const proximo = item.nextElementSibling || item.previousElementSibling;
          item.remove();
          renumerar(tipo);
          const foco = proximo ? proximo.querySelector('input, select, textarea') : lista.closest('.form-section').querySelector(`[data-adicionar="${tipo}"]`);
          if (foco) foco.focus();
          JF.avisar('Item removido.', 'info', 2500);
        } else if (alvo.dataset.item === 'subir' && item.previousElementSibling) {
          item.parentElement.insertBefore(item, item.previousElementSibling);
          renumerar(tipo);
          alvo.disabled ? item.querySelector('[data-item="descer"]').focus() : alvo.focus();
        } else if (alvo.dataset.item === 'descer' && item.nextElementSibling) {
          item.parentElement.insertBefore(item.nextElementSibling, item);
          renumerar(tipo);
          alvo.disabled ? item.querySelector('[data-item="subir"]').focus() : alvo.focus();
        }
        aoMudar();
        return;
      }
      switch (alvo.dataset.acao) {
        case 'proximo': irPara(estado.etapa + 1); break;
        case 'anterior': irPara(estado.etapa - 1); break;
        case 'abrir-previa': abrirPrevia(); break;
        case 'fechar-previa': fecharPrevia(); break;
        case 'mostrar-etapas': alternarEtapas(); break;
        case 'guardar-copia': guardarCopia(); break;
        case 'abrir-copia': $('#jf-arquivo-copia').click(); break;
        case 'apagar': apagarTudo(); break;
        case 'tirar-foto': tirarFoto(); break;
        case 'remover-foto': estado.foto = ''; $('#jf-foto-arquivo').value = ''; mostrarFoto(); salvarEAtualizar(); JF.avisar('Foto removida.', 'info'); $('[data-acao="tirar-foto"]').focus(); break;
        default: break;
      }
    });

    $('#jf-destinos').addEventListener('change', (e) => escolherDestino(e.target.value, 'radio'));
    $('.jf-abas').addEventListener('keydown', (e) => {
      const abas = $$('[role="tab"]', e.currentTarget);
      const i = abas.indexOf(document.activeElement);
      const alvo = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (i < 0 || alvo === undefined) return;
      e.preventDefault();
      const prox = abas[(alvo + abas.length) % abas.length];
      mostrarAba(prox.dataset.aba);
      prox.focus();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      irPara(estado.etapa + (e.shiftKey ? -1 : 1));
    });
    $('#jf-arquivo-copia').addEventListener('change', (e) => { abrirCopia(e.target.files[0]); e.target.value = ''; });
    $('#jf-foto-arquivo').addEventListener('change', (e) => processarArquivoFoto(e.target.files[0]));
    $('#jf-foto-camera').addEventListener('change', (e) => { processarArquivoFoto(e.target.files[0]); e.target.value = ''; });

    const quadroFoto = $('#jf-foto-quadro');
    quadroFoto.addEventListener('dragover', (e) => { e.preventDefault(); quadroFoto.classList.add('jf-arrastando'); });
    quadroFoto.addEventListener('dragleave', () => quadroFoto.classList.remove('jf-arrastando'));
    quadroFoto.addEventListener('drop', (e) => { e.preventDefault(); quadroFoto.classList.remove('jf-arrastando'); processarArquivoFoto(e.dataTransfer.files[0]); });

    const camera = $('#jf-camera');
    camera.addEventListener('click', (e) => {
      const b = e.target.closest('[data-camera]');
      if (!b) return;
      if (b.dataset.camera === 'capturar' && fluxoCamera) {
        const video = $('#jf-camera-video');
        const tela = document.createElement('canvas');
        tela.width = video.videoWidth;
        tela.height = video.videoHeight;
        const ctx = tela.getContext('2d');
        ctx.translate(tela.width, 0);
        ctx.scale(-1, 1); // a imagem da câmera aparece espelhada; a foto não deve sair espelhada ao contrário
        ctx.drawImage(video, 0, 0);
        estado.foto = recortar(tela, tela.width, tela.height);
        mostrarFoto();
        salvarEAtualizar();
        JF.avisar('Foto adicionada.', 'sucesso');
      }
      fecharCamera();
    });
    camera.addEventListener('close', fecharCamera);

    const dialogoPdf = $('#jf-dialogo-pdf');
    dialogoPdf.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pdf]');
      if (!b && e.target !== dialogoPdf) return;
      dialogoPdf.close();
      if (b && b.dataset.pdf === 'ok') JF.exportar.pdf(ler());
    });

    document.addEventListener('keydown', (e) => {
      const aside = $('#jf-previa');
      if (!aside.classList.contains('jf-previa--aberta')) return;
      if (e.key === 'Escape') { e.preventDefault(); fecharPrevia(); return; }
      if (e.key === 'Tab') {
        const focaveis = $$('button, select, input, [tabindex="0"]', aside).filter((el) => !el.disabled && el.offsetParent !== null);
        const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
      }
    });
    telaLarga.addEventListener('change', () => { if (telaLarga.matches) fecharPrevia(); medirPrevia(); });
  }

  function mostrarAba(aba) {
    $$('.jf-abas [role="tab"]').forEach((t) => {
      const sim = t.dataset.aba === aba;
      t.setAttribute('aria-selected', String(sim));
      t.tabIndex = sim ? 0 : -1;
      $(`#${t.getAttribute('aria-controls')}`).hidden = !sim;
    });
  }

  function iniciar() {
    form = $('#resume-form');
    if (!form) return;
    montarModelos();
    montarCores();
    const salvos = JF.dados.ler();
    preencher(salvos || JF.dados.vazio());
    // Regrava no formato atual (converte dados da versão de 2025 já na primeira visita).
    if (salvos) JF.dados.salvar(ler());
    ligarEventos();
    iniciarPrevia();
    mostrarTitulo();
    const e = JF.dados.atual();
    irPara(e && salvos && !JF.dados.estaVazio(salvos) ? e.etapa : 0, { focar: false });
    atualizarEstados(ler());
    desenharRecomendacao();
    $('#jf-passo-destino').classList.remove('jf-feito');
    window.addEventListener('resize', () => { clearTimeout(estado._r); estado._r = setTimeout(medirPrevia, 150); });
  }

  JF.formulario = { ler, preencher, irPara, atualizarPrevia, _estado: estado };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
