(function () {
  'use strict';
  const JF = window.JF;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (t) => JF.modelos._util.esc(t);
  const A4 = 1123;
  const ETAPAS = ['Pessoal', 'Objetivo', 'Experiência', 'Formação', 'Habilidades', 'Idiomas', 'Foto', 'Modelo e cor', 'Baixar'];
  const NOMES_COR = { '#1A2947': 'marinho', '#0F4D3F': 'verde-garrafa', '#6B1E2E': 'vinho', '#3A3F47': 'grafite', '#7A5A28': 'bronze', '#2563EB': 'azul',
    '#0369A1': 'azul-petróleo', '#0F766E': 'verde', '#B45309': 'âmbar', '#6D28D9': 'roxo', '#111827': 'preto', '#1E3A8A': 'azul-marinho', '#BE123C': 'vinho', '#374151': 'cinza' };

  const estado = { lista: [], foco: 0, paginas: {}, vista: 'vitrine' };
  const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-a11y-sem-animacao');

  function quando(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    const hoje = new Date();
    const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (d.toDateString() === hoje.toDateString()) return `hoje, ${hora}`;
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    if (d.toDateString() === ontem.toDateString()) return 'ontem';
    return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: d.getFullYear() === hoje.getFullYear() ? undefined : 'numeric' });
  }
  function haQuanto(iso) {
    const d = new Date(iso);
    if (!iso || isNaN(d)) return '';
    const dias = Math.floor((Date.now() - d.getTime()) / 86400000);
    return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  }
  const numero = (e) => JF.romano(estado.ordem.indexOf(e.id) + 1);
  const porId = (id) => estado.lista.find((x) => x.id === id);
  const corDe = (d) => NOMES_COR[String(d.cor).toUpperCase()] || String(d.cor).toUpperCase();
  const modeloDe = (d) => `${JF.modelos.obter(d.modelo).nome} · ${corDe(d)}`;

  function conferencia(e) {
    const r = JF.conferencia.conferir(e.dados, { paginas: estado.paginas[e.id] || 1 });
    if (r.conta.arrumar) return { classe: 'ar', texto: `${r.conta.arrumar} a arrumar` };
    if (r.conta.sugestao) return { classe: 'su', texto: `${r.conta.sugestao} ${r.conta.sugestao === 1 ? 'sugestão' : 'sugestões'}` };
    return { classe: 'ok', texto: 'Pronto' };
  }
  const etiqueta = (c) => `<span class="mc-tag mc-tag--${c.classe}">${esc(c.texto)}</span>`;

  function mudancas(e, o) {
    if (!o) return '';
    const a = e.dados, b = o.dados;
    const chave = (x) => `${x.title}|${x.company}`.toLowerCase();
    const ea = a.experience.map(chave), eb = b.experience.map(chave);
    const fora = [];
    if (a.objective.trim() !== b.objective.trim()) fora.push('objetivo');
    if (ea.join() !== eb.join()) fora.push(ea.slice().sort().join() === eb.slice().sort().join() ? 'ordem' : 'experiências');
    if (a.modelo !== b.modelo) fora.push('modelo');
    if (String(a.cor).toUpperCase() !== String(b.cor).toUpperCase()) fora.push('cor');
    if (a.skills.trim() !== b.skills.trim()) fora.push('habilidades');
    if (JSON.stringify(a.education) !== JSON.stringify(b.education) || JSON.stringify(a.courses) !== JSON.stringify(b.courses)) fora.push('formação');
    if (JSON.stringify(a.personal) !== JSON.stringify(b.personal)) fora.push('dados pessoais');
    if (!fora.length) return 'igual ao original';
    return fora.length > 3 ? `${fora.slice(0, 3).join(', ')} e mais` : fora.join(', ');
  }

  function papel(e, largura) {
    const caixa = document.createElement('div');
    caixa.className = 'mc-papel';
    caixa.style.width = `${largura}px`;
    caixa.style.height = `${Math.round(A4 * largura / 794)}px`;
    const f = document.createElement('iframe');
    f.tabIndex = -1;
    f.title = '';
    f.setAttribute('aria-hidden', 'true');
    const k = largura / 794;
    f.srcdoc = JF.modelos.documento(e.dados, { previa: true, cssExtra: `html,body{overflow:hidden;background:#fff}body{width:794px;transform:scale(${k});transform-origin:0 0}` });
    f.addEventListener('load', () => medir(e.id, f), { once: true });
    caixa.appendChild(f);
    return caixa;
  }
  function medir(id, quadro) {
    try {
      const cv = quadro.contentDocument.querySelector('.cv');
      if (!cv) return;
      const p = Math.max(1, Math.ceil((cv.scrollHeight - 4) / A4));
      if (estado.paginas[id] !== p) { estado.paginas[id] = p; agendarRedesenho(); }
    } catch (err) { /* nada */ }
  }
  let redesenho = 0;
  function agendarRedesenho() {
    clearTimeout(redesenho);
    redesenho = setTimeout(() => { desenharFicha(false); desenharLista(); }, 120);
  }
  function medirTodos() {
    const falta = estado.lista.filter((e) => !(e.id in estado.paginas));
    if (!falta.length) return;
    const e = falta[0];
    const f = document.createElement('iframe');
    f.className = 'mc-medidor';
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.srcdoc = JF.modelos.documento(e.dados, { previa: true });
    f.addEventListener('load', () => {
      medir(e.id, f);
      if (!(e.id in estado.paginas)) estado.paginas[e.id] = 1;
      f.remove();
      medirTodos();
    }, { once: true });
    document.body.appendChild(f);
  }

  const larguraPapel = () => (window.innerWidth < 700 ? 220 : 300);
  const passo = () => (window.innerWidth < 700 ? 262 : Math.min(290, window.innerWidth / 5));

  function montarLeque() {
    const leque = $('#mc-leque');
    leque.innerHTML = '';
    const w = larguraPapel();
    leque.style.setProperty('--largura', `${w}px`);
    leque.style.setProperty('--altura', `${Math.round(A4 * w / 794)}px`);
    estado.lista.forEach((e, i) => {
      const item = document.createElement('div');
      item.className = 'mc-folha';
      item.dataset.i = String(i);
      item.innerHTML = `<span class="mc-folha-num" aria-hidden="true">${numero(e)}</span><span class="mc-folha-foco" aria-hidden="true">Em foco</span>
        <button type="button" class="mc-folha-botao" tabindex="-1" data-focar="${i}"><span class="jf-visualmente-oculto">Pôr em foco: ${esc(JF.dados.tituloDe(e))}</span></button>`;
      leque.appendChild(item);
    });
    const novo = document.createElement('button');
    novo.type = 'button';
    novo.className = 'mc-folha mc-folha--novo';
    novo.dataset.i = String(estado.lista.length);
    novo.dataset.acao = 'novo';
    novo.tabIndex = -1;
    novo.innerHTML = '<span><b aria-hidden="true">+</b>Novo currículo</span>';
    leque.appendChild(novo);
    // Pontinhos (até 9; acima disso, só "3 de 12")
    const pts = $('#mc-pontos');
    pts.innerHTML = estado.lista.length <= 9 ? estado.lista.map(() => '<i></i>').join('') : '';
    posicionar();
  }

  function posicionar() {
    const w = larguraPapel(), dx = passo();
    $$('.mc-folha').forEach((el) => {
      const i = Number(el.dataset.i);
      const d = i - estado.foco;
      const a = Math.abs(d);
      el.style.setProperty('--x', `${d * dx}px`);
      el.style.setProperty('--r', `${d * 4.5}deg`);
      el.style.setProperty('--s', String(a === 0 ? 1 : a === 1 ? 0.9 : 0.78));
      el.style.zIndex = String(20 - a);
      el.classList.toggle('mc-folha--centro', d === 0);
      el.classList.toggle('mc-folha--longe', a > 2);
      // O quadro só é montado quando a folha chega perto do centro.
      if (a <= 2 && !el.classList.contains('mc-folha--novo') && !el.querySelector('.mc-papel')) {
        el.insertBefore(papel(estado.lista[i], w), el.firstChild);
      }
    });
    $$('#mc-pontos i').forEach((p, i) => p.classList.toggle('mc-on', i === estado.foco));
    const e = estado.lista[estado.foco];
    $('#mc-posicao').textContent = e ? `${estado.foco + 1} de ${estado.lista.length}: ${JF.dados.tituloDe(e)}` : '';
    $('[data-mover="-1"]').disabled = estado.foco <= 0;
    $('[data-mover="1"]').disabled = estado.foco >= estado.lista.length - 1;
  }

  function focar(i, opcoes = {}) {
    const n = Math.max(0, Math.min(estado.lista.length - 1, i));
    const mudou = n !== estado.foco;
    estado.foco = n;
    posicionar();
    desenharFicha(mudou);
    desenharLista();
    if (opcoes.rolar) {
      const alvo = estado.vista === 'lista' ? $('#mc-foco') : $('#mc-vitrine');
      alvo.scrollIntoView({ behavior: reduzir() ? 'auto' : 'smooth', block: 'start' });
    }
    if (opcoes.anunciar) setTimeout(() => $('#mc-foco-titulo').focus({ preventScroll: !opcoes.rolar }), opcoes.rolar ? 350 : 0);
  }

  function ligarDeslize() {
    const leque = $('#mc-leque');
    let x0 = null, id = null;
    leque.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse' && ev.button !== 0) return; x0 = ev.clientX; id = ev.pointerId; });
    leque.addEventListener('pointerup', (ev) => {
      if (x0 === null || ev.pointerId !== id) return;
      const dx = ev.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 45) { focar(estado.foco + (dx < 0 ? 1 : -1)); leque.dataset.arrastou = '1'; setTimeout(() => delete leque.dataset.arrastou, 50); }
    });
    leque.addEventListener('pointercancel', () => { x0 = null; });
    leque.addEventListener('keydown', (ev) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      if (k) { ev.preventDefault(); focar(estado.foco + k); }
      if (ev.key === 'Home') { ev.preventDefault(); focar(0); }
      if (ev.key === 'End') { ev.preventDefault(); focar(estado.lista.length - 1); }
      if (ev.key === 'Enter') { ev.preventDefault(); abrir(estado.lista[estado.foco].id); }
    });
  }

  function desenharFicha(mudouFoco) {
    const e = estado.lista[estado.foco];
    if (!e) return;
    const atual = JF.dados.atual();
    const aberto = atual && atual.id === e.id;
    const o = e.origem ? porId(e.origem) : null;
    $('#mc-foco-num').textContent = `Nº ${numero(e)} · em foco${aberto ? ' · aberto no editor' : ''}`;
    $('#mc-foco-titulo').textContent = JF.dados.tituloDe(e);
    $('#mc-foco-vaga').innerHTML = e.vaga ? esc(e.vaga) : '<span class="mc-sem-vaga">Sem vaga definida.</span> <button type="button" class="jf-botao jf-botao--link" data-v="vaga">Definir a vaga</button>';
    const c = conferencia(e);
    const p = estado.paginas[e.id];
    $('#mc-dados').innerHTML = [
      ['Modelo', esc(modeloDe(e.dados))],
      ['Páginas', p ? String(p) : '…'],
      ['Conferência', etiqueta(c)],
      ['Editado', esc(quando(e.atualizadoEm))],
      ['Feito a partir de', o ? `<button type="button" class="jf-botao jf-botao--link" data-focar-id="${esc(o.id)}">${esc(JF.dados.tituloDe(o))}</button>` : 'é um principal'],
      ['Parou em', esc(ETAPAS[e.etapa] || 'Pessoal')],
    ].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    $$('#mc-foco [data-v]').forEach((b) => {
      const rot = { abrir: 'Abrir no editor', duplicar: 'Duplicar para outra vaga', baixar: 'Conferir e baixar', renomear: 'Renomear', vaga: 'Mudar a vaga', apagar: 'Apagar este' }[b.dataset.v];
      if (rot && b.id !== 'mc-nova-versao') b.setAttribute('aria-label', `${rot}: ${JF.dados.tituloDe(e)}`);
    });
    desenharFamilia(e);
    if (mudouFoco) {
      const f = $('#mc-foco');
      f.classList.remove('mc-troca');
      void f.offsetWidth;
      f.classList.add('mc-troca');
    }
  }

  function desenharFamilia(e) {
    const pai = e.origem ? porId(e.origem) : null;
    const raiz = pai || e;
    const filhos = estado.lista.filter((x) => x.origem === raiz.id).sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''));
    const arv = $('#mc-arvore');
    $('#mc-nova-versao').textContent = `+ Nova versão de “${JF.dados.tituloDe(e)}” para outra vaga`;
    $('#mc-nova-versao').setAttribute('aria-label', `Duplicar ${JF.dados.tituloDe(e)} para outra vaga`);
    if (!filhos.length) {
      arv.innerHTML = '<p class="mc-familia-vazia">Ainda não há versões deste currículo. Duplique para adaptar a outra vaga: a original fica intacta, e aqui você vê o que mudou em cada uma.</p>';
      $('#mc-familia-ajuda').hidden = true;
      return;
    }
    $('#mc-familia-ajuda').hidden = false;
    const no = (x, extra) => {
      const ativo = x.id === e.id;
      return `<li class="mc-no${ativo ? ' mc-no--atual' : ''}"><button type="button" class="mc-no-botao" data-focar-id="${esc(x.id)}" ${ativo ? 'aria-current="true"' : ''}>
        <span class="mc-no-mini" data-mini="${esc(x.id)}" aria-hidden="true"></span>
        <span class="mc-no-texto"><b>${esc(JF.dados.tituloDe(x))}</b><span>${extra}</span></span></button></li>`;
    };
    const vis = filhos.slice(0, 5);
    arv.innerHTML = `<div class="mc-arvore-grade">
      <ul class="mc-raiz">${no(raiz, `principal · ${esc(JF.modelos.obter(raiz.dados.modelo).nome)}`)}</ul>
      <ul class="mc-ramos">${vis.map((x) => no(x, `<span class="mc-mudou">mudou: ${esc(mudancas(x, raiz))}</span>`)).join('')}
      ${filhos.length > vis.length ? `<li class="mc-mais">e mais ${filhos.length - vis.length} na lista abaixo</li>` : ''}</ul>
      <svg class="mc-fios" aria-hidden="true"></svg></div>`;
    $$('[data-mini]', arv).forEach((m) => {
      const x = porId(m.dataset.mini);
      if (x) m.appendChild(papel(x, 44));
    });
    requestAnimationFrame(desenharFios);
  }
  function desenharFios() {
    const grade = $('.mc-arvore-grade');
    if (!grade) return;
    const svg = $('.mc-fios', grade);
    const base = grade.getBoundingClientRect();
    const r = $('.mc-raiz .mc-no', grade).getBoundingClientRect();
    const empilhado = getComputedStyle(grade).display !== 'grid' || getComputedStyle(grade).gridTemplateColumns.split(' ').length < 2;
    svg.setAttribute('width', base.width);
    svg.setAttribute('height', base.height);
    svg.innerHTML = $$('.mc-ramos .mc-no', grade).map((n) => {
      const b = n.getBoundingClientRect();
      const atual = n.classList.contains('mc-no--atual');
      if (empilhado) {
        const x = 14, y1 = r.bottom - base.top, y2 = b.top - base.top + b.height / 2;
        return `<path d="M${x} ${y1} L${x} ${y2} L${b.left - base.left} ${y2}" fill="none" stroke="${atual ? '#BE9261' : '#CFC5B3'}" stroke-width="1.2"/>`;
      }
      const x1 = r.right - base.left, y1 = r.top - base.top + r.height / 2;
      const x2 = b.left - base.left, y2 = b.top - base.top + b.height / 2, m = (x1 + x2) / 2;
      return `<path d="M${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}" fill="none" stroke="${atual ? '#BE9261' : '#CFC5B3'}" stroke-width="1.2"/>`;
    }).join('');
  }

  function desenharLista() {
    const corpo = $('#jf-versoes');
    const focado = estado.lista[estado.foco];
    corpo.innerHTML = estado.lista.map((e, i) => {
      const o = e.origem ? porId(e.origem) : null;
      const t = JF.dados.tituloDe(e);
      return `<tr class="${focado && focado.id === e.id ? 'mc-linha--foco' : ''}" data-id="${esc(e.id)}">
        <td class="mc-num" data-rotulo="Nº">${numero(e)}</td>
        <td class="mc-nome"><button type="button" class="mc-nome-botao" data-focar="${i}" ${focado && focado.id === e.id ? 'aria-current="true"' : ''}>${esc(t)}</button><small>${e.vaga ? esc(e.vaga) : 'sem vaga definida'}</small></td>
        <td class="mc-origem" data-rotulo="Origem">${o ? `↳ de ${esc(JF.dados.tituloDe(o))}` : 'principal'}</td>
        <td data-rotulo="Modelo">${esc(JF.modelos.obter(e.dados.modelo).nome)}</td>
        <td data-rotulo="Págs.">${estado.paginas[e.id] || '…'}</td>
        <td data-rotulo="Conferência">${etiqueta(conferencia(e))}</td>
        <td data-rotulo="Editado">${esc(quando(e.atualizadoEm))}</td>
        <td class="mc-linha-acoes"><button type="button" class="jf-botao jf-botao--secundario jf-botao--pequeno" data-v="abrir" aria-label="Abrir no editor: ${esc(t)}">Abrir</button></td>
      </tr>`;
    }).join('');
  }

  function carregar(manterId) {
    // Em ordem de criação: o número de cada currículo não muda quando ele é editado.
    estado.lista = JF.dados.listar().sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''));
    estado.ordem = estado.lista.map((e) => e.id);
    const n = estado.lista.length;
    $('#jf-contagem').textContent = n ? ` · ${n}` : '';
    const tem = n > 0;
    ['#mc-vitrine', '#mc-vista', '#mc-foco', '#mc-lista'].forEach((s) => { $(s).hidden = !tem; });
    $('#jf-vazio').hidden = tem;
    $('[data-acao="apagar-tudo"]').hidden = !tem;
    desenharCopia();
    if (!tem) return;
    const atual = JF.dados.atual();
    const alvo = manterId || (atual && atual.id);
    const i = estado.lista.findIndex((e) => e.id === alvo);
    estado.foco = i >= 0 ? i : 0;
    aplicarVista();
    montarLeque();
    desenharFicha(false);
    desenharLista();
    medirTodos();
  }
  function desenharCopia() {
    const q = haQuanto(JF.dados.ultimaCopia());
    $('#mc-ultima-copia').textContent = q ? `Última cópia guardada: ${q}.` : 'Você ainda não guardou uma cópia.';
  }
  function aplicarVista() {
    $('#mc-vitrine').hidden = estado.vista === 'lista' || !estado.lista.length;
    $$('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === estado.vista)));
    document.body.classList.toggle('mc-so-lista', estado.vista === 'lista');
  }

  function abrir(id, etapa) {
    JF.dados.abrir(id);
    if (etapa !== undefined) JF.dados.definirEtapa(etapa);
    location.href = 'form.html';
  }

  function campoDialogo(rotulo, valor, dica, id) {
    const caixa = document.createElement('div');
    caixa.className = 'jf-campo';
    caixa.innerHTML = `<label class="jf-rotulo" for="${id}"></label><input type="text" id="${id}" maxlength="${id === 'jf-nova-vaga' ? 120 : 80}"><p class="jf-dica"></p>`;
    $('label', caixa).textContent = rotulo;
    $('input', caixa).value = valor;
    $('.jf-dica', caixa).textContent = dica;
    return caixa;
  }
  /** Põe o cursor no campo assim que a caixa abre (na hora, para não roubar o foco de quem já começou a digitar). */
  function focarCampoDoDialogo(id) {
    const i = document.getElementById(id);
    if (!i) return;
    i.focus();
    i.select();
    i.closest('dialog').querySelectorAll('input[type="text"]').forEach((c) => c.addEventListener('keydown', (k) => {
      if (k.key === 'Enter') { k.preventDefault(); c.closest('dialog').querySelector('[data-r="sim"]').click(); }
    }));
  }

  async function renomear(id) {
    const e = porId(id);
    const caixa = campoDialogo('Nome deste currículo', JF.dados.tituloDe(e), 'Só você vê esse nome. Ex.: “Recepção — Hotel Central”.', 'jf-novo-nome');
    const pronto = JF.confirmar({ titulo: 'Renomear currículo', texto: caixa, ok: 'Salvar nome' });
    focarCampoDoDialogo('jf-novo-nome');
    if (!(await pronto)) return;
    JF.dados.renomear(id, $('input', caixa).value);
    carregar(id);
    JF.avisar('Nome salvo.', 'sucesso');
  }

  async function mudarVaga(id) {
    const e = porId(id);
    const caixa = campoDialogo('Para qual vaga é este currículo?', e.vaga || '', 'Empresa e cargo. Ex.: “Banco Aurora · controller júnior”. Deixe em branco se não for para uma vaga só.', 'jf-nova-vaga');
    const pronto = JF.confirmar({ titulo: 'Mudar a vaga', texto: caixa, ok: 'Salvar' });
    focarCampoDoDialogo('jf-nova-vaga');
    if (!(await pronto)) return;
    JF.dados.definir(id, { vaga: $('input', caixa).value });
    carregar(id);
    JF.avisar('Vaga salva.', 'sucesso');
  }

  async function duplicar(id) {
    const o = porId(id);
    const caixa = document.createElement('div');
    caixa.append(
      campoDialogo('Para qual vaga é a nova versão?', '', 'Ex.: “Rede Vitta · analista de tesouraria”. Pode deixar em branco.', 'jf-nova-vaga'),
      campoDialogo('Nome da nova versão (opcional)', '', `Em branco, fica “${JF.dados.tituloDe(o)} — vaga”. Só você vê esse nome.`, 'jf-novo-nome'),
    );
    caixa.lastChild.style.marginTop = '1rem';
    const pronto = JF.confirmar({ titulo: `Nova versão de “${JF.dados.tituloDe(o)}”`, texto: caixa, ok: 'Criar e abrir no editor', extra: 'Só criar' });
    focarCampoDoDialogo('jf-nova-vaga');
    const r = await pronto;
    if (!r) return;
    const vaga = $('#jf-nova-vaga', caixa).value.trim();
    const nome = $('#jf-novo-nome', caixa).value.trim();
    const novoId = JF.dados.duplicar(id);
    if (!novoId) { JF.avisar('Não consegui guardar a cópia neste aparelho. Libere espaço ou guarde uma cópia em arquivo.', 'erro', 8000); return; }
    JF.dados.renomear(novoId, nome || (vaga ? `${JF.dados.tituloDe(o)} — ${vaga}` : `Cópia de ${JF.dados.tituloDe(o)}`));
    JF.dados.definir(novoId, { vaga });
    if (r === 'extra') {
      carregar(novoId);
      JF.avisar('Nova versão criada. A original não mudou.', 'sucesso');
      $('#mc-foco-titulo').focus();
    } else abrir(novoId, 1);
  }

  async function apagarUm(id) {
    const e = porId(id);
    const filhos = estado.lista.filter((x) => x.origem === id).length;
    const ok = await JF.confirmar({
      titulo: `Apagar “${JF.dados.tituloDe(e)}”?`,
      texto: `Este currículo sai deste aparelho. Os outros continuam${filhos ? `; ${filhos === 1 ? 'a versão feita a partir dele passa' : `as ${filhos} versões feitas a partir dele passam`} a ser ${e.origem ? 'do currículo de origem' : 'principais'}` : ''}. Isso não pode ser desfeito.`,
      ok: 'Apagar', perigo: true,
    });
    if (!ok) return;
    const i = estado.foco;
    JF.dados.apagarVersao(id);
    const resto = JF.dados.listar();
    carregar(resto.length ? (resto[Math.min(i, resto.length - 1)] || resto[0]).id : null);
    JF.avisar('Currículo apagado.', 'sucesso');
    if (resto.length) $('#mc-foco-titulo').focus();
    else { $('#mc-vazio-titulo').setAttribute('tabindex', '-1'); $('#mc-vazio-titulo').focus(); }
  }

  async function aoClicar(ev) {
    const leque = $('#mc-leque');
    if (leque.dataset.arrastou && leque.contains(ev.target)) return;
    const b = ev.target.closest('[data-v], [data-acao], [data-focar], [data-focar-id], [data-mover], [data-vista]');
    if (!b) return;
    if (b.dataset.mover) { focar(estado.foco + Number(b.dataset.mover)); return; }
    if (b.dataset.focar !== undefined) { focar(Number(b.dataset.focar), { rolar: !!b.closest('#mc-lista'), anunciar: !!b.closest('#mc-lista') }); return; }
    if (b.dataset.focarId) { focar(estado.lista.findIndex((x) => x.id === b.dataset.focarId), { anunciar: true }); return; }
    if (b.dataset.vista) { estado.vista = b.dataset.vista; aplicarVista(); if (estado.vista === 'vitrine') posicionar(); requestAnimationFrame(desenharFios); return; }
    const linha = b.closest('tr[data-id]');
    const id = linha ? linha.dataset.id : (estado.lista[estado.foco] || {}).id;
    switch (b.dataset.v || b.dataset.acao) {
      case 'abrir': abrir(id); break;
      case 'baixar': abrir(id, 8); break;
      case 'duplicar': duplicar(id); break;
      case 'renomear': renomear(id); break;
      case 'vaga': mudarVaga(id); break;
      case 'apagar': apagarUm(id); break;
      case 'novo': JF.dados.novo(); location.href = 'form.html'; break;
      case 'guardar-todos':
        if (!JF.dados.listar().length) { JF.avisar('Não há currículos para guardar.', 'erro'); break; }
        JF.avisar(`Cópia guardada: ${JF.dados.exportarTodos()}. Guarde o arquivo num lugar seguro (e-mail, pen drive, nuvem).`, 'sucesso', 9000);
        desenharCopia();
        break;
      case 'abrir-copia': $('#jf-arquivo-copia').click(); break;
      case 'apagar-tudo': {
        const ok = await JF.confirmar({ titulo: 'Apagar todos os currículos?', texto: 'Tudo o que foi escrito no JobFrame neste navegador será apagado. Isso não pode ser desfeito.', ok: 'Apagar tudo', extra: 'Guardar cópia e apagar', perigo: true });
        if (!ok) break;
        if (ok === 'extra' && JF.dados.listar().length) JF.dados.exportarTodos();
        JF.dados.apagar();
        carregar();
        JF.avisar('Todos os currículos foram apagados deste aparelho.', 'sucesso');
        $('#titulo-pagina').setAttribute('tabindex', '-1');
        $('#titulo-pagina').focus();
        break;
      }
      default: break;
    }
  }

  async function abrirCopia(arquivo) {
    try {
      const r = await JF.dados.importarArquivo(arquivo);
      const lista = r.tipo === 'varios' ? r.lista : [r];
      const mapa = {};
      let ultimo = null;
      lista.forEach((c) => {
        const id = JF.dados.novo(c.dados, c.titulo);
        if (!id) return;
        if (c.carta) JF.dados.salvarCarta(c.carta);
        if (c.id) mapa[c.id] = id;
        if (c.vaga) JF.dados.definir(id, { vaga: c.vaga });
        ultimo = id;
      });
      lista.forEach((c) => { if (c.id && c.origem && mapa[c.id] && mapa[c.origem]) JF.dados.definir(mapa[c.id], { origem: mapa[c.origem] }); });
      carregar(ultimo);
      JF.avisar(lista.length === 1 ? 'Cópia aberta e adicionada aos seus currículos.' : `${lista.length} currículos adicionados.`, 'sucesso');
    } catch (e) { JF.avisar(e.message, 'erro', 8000); }
  }

  function iniciar() {
    estado.vista = JF.dados.listar().length > 8 ? 'lista' : 'vitrine';
    carregar();
    ligarDeslize();
    document.addEventListener('click', aoClicar);
    const entrada = $('#jf-arquivo-copia');
    entrada.addEventListener('change', () => { if (entrada.files[0]) abrirCopia(entrada.files[0]); entrada.value = ''; });
    let largura = window.innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(estado._r);
      estado._r = setTimeout(() => {
        const mudouFaixa = (largura < 700) !== (window.innerWidth < 700);
        largura = window.innerWidth;
        if (mudouFaixa && estado.lista.length) montarLeque(); else posicionar();
        desenharFios();
      }, 150);
    });
    // Voltar do editor (página guardada em cache) mostra os dados novos.
    window.addEventListener('pageshow', (ev) => { if (ev.persisted) carregar((estado.lista[estado.foco] || {}).id); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
