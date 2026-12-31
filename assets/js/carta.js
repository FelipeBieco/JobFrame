/* Frases montadas com os dados do currículo: nada é escrito por IA e nada sai do aparelho. */
(function () {
  'use strict';
  const JF = window.JF;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (t) => JF.modelos._util.esc(t);
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const A4 = 1123;
  const FONTE_CARTA = 'https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap';
  const limpa = (t) => String(t || '').trim().replace(/[.;\s]+$/, '');
  const palavras = (t) => (String(t || '').trim().match(/\S+/g) || []).length;

  let entrada = null; // o currículo aberto (com .dados e .carta)
  let dados = null;
  let carta = null;
  let bloco = 'abertura';
  let aba = 'escrever';

  const PADRAO = () => ({
    empresa: '', vaga: '', pessoa: '', motivo: '', cidade: '', destaques: null,
    tons: { saudacao: 'cordial', abertura: 'cordial', fechamento: 'cordial' },
    proprio: {}, ordem: ['saudacao', 'abertura', 'destaques', 'fechamento'], extras: {},
    manual: false, texto: '', emailPara: '', enviada: '',
  });

  const TONS = [['cordial', 'Cordial'], ['direto', 'Direto'], ['formal', 'Formal']];
  const comEmpresa = (emp, prep) => (emp ? `${prep} ${emp}` : '');

  const FRASES = {
    saudacao: {
      cordial: (c) => (c.pessoa ? `Olá, ${limpa(c.pessoa)},` : c.empresa ? `Olá, equipe de ${limpa(c.empresa)},` : 'Olá,'),
      direto: (c) => (c.pessoa ? `${limpa(c.pessoa)},` : 'Bom dia,'),
      formal: (c) => {
        const p = limpa(c.pessoa);
        if (!p) return c.empresa ? `Prezada equipe de ${limpa(c.empresa)},` : 'Prezados,';
        if (/^sra\.?\s/i.test(p)) return `Prezada ${p},`;
        if (/^sr\.?\s/i.test(p)) return `Prezado ${p},`;
        return `Prezado(a) ${p},`;
      },
    },
    abertura: {
      cordial: (c) => {
        const v = limpa(c.vaga), e = limpa(c.empresa);
        return v ? `Escrevo para me candidatar à vaga de ${v}${e ? `, na empresa ${e}` : ''}.` : `Escrevo para me apresentar${comEmpresa(e, ' à equipe da empresa')}.`;
      },
      direto: (c) => {
        const v = limpa(c.vaga), e = limpa(c.empresa);
        return v ? `Quero a vaga de ${v}${comEmpresa(e, ' na empresa')}.` : `Quero fazer parte da equipe${comEmpresa(e, ' da empresa')}.`;
      },
      formal: (c) => {
        const v = limpa(c.vaga), e = limpa(c.empresa);
        return v ? `Venho apresentar minha candidatura à vaga de ${v}${comEmpresa(e, ' na empresa')}.` : `Venho apresentar minha candidatura${comEmpresa(e, ' à empresa')}.`;
      },
    },
    fechamento: {
      cordial: () => 'Fico à disposição para uma conversa. Meu currículo segue em anexo.',
      direto: () => 'Posso conversar no dia e horário que for melhor para vocês. O currículo está em anexo.',
      formal: () => 'Coloco-me à disposição para uma entrevista e agradeço a atenção. Segue meu currículo em anexo.',
    },
  };
  const DESPEDIDA = { cordial: 'Atenciosamente,', direto: 'Até breve,', formal: 'Respeitosamente,' };

  const BLOCOS = {
    saudacao: { titulo: 'Saudação', ajuda: 'Com o nome de quem vai ler, a carta parece escrita só para essa pessoa.' },
    abertura: { titulo: 'Abertura', ajuda: 'A vaga, a empresa e por que você quer estar lá. É a parte que o recrutador mais lê.' },
    destaques: { titulo: 'Destaques', ajuda: 'Escolha do seu currículo o que mais combina com esta vaga. Resultados com números chamam mais atenção.' },
    fechamento: { titulo: 'Fechamento', ajuda: 'Convide para uma conversa e avise que o currículo vai junto.' },
    disponibilidade: { titulo: 'Disponibilidade', ajuda: 'Quando você pode começar. Útil se a vaga é urgente ou se você está disponível já.' },
    ps: { titulo: 'PS', ajuda: 'Uma frase curta no fim. Muita gente lê o PS antes do resto.' },
  };
  const EXTRAS = ['disponibilidade', 'ps'];

  function candidatos(d) {
    const lista = [];
    d.experience.filter((e) => e.title || e.company).forEach((e, i) => {
      const per = JF.modelos._util.periodo(e.startDate, e.endDate, e.current, 'atual');
      const frase = e.current
        ? `Hoje trabalho como ${e.title || 'profissional'}${e.company ? `, na empresa ${e.company}` : ''}.`
        : `Trabalhei como ${e.title || 'profissional'}${e.company ? `, na empresa ${e.company}` : ''}${per ? ` (${per})` : ''}.`;
      lista.push({ id: `exp-${i}`, rotulo: `${e.title || e.company}${e.company && e.title ? ` · ${e.company}` : ''}`, sub: e.current ? 'trabalho atual' : per, frase });
      String(e.description || '').split(/\n/).map((l) => /^[-•*–]\s*(.+)$/.exec(l.trim())).filter(Boolean).forEach((m, j) => {
        lista.push({ id: `exp-${i}-${j}`, rotulo: limpa(m[1]), sub: 'da descrição', frase: `${limpa(m[1]).replace(/^./, (c) => c.toUpperCase())}.` });
      });
    });
    d.education.filter((e) => e.degree).forEach((e, i) => {
      lista.push({ id: `edu-${i}`, rotulo: `${e.degree}${e.school ? ` · ${e.school}` : ''}`, sub: e.current ? 'cursando' : 'formação',
        frase: e.current ? `Estou cursando ${e.degree}${e.school ? ` (${e.school})` : ''}.` : `Tenho formação em ${e.degree}${e.school ? ` (${e.school})` : ''}.` });
    });
    return lista;
  }

  function automatico(id, tom) {
    if (id === 'destaques') return candidatos(dados).filter((c) => (carta.destaques || []).includes(c.id)).map((c) => c.frase).join(' ');
    if (id === 'disponibilidade') return carta.extras.disponibilidade ? `Tenho disponibilidade para começar ${limpa(carta.extras.disponibilidade)}.` : '';
    if (id === 'ps') return carta.extras.ps ? `PS: ${String(carta.extras.ps).trim()}` : '';
    let t = FRASES[id][tom || carta.tons[id] || 'cordial'](carta);
    if (id === 'abertura' && carta.motivo.trim()) t += ` ${limpa(carta.motivo)}.`;
    return t;
  }
  const temProprio = (id) => !!String(carta.proprio[id] || '').trim();
  const textoDo = (id) => (temProprio(id) ? String(carta.proprio[id]).trim() : automatico(id));

  function linhaData() {
    const hoje = new Date();
    const cidade = limpa(carta.cidade || dados.personal.city);
    return `${cidade ? `${cidade}, ` : ''}${hoje.getDate()} de ${MESES[hoje.getMonth()]} de ${hoje.getFullYear()}.`;
  }
  const assinatura = () => `${DESPEDIDA[carta.tons.fechamento] || DESPEDIDA.cordial}\n${dados.personal.fullName || ''}`.trim();

  /** Os parágrafos, na ordem: [{ id, texto }] (sem os vazios). */
  function paragrafos() {
    return ordem().map((id) => ({ id, texto: textoDo(id) })).filter((p) => p.texto);
  }
  function ordem() {
    const o = carta.ordem.filter((id) => BLOCOS[id] && id !== 'fechamento' && id !== 'saudacao');
    return ['saudacao', ...o, 'fechamento'];
  }
  function textoAtual() {
    if (carta.manual && carta.texto) return carta.texto;
    return [linhaData(), ...paragrafos().map((p) => p.texto), assinatura()].join('\n\n');
  }

  const CSS_CARTA = `.jf-carta{font-family:'Source Serif 4',Georgia,'Times New Roman',serif;color:#2b2b2b;font-size:11pt;line-height:1.6}
.jf-carta-nome{margin:0;font-family:'Libre Bodoni',Georgia,serif;font-weight:400;font-size:21pt;line-height:1.15;color:var(--carta-cor)}
.jf-carta-contatos{margin:3pt 0 0;font-family:Jost,Arial,sans-serif;font-size:9.5pt;color:#555;padding-bottom:10pt;border-bottom:1pt solid #BE9261}
.jf-carta-corpo{margin-top:16pt}
.jf-carta-corpo p{margin:0 0 11pt}`;

  function htmlDaCarta(comMarcas) {
    const p = dados.personal;
    const cor = (JF.modelos._util.variaveisDeCor(dados.cor).match(/--cv-cor-texto:\s*([^;]+)/) || [])[1] || '#1A2947';
    const contatos = [p.phone && JF.modelos._util.telefone(p.phone), p.email, [p.city, p.state].filter(Boolean).join(', ')].filter(Boolean).map(esc).join(' · ');
    const par = (t) => esc(t).replace(/\n/g, '<br>');
    let corpo;
    if (carta.manual && carta.texto) {
      corpo = carta.texto.split(/\n{2,}/).map((b) => `<p>${par(b)}</p>`).join('');
    } else {
      corpo = `<p class="jf-carta-data">${esc(linhaData())}</p>${paragrafos().map((x, i) => (comMarcas
        ? `<p class="ct-bloco${x.id === bloco ? ' ct-bloco--atual' : ''}" data-bloco="${x.id}"><span class="ct-marca" aria-hidden="true">${ordem().indexOf(x.id) + 1}</span>${par(x.texto)}</p>`
        : `<p>${par(x.texto)}</p>`)).join('')}<p class="jf-carta-assinatura">${par(assinatura())}</p>`;
    }
    return `<div class="jf-carta" style="--carta-cor:${cor}"><p class="jf-carta-nome">${esc(p.fullName || 'Seu nome')}</p>${contatos ? `<p class="jf-carta-contatos">${contatos}</p>` : ''}<div class="jf-carta-corpo">${corpo}</div></div>`;
  }

  function desenharPapel() {
    const papel = $('#jf-carta-papel');
    papel.innerHTML = htmlDaCarta(true);
    medir();
  }
  function medir() {
    const caixa = $('#ct-papel-caixa');
    const papel = $('#jf-carta-papel');
    const w = caixa.clientWidth;
    if (!w) return;
    const k = w / 794;
    papel.style.transform = `scale(${k})`;
    const alto = Math.max(A4, papel.scrollHeight);
    caixa.style.height = `${Math.ceil(alto * k)}px`;
    const pags = Math.max(1, Math.ceil((papel.scrollHeight - 4) / A4));
    const n = palavras(textoAtual().split('\n\n').slice(1, -1).join(' '));
    const seg = Math.max(5, Math.round((n / 200) * 60 / 5) * 5);
    const leitura = seg < 60 ? `${seg} s` : `${Math.floor(seg / 60)} min${seg % 60 ? ` ${seg % 60} s` : ''}`;
    $('#ct-medidas').innerHTML = `<span><b>${n}</b> ${n === 1 ? 'palavra' : 'palavras'}</span><span><b>${pags}</b> ${pags === 1 ? 'página' : 'páginas'}</span><span>leitura de <b>${leitura}</b></span>`;
    estado.palavras = n;
    estado.paginas = pags;
  }
  const estado = { palavras: 0, paginas: 1 };

  function situacao(e) {
    const c = e.carta;
    if (c && c.enviada) return ['ok', `carta enviada em ${new Date(c.enviada).toLocaleDateString('pt-BR')}`];
    if (c && (c.empresa || c.vaga || c.motivo || c.texto || (c.proprio && Object.values(c.proprio).some((x) => String(x).trim())))) return ['pr', 'carta em preparo'];
    return ['', 'sem carta'];
  }
  function desenharVersoes() {
    const lista = JF.dados.listar().sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''));
    $('#ct-versoes').innerHTML = lista.map((e) => {
      const [k, s] = situacao(e.id === entrada.id ? { carta } : e);
      const atual = e.id === entrada.id;
      return `<li><button type="button" class="ct-versao${atual ? ' ct-versao--atual' : ''}" data-versao="${esc(e.id)}" ${atual ? 'aria-current="true"' : ''}>
        <span class="ct-versao-mini" aria-hidden="true" data-mini="${esc(e.id)}"></span>
        <span class="ct-versao-texto"><b>${esc(JF.dados.tituloDe(e))}</b><span>${esc(e.vaga || 'sem vaga definida')}</span><span class="ct-st ct-st--${k || 'nada'}">${esc(s)}</span></span></button></li>`;
    }).join('');
    $$('[data-mini]').forEach((m) => {
      const e = lista.find((x) => x.id === m.dataset.mini);
      const f = document.createElement('iframe');
      f.tabIndex = -1; f.title = ''; f.setAttribute('aria-hidden', 'true');
      f.srcdoc = JF.modelos.documento(e.dados, { previa: true, cssExtra: `html,body{overflow:hidden;background:#fff}body{width:794px;transform:scale(${40 / 794});transform-origin:0 0}` });
      m.appendChild(f);
    });
    atualizarSituacao();
  }
  /** Só o texto da situação da carta aberta (sem redesenhar as miniaturas). */
  function atualizarSituacao() {
    const [k, s] = situacao({ carta });
    const st = $(`[data-versao="${CSS.escape(entrada.id)}"] .ct-st`);
    if (st) { st.className = `ct-st ct-st--${k || 'nada'}`; st.textContent = s; }
    $('#ct-faixa-titulo').textContent = JF.dados.tituloDe(entrada);
    $('#ct-faixa-sub').textContent = [entrada.vaga, s].filter(Boolean).join(' · ');
  }

  function desenharOrdem() {
    const manual = carta.manual && carta.texto;
    $('#ct-ordem').hidden = !!manual;
    $('#ct-ordem-ajuda').textContent = manual ? 'A carta está escrita à mão. Para voltar a montar por parágrafos, use “Voltar às frases” à direita.' : 'Arraste para mudar a ordem, ou use as setas de cada parágrafo.';
    $('#ct-add').hidden = !!manual;
    const o = ordem();
    $('#ct-ordem').innerHTML = o.map((id, i) => {
      const movel = id !== 'saudacao' && id !== 'fechamento';
      const resumo = resumoDo(id);
      return `<li class="ct-item${id === bloco ? ' ct-item--atual' : ''}" data-id="${id}" ${movel ? 'draggable="true"' : ''}>
        <span class="ct-alca" aria-hidden="true">${movel ? '⋮⋮' : ''}</span>
        <button type="button" class="ct-item-botao" data-ir="${id}" ${id === bloco ? 'aria-current="true"' : ''}><span class="ct-num" aria-hidden="true">${i + 1}</span><span><b>${BLOCOS[id].titulo}</b><small>${esc(resumo)}</small></span></button>
        ${movel ? `<span class="ct-mover"><button type="button" data-mover="-1" data-id="${id}" aria-label="Subir ${BLOCOS[id].titulo}" ${i <= 1 ? 'disabled' : ''}>↑</button><button type="button" data-mover="1" data-id="${id}" aria-label="Descer ${BLOCOS[id].titulo}" ${i >= o.length - 2 ? 'disabled' : ''}>↓</button></span>` : ''}
      </li>`;
    }).join('');
    const faltam = EXTRAS.filter((x) => !carta.ordem.includes(x));
    $('#ct-add').innerHTML = faltam.map((x) => `<button type="button" class="ct-add-botao" data-adicionar="${x}">+ ${BLOCOS[x].titulo === 'PS' ? 'PS no fim' : BLOCOS[x].titulo}</button>`).join('');
    $('#ct-pilulas').innerHTML = o.map((id, i) => `<button type="button" class="ct-pilula" data-ir="${id}" aria-pressed="${id === bloco}">${i + 1} ${BLOCOS[id].titulo}</button>`).join('');
  }
  function resumoDo(id) {
    if (temProprio(id)) return 'do seu jeito';
    if (id === 'saudacao') return carta.pessoa ? limpa(carta.pessoa) : 'sem nome de quem lê';
    if (id === 'abertura') return [carta.vaga && limpa(carta.vaga), carta.empresa && limpa(carta.empresa)].filter(Boolean).join(' · ') || 'falta vaga e empresa';
    if (id === 'destaques') { const n = (carta.destaques || []).length; return n ? `${n} ${n === 1 ? 'item' : 'itens'} do currículo` : 'nenhum item escolhido'; }
    if (id === 'fechamento') return TONS.find(([t]) => t === carta.tons.fechamento)[1].toLowerCase();
    return carta.extras[id] ? limpa(carta.extras[id]).slice(0, 34) : 'vazio';
  }

  function campo(id, rotulo, valor, tipo = 'text', extra = '') {
    return `<div class="jf-campo"><label class="jf-rotulo" for="${id}">${rotulo}</label>${tipo === 'area'
      ? `<textarea id="${id}" rows="4" ${extra}>${esc(valor)}</textarea>`
      : `<input type="${tipo}" id="${id}" value="${esc(valor)}" ${extra}>`}</div>`;
  }
  function opcoesDeTom(id) {
    return `<div class="ct-tons" role="radiogroup" aria-label="Escolha uma frase">${TONS.map(([t, nome]) => {
      const sel = !temProprio(id) && carta.tons[id] === t;
      return `<button type="button" class="ct-op" role="radio" aria-checked="${sel}" data-tom="${t}" tabindex="${sel || (temProprio(id) && t === 'cordial') ? 0 : -1}"><b>${nome}</b><span data-frase="${t}">${esc(FRASES[id][t](carta))}</span></button>`;
    }).join('')}</div>`;
  }
  function proprio(id) {
    const tem = temProprio(id);
    return `<details class="ct-proprio"${tem ? ' open' : ''}><summary>Escrever este parágrafo do meu jeito</summary>
      <div class="jf-campo"><label class="jf-rotulo" for="c-proprio">Seu texto para “${BLOCOS[id].titulo}”</label><textarea id="c-proprio" rows="4" data-proprio="${id}" placeholder="${esc(automatico(id))}">${esc(carta.proprio[id] || '')}</textarea>
      <p class="jf-dica">Enquanto houver texto aqui, ele substitui a frase pronta.</p>
      ${tem ? '<button type="button" class="jf-botao jf-botao--link" data-acao="limpar-proprio">Voltar às frases prontas</button>' : ''}</div></details>`;
  }

  function desenharInspetor(focar) {
    const o = ordem();
    const i = o.indexOf(bloco);
    const caixa = $('#ct-campos');
    if (carta.manual && carta.texto) {
      $('#ct-parte-num').textContent = 'Carta inteira';
      $('#ct-parte-titulo').textContent = 'Escrita à mão';
      $('#ct-parte-ajuda').textContent = 'Você está editando a carta inteira. As frases prontas e a ordem dos parágrafos ficam paradas até você voltar a elas.';
      caixa.innerHTML = `${campo('c-texto', 'Texto da carta', carta.texto, 'area', 'rows="18" data-texto')}<button type="button" class="jf-botao jf-botao--secundario jf-botao--pequeno" data-acao="automatico">Voltar às frases</button>`;
      $('.ct-nav').hidden = true;
      $('.ct-manual-link').hidden = true;
      if (focar) $('#ct-parte-titulo').focus();
      return;
    }
    $('.ct-nav').hidden = false;
    $('.ct-manual-link').hidden = false;
    $('#ct-parte-num').textContent = `Parágrafo ${i + 1} de ${o.length}`;
    $('#ct-parte-titulo').textContent = BLOCOS[bloco].titulo;
    $('#ct-parte-ajuda').textContent = BLOCOS[bloco].ajuda;
    let h = '';
    if (bloco === 'saudacao') {
      h = `<div class="ct-g2">${campo('c-pessoa', 'Quem vai ler (opcional)', carta.pessoa, 'text', 'data-c="pessoa" placeholder="Ex.: Sra. Paula Moreira"')}${campo('c-cidade', 'Cidade da carta', carta.cidade || dados.personal.city || '', 'text', 'data-c="cidade"')}</div>
        <p class="jf-dica ct-dica-campo">O nome costuma estar no anúncio ou no LinkedIn da empresa. Com “Sr.” ou “Sra.” na frente, a saudação formal acerta o gênero.</p>${opcoesDeTom('saudacao')}${proprio('saudacao')}`;
    } else if (bloco === 'abertura') {
      h = `<div class="ct-g2">${campo('c-empresa', 'Empresa', carta.empresa, 'text', 'data-c="empresa" placeholder="Ex.: Banco Aurora"')}${campo('c-vaga', 'Vaga', carta.vaga, 'text', 'data-c="vaga" placeholder="Ex.: Controller júnior"')}</div>
        ${opcoesDeTom('abertura')}
        <div class="jf-campo ct-motivo"><label class="jf-rotulo" for="c-motivo">Por que você quer essa vaga</label><textarea id="c-motivo" rows="3" data-c="motivo" placeholder="Ex.: Gosto de atender o público e moro perto da loja.">${esc(carta.motivo)}</textarea><p class="jf-dica" id="ct-motivo-conta"></p></div>
        ${proprio('abertura')}`;
    } else if (bloco === 'destaques') {
      const lista = candidatos(dados);
      h = lista.length
        ? `<fieldset class="ct-destaques"><legend class="jf-visualmente-oculto">O que destacar do currículo</legend>${lista.map((c) => `<label class="ct-marcar"><input type="checkbox" value="${esc(c.id)}" data-destaque ${(carta.destaques || []).includes(c.id) ? 'checked' : ''}><span>${esc(c.rotulo)}${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span></label>`).join('')}</fieldset>`
        : '<p class="jf-dica">Seu currículo ainda não tem experiência nem formação para destacar. <a href="form.html">Completar o currículo</a></p>';
      h += proprio('destaques');
    } else if (bloco === 'fechamento') {
      h = `${opcoesDeTom('fechamento')}<p class="jf-dica ct-dica-campo">A despedida acompanha o tom: “Atenciosamente”, “Até breve” ou “Respeitosamente”.</p>${proprio('fechamento')}`;
    } else if (bloco === 'disponibilidade') {
      h = `${campo('c-disp', 'Quando você pode começar', carta.extras.disponibilidade || '', 'text', 'data-extra="disponibilidade" placeholder="Ex.: imediatamente"')}
        <div class="ct-chips">${['imediatamente', 'em 15 dias', 'em 30 dias'].map((x) => `<button type="button" class="ct-chip" data-preencher="${x}">${x}</button>`).join('')}</div>
        ${proprio('disponibilidade')}<p><button type="button" class="jf-botao jf-botao--link ct-perigo" data-remover="disponibilidade">Tirar este parágrafo</button></p>`;
    } else if (bloco === 'ps') {
      h = `${campo('c-ps', 'O que vai no PS', carta.extras.ps || '', 'area', 'data-extra="ps" rows="3" placeholder="Ex.: Moro a 10 minutos da agência e tenho CNH B."')}
        <p><button type="button" class="jf-botao jf-botao--link ct-perigo" data-remover="ps">Tirar este parágrafo</button></p>`;
    }
    caixa.innerHTML = h;
    contarMotivo();
    const [ant, prox] = [o[i - 1], o[i + 1]];
    const bAnt = $('.ct-nav [data-acao="anterior"]');
    const bProx = $('.ct-nav [data-acao="proximo"]');
    bAnt.textContent = ant ? `← ${BLOCOS[ant].titulo}` : '←';
    bAnt.disabled = !ant;
    bProx.textContent = prox ? `${BLOCOS[prox].titulo} →` : 'Enviar →';
    $('#ct-barra-proximo').textContent = prox ? `${BLOCOS[prox].titulo} →` : 'Enviar →';
    $('#ct-barra [data-acao="anterior"]').disabled = !ant;
    if (focar) $('#ct-parte-titulo').focus({ preventScroll: true });
  }
  function contarMotivo() {
    const el = $('#ct-motivo-conta');
    if (!el) return;
    const n = palavras(carta.motivo);
    el.textContent = !n ? 'Uma ou duas frases, do seu jeito. É o que deixa a carta só sua.' : n < 6 ? `${n} palavras · conte um pouco mais` : n > 60 ? `${n} palavras · tente encurtar` : `${n} palavras · bom tamanho`;
  }
  /** Atualiza só os textos que mudam com o que se digita (sem redesenhar os campos e perder o cursor). */
  function atualizarFrases() {
    $$('[data-frase]').forEach((s) => { if (FRASES[bloco]) s.textContent = FRASES[bloco][s.dataset.frase](carta); });
    const ta = $('#c-proprio');
    if (ta) ta.placeholder = automatico(bloco);
    contarMotivo();
  }

  function conferir() {
    const itens = [];
    const add = (ok, titulo, sub, ir) => itens.push({ ok, titulo, sub, ir });
    const n = estado.palavras;
    add(n >= 80 && n <= 250 ? 'ok' : 'su', n < 80 ? 'Carta curta' : n > 250 ? 'Carta longa' : 'Tamanho bom', n < 80 ? `${n} palavras · conte um resultado seu nos destaques` : n > 250 ? `${n} palavras · até 250 costuma ser lido inteiro` : `${n} palavras · até 250 é o ideal`, n < 80 ? 'destaques' : null);
    const p = dados.personal;
    add(p.email || p.phone ? 'ok' : 'ar', p.email || p.phone ? 'Contatos no topo' : 'Faltam seus contatos', p.email || p.phone ? [p.email, p.phone && JF.modelos._util.telefone(p.phone)].filter(Boolean).join(' · ') : 'Ponha e-mail ou telefone no currículo', null, !(p.email || p.phone));
    if (!(carta.manual && carta.texto)) {
      add(carta.pessoa ? 'ok' : 'su', carta.pessoa ? 'Fala com uma pessoa' : 'Sem o nome de quem lê', carta.pessoa ? limpa(carta.pessoa) : 'Se souber, ponha o nome (está no anúncio ou no LinkedIn)', carta.pessoa ? null : 'saudacao');
      const vagaOk = (carta.vaga && carta.empresa) || temProprio('abertura');
      add(vagaOk ? 'ok' : 'ar', vagaOk ? 'Cita a vaga e a empresa' : `Falta ${!carta.vaga && !carta.empresa ? 'a vaga e a empresa' : !carta.vaga ? 'a vaga' : 'a empresa'}`, vagaOk ? 'logo na abertura' : 'Sem isso, a carta parece enviada para qualquer lugar', vagaOk ? null : 'abertura');
      const motivoOk = palavras(carta.motivo) >= 6 || temProprio('abertura');
      add(motivoOk ? 'ok' : 'ar', motivoOk ? 'Diz por que você quer a vaga' : 'Falta dizer por que você quer a vaga', motivoOk ? `${palavras(carta.motivo)} palavras suas` : 'É o que diferencia sua carta das outras', motivoOk ? null : 'abertura');
      const dOk = (carta.destaques || []).length || temProprio('destaques');
      add(dOk ? 'ok' : 'su', dOk ? 'Destaca algo do currículo' : 'Nada destacado do currículo', dOk ? resumoDo('destaques') : 'Escolha um resultado ou experiência', dOk ? null : 'destaques');
    }
    const ordemNivel = { ar: 0, su: 1, ok: 2 };
    itens.sort((a, b) => ordemNivel[a.ok] - ordemNivel[b.ok]);
    $('#ct-conf').innerHTML = itens.map((x) => `<li class="ct-conf-item ct-conf--${x.ok}"><span class="ct-conf-marca" aria-hidden="true">${x.ok === 'ok' ? '✓' : '!'}</span>
      <span><span class="jf-visualmente-oculto">${x.ok === 'ok' ? 'Em ordem: ' : x.ok === 'ar' ? 'Arrumar: ' : 'Sugestão: '}</span>${esc(x.titulo)}<small>${esc(x.sub)}</small></span>
      ${x.ir ? `<button type="button" class="jf-botao jf-botao--secundario jf-botao--pequeno" data-ir-escrever="${x.ir}" aria-label="Ir para ${BLOCOS[x.ir].titulo}">Ir</button>` : x.titulo === 'Faltam seus contatos' ? '<a class="jf-botao jf-botao--secundario jf-botao--pequeno" href="form.html">Ir</a>' : '<span></span>'}</li>`).join('');
    const pend = itens.filter((x) => x.ok !== 'ok').length;
    $('#ct-enviar-titulo').textContent = pend ? (itens.some((x) => x.ok === 'ar') ? 'Quase pronta' : 'Pronta, com sugestões') : 'Pronta para o e-mail';
    $('#ct-assunto').textContent = assunto();
    const corpo = textoAtual();
    $('#ct-mailto').href = `mailto:${encodeURIComponent(carta.emailPara || '')}?subject=${encodeURIComponent(assunto())}&body=${encodeURIComponent(corpo)}`;
    const enviada = carta.enviada;
    $('#ct-enviada').innerHTML = enviada
      ? `<span class="ct-ok">✓ Marcada como enviada em ${esc(new Date(enviada).toLocaleDateString('pt-BR'))}.</span> <button type="button" class="jf-botao jf-botao--link" data-acao="enviada">Desfazer</button>`
      : 'Depois de enviar: <button type="button" class="jf-botao jf-botao--link" data-acao="enviada">marcar como enviada</button>';
  }
  const assunto = () => `Candidatura – ${limpa(carta.vaga) || 'vaga'} – ${dados.personal.fullName || 'seu nome'}`;

  function salvar() { JF.dados.salvarCarta(carta); }
  function tudo(focar) {
    desenharPapel();
    desenharOrdem();
    atualizarSituacao();
    if (aba === 'escrever') desenharInspetor(focar); else conferir();
  }
  function irPara(id, opcoes = {}) {
    if (!ordem().includes(id)) return;
    bloco = id;
    if (aba !== 'escrever') mostrarAba('escrever', false);
    tudo(opcoes.focar !== false);
    if (opcoes.rolar && window.innerWidth < 1100) $('#ct-ins').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function mostrarAba(qual, focar = true) {
    aba = qual;
    $$('.ct-abas [role="tab"]').forEach((t) => {
      const sim = t.dataset.aba === qual;
      t.setAttribute('aria-selected', String(sim));
      t.tabIndex = sim ? 0 : -1;
    });
    $('#ct-escrever').hidden = qual !== 'escrever';
    $('#ct-enviar').hidden = qual !== 'enviar';
    $('#ct-barra-aba').textContent = qual === 'escrever' ? 'Enviar' : 'Escrever';
    if (qual === 'enviar') $('#ct-barra-proximo').textContent = 'Copiar texto';
    document.body.classList.toggle('ct-no-enviar', qual === 'enviar');
    if (qual === 'enviar') { desenharPapel(); conferir(); if (focar) $('#ct-enviar-titulo').focus({ preventScroll: true }); } else desenharInspetor(focar);
  }
  function mover(id, passo) {
    const o = carta.ordem.filter((x) => x !== 'saudacao' && x !== 'fechamento');
    const i = o.indexOf(id);
    const j = i + passo;
    if (i < 0 || j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    carta.ordem = ['saudacao', ...o, 'fechamento'];
    salvar();
    tudo(false);
    const b = $(`[data-mover="${passo}"][data-id="${id}"]`);
    (b && !b.disabled ? b : $(`.ct-item[data-id="${id}"] .ct-item-botao`)).focus();
    JF.avisar(`${BLOCOS[id].titulo} agora é o parágrafo ${ordem().indexOf(id) + 1}.`, 'info', 2500);
  }

  function ligarArrastar() {
    const lista = $('#ct-ordem');
    let arrastado = null;
    lista.addEventListener('dragstart', (ev) => {
      const li = ev.target.closest('.ct-item[draggable]');
      if (!li) return;
      arrastado = li.dataset.id;
      li.classList.add('ct-arrastando');
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/plain', arrastado);
    });
    lista.addEventListener('dragover', (ev) => {
      const li = ev.target.closest('.ct-item[draggable]');
      if (!arrastado || !li || li.dataset.id === arrastado) return;
      ev.preventDefault();
      $$('.ct-item', lista).forEach((x) => x.classList.remove('ct-alvo-antes', 'ct-alvo-depois'));
      const r = li.getBoundingClientRect();
      li.classList.add(ev.clientY < r.top + r.height / 2 ? 'ct-alvo-antes' : 'ct-alvo-depois');
    });
    lista.addEventListener('drop', (ev) => {
      const li = ev.target.closest('.ct-item[draggable]');
      if (!arrastado || !li) return;
      ev.preventDefault();
      const antes = li.classList.contains('ct-alvo-antes');
      const o = carta.ordem.filter((x) => x !== 'saudacao' && x !== 'fechamento' && x !== arrastado);
      let k = o.indexOf(li.dataset.id);
      if (!antes) k += 1;
      o.splice(k, 0, arrastado);
      carta.ordem = ['saudacao', ...o, 'fechamento'];
      salvar();
      tudo(false);
    });
    lista.addEventListener('dragend', () => { arrastado = null; $$('.ct-item', lista).forEach((x) => x.classList.remove('ct-arrastando', 'ct-alvo-antes', 'ct-alvo-depois')); });
  }

  async function aoClicar(ev) {
    const t = ev.target.closest('[data-acao], [data-ir], [data-ir-escrever], [data-tom], [data-mover], [data-adicionar], [data-remover], [data-preencher], [data-versao], [data-aba], .ct-bloco');
    if (!t) return;
    if (t.classList.contains('ct-bloco')) { irPara(t.dataset.bloco, { rolar: true }); return; }
    if (t.dataset.aba) { mostrarAba(t.dataset.aba); return; }
    if (t.dataset.ir) { irPara(t.dataset.ir, { focar: !t.closest('#ct-pilulas') }); if (t.closest('#ct-pilulas')) t.focus(); return; }
    if (t.dataset.irEscrever) { irPara(t.dataset.irEscrever, { rolar: true }); return; }
    if (t.dataset.tom) {
      carta.tons[bloco] = t.dataset.tom;
      delete carta.proprio[bloco];
      salvar();
      desenharPapel(); desenharOrdem();
      $$('.ct-op').forEach((o) => { const s = o === t; o.setAttribute('aria-checked', String(s)); o.tabIndex = s ? 0 : -1; });
      const d = $('.ct-proprio'); if (d) { $('#c-proprio').value = ''; const l = $('[data-acao="limpar-proprio"]'); if (l) l.remove(); }
      return;
    }
    if (t.dataset.mover) { mover(t.dataset.id, Number(t.dataset.mover)); return; }
    if (t.dataset.adicionar) {
      const id = t.dataset.adicionar;
      const o = carta.ordem.filter((x) => x !== 'fechamento');
      carta.ordem = [...o, id, 'fechamento'];
      salvar();
      irPara(id);
      return;
    }
    if (t.dataset.remover) {
      const id = t.dataset.remover;
      carta.ordem = carta.ordem.filter((x) => x !== id);
      delete carta.extras[id];
      delete carta.proprio[id];
      salvar();
      irPara('fechamento');
      JF.avisar(`${BLOCOS[id].titulo} saiu da carta.`, 'info', 2500);
      return;
    }
    if (t.dataset.preencher) {
      carta.extras.disponibilidade = t.dataset.preencher;
      $('#c-disp').value = t.dataset.preencher;
      salvar(); desenharPapel(); desenharOrdem();
      return;
    }
    if (t.dataset.versao) {
      if (t.dataset.versao === entrada.id) return;
      JF.dados.abrir(t.dataset.versao);
      carregar();
      $('#ct-esq').classList.remove('ct-aberto');
      $('[data-acao="mostrar-versoes"]').setAttribute('aria-expanded', 'false');
      JF.avisar(`Carta de “${JF.dados.tituloDe(entrada)}”.`, 'info', 2500);
      $('#ct-parte-titulo').focus({ preventScroll: true });
      return;
    }
    const o = ordem();
    switch (t.dataset.acao) {
      case 'anterior': { const i = o.indexOf(bloco); if (aba === 'enviar') mostrarAba('escrever'); else if (i > 0) irPara(o[i - 1]); break; }
      case 'proximo': { const i = o.indexOf(bloco); if (aba === 'enviar') { $('#ct-enviar [data-acao="copiar"]').click(); break; } if (i < o.length - 1 && !(carta.manual && carta.texto)) irPara(o[i + 1]); else mostrarAba('enviar'); break; }
      case 'alternar-aba': mostrarAba(aba === 'escrever' ? 'enviar' : 'escrever'); break;
      case 'mostrar-versoes': {
        const aberto = $('#ct-esq').classList.toggle('ct-aberto');
        t.setAttribute('aria-expanded', String(aberto));
        break;
      }
      case 'limpar-proprio': delete carta.proprio[bloco]; salvar(); tudo(false); $('#ct-parte-titulo').focus(); break;
      case 'manual': carta.texto = textoAtual(); carta.manual = true; salvar(); tudo(true); break;
      case 'automatico': carta.manual = false; carta.texto = ''; salvar(); tudo(true); JF.avisar('A carta voltou a ser montada pelas frases.', 'info'); break;
      case 'enviada': carta.enviada = carta.enviada ? '' : new Date().toISOString(); salvar(); conferir(); atualizarSituacao(); $('#ct-enviada button').focus(); break;
      case 'pdf': JF.exportar.imprimir({ css: `${CSS_CARTA}\n#jf-impressao{padding:0}`, html: htmlDaCarta(false), titulo: `Carta de apresentação - ${dados.personal.fullName || ''}`.trim(), margem: '22mm 22mm', fonteUrl: FONTE_CARTA }); break;
      case 'pdf-cv': JF.exportar.pdf(dados); break;
      case 'word': {
        try { JF.avisar(`Carta baixada: ${JF.exportar.word(dados, { carta: textoAtual() })}`, 'sucesso'); } catch (e) { JF.avisar('Não consegui gerar o arquivo Word. Tente de novo.', 'erro'); }
        break;
      }
      case 'copiar': {
        const texto = `Assunto: ${assunto()}\n\n${textoAtual()}`;
        try { await navigator.clipboard.writeText(texto); JF.avisar('Assunto e texto copiados. Cole no seu e-mail e anexe o currículo e a carta em PDF.', 'sucesso', 6000); }
        catch (e) { JF.avisar('Não consegui copiar sozinho. Use “Abrir no meu e-mail” ou baixe a carta em Word.', 'erro', 8000); }
        break;
      }
      default: break;
    }
  }

  function aoDigitar(ev) {
    const t = ev.target;
    if (t.dataset.c) carta[t.dataset.c] = t.value;
    else if (t.dataset.proprio) carta.proprio[t.dataset.proprio] = t.value;
    else if (t.dataset.extra) carta.extras[t.dataset.extra] = t.value;
    else if (t.dataset.destaque !== undefined) carta.destaques = $$('[data-destaque]:checked').map((i) => i.value);
    else if (t.dataset.texto !== undefined) { carta.texto = t.value; }
    else return;
    salvar();
    if (t.dataset.proprio) {
      // Mudou entre "frase pronta" e "do meu jeito": as opções de tom acompanham.
      const tem = temProprio(bloco);
      $$('.ct-op').forEach((o) => o.setAttribute('aria-checked', String(!tem && carta.tons[bloco] === o.dataset.tom)));
    }
    desenharPapel();
    desenharOrdem();
    atualizarFrases();
    atualizarSituacao();
    if (t.id === 'c-para' || aba === 'enviar') conferir();
  }

  /** Empresa e vaga saem do "vaga" do currículo ("Banco Aurora · controller júnior"), se a carta ainda não tem. */
  function preencherDaVaga() {
    if (carta.empresa || carta.vaga || !entrada.vaga) return;
    const partes = entrada.vaga.split(/\s+[·—–-]\s+/);
    if (partes.length >= 2) { carta.empresa = partes[0].trim(); carta.vaga = partes.slice(1).join(' ').trim(); } else carta.vaga = entrada.vaga.trim();
  }

  function carregar() {
    entrada = JF.dados.atual();
    dados = entrada.dados;
    const base = PADRAO();
    const salva = entrada.carta || {};
    carta = Object.assign(base, salva);
    carta.tons = Object.assign(PADRAO().tons, salva.tons || {});
    carta.proprio = Object.assign({}, salva.proprio || {});
    carta.extras = Object.assign({}, salva.extras || {});
    carta.ordem = Array.isArray(salva.ordem) && salva.ordem.length ? salva.ordem.filter((x) => BLOCOS[x]) : PADRAO().ordem;
    if (!carta.ordem.includes('saudacao')) carta.ordem.unshift('saudacao');
    if (!carta.ordem.includes('fechamento')) carta.ordem.push('fechamento');
    if (!carta.ordem.includes('abertura')) carta.ordem.splice(1, 0, 'abertura');
    if (!carta.ordem.includes('destaques')) carta.ordem.splice(2, 0, 'destaques');
    if (!carta.destaques) carta.destaques = candidatos(dados).filter((c) => /^exp-\d+$/.test(c.id)).slice(0, 2).map((c) => c.id);
    preencherDaVaga();
    bloco = 'abertura';
    $('#c-para').value = carta.emailPara || '';
    desenharVersoes();
    tudo(false);
    if (aba === 'enviar') conferir();
  }

  function iniciar() {
    const st = document.createElement('style');
    st.textContent = CSS_CARTA;
    document.head.appendChild(st);
    const fonte = document.createElement('link');
    fonte.rel = 'stylesheet';
    fonte.href = FONTE_CARTA;
    document.head.appendChild(fonte);

    const e = JF.dados.atual();
    if (!e || JF.dados.estaVazio(e.dados)) { $('#jf-sem-curriculo').hidden = false; return; }
    ['#ct-faixa', '#ct-esq', '#ct-mesa', '#ct-pilulas', '#ct-ins', '#ct-barra'].forEach((s) => { $(s).hidden = false; });
    document.body.classList.add('ct-com-carta');
    carregar();
    ligarArrastar();
    document.addEventListener('click', aoClicar);
    document.addEventListener('input', aoDigitar);
    document.addEventListener('change', (ev) => { if (ev.target.dataset.destaque !== undefined) aoDigitar(ev); });
    $('.ct-abas').addEventListener('keydown', (ev) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
      ev.preventDefault();
      const outra = aba === 'escrever' ? 'enviar' : 'escrever';
      const alvo = ev.key === 'Home' ? 'escrever' : ev.key === 'End' ? 'enviar' : outra;
      mostrarAba(alvo, false);
      $(`[data-aba="${alvo}"]`).focus();
    });
    // Frases de tom: setas mudam a escolha (grupo de opções).
    document.addEventListener('keydown', (ev) => {
      const op = ev.target.closest && ev.target.closest('.ct-op');
      if (!op || !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(ev.key)) return;
      ev.preventDefault();
      const ops = $$('.ct-op');
      const i = ops.indexOf(op) + (ev.key === 'ArrowDown' || ev.key === 'ArrowRight' ? 1 : -1);
      const prox = ops[(i + ops.length) % ops.length];
      prox.click();
      prox.focus();
    });
    if (window.ResizeObserver) new ResizeObserver(() => medir()).observe($('#ct-papel-caixa'));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  }

  JF.carta = { candidatos, textoAtual: () => textoAtual() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
