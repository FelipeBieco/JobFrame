/* Regra de todo modelo: css() só com seletores dentro de ".cv--<id>", senão o estilo vaza para o site.
 * html(v, h) recebe os textos já escapados; o modelo só decide onde cada coisa fica. */
(function () {
  'use strict';

  // Fontes que a pessoa pode escolher para o currículo. Só a escolhida é baixada (do Google Fonts),
  // na hora em que é usada: o site não carrega fonte nenhuma que ninguém pediu.
  const FONTES = [
    { id: 'padrao', nome: 'A do modelo', tipo: 'Cada modelo usa a sua' },
    { id: 'inter', nome: 'Inter', tipo: 'Sem serifa · moderna', familia: "'Inter', Arial, sans-serif", google: 'Inter:wght@400;500;600;700' },
    { id: 'roboto', nome: 'Roboto', tipo: 'Sem serifa · comum no Android', familia: "'Roboto', Arial, sans-serif", google: 'Roboto:wght@400;500;700' },
    { id: 'open-sans', nome: 'Open Sans', tipo: 'Sem serifa · aberta', familia: "'Open Sans', Arial, sans-serif", google: 'Open+Sans:wght@400;600;700' },
    { id: 'lato', nome: 'Lato', tipo: 'Sem serifa · arredondada', familia: "'Lato', Arial, sans-serif", google: 'Lato:wght@400;700' },
    { id: 'source-sans-3', nome: 'Source Sans 3', tipo: 'Sem serifa · compacta', familia: "'Source Sans 3', Arial, sans-serif", google: 'Source+Sans+3:wght@400;600;700' },
    { id: 'atkinson', nome: 'Atkinson Hyperlegible', tipo: 'Sem serifa · feita para baixa visão', familia: "'Atkinson Hyperlegible', Arial, sans-serif", google: 'Atkinson+Hyperlegible:wght@400;700' },
    { id: 'merriweather', nome: 'Merriweather', tipo: 'Com serifa · forte', familia: "'Merriweather', Georgia, serif", google: 'Merriweather:wght@400;700' },
    { id: 'lora', nome: 'Lora', tipo: 'Com serifa · elegante', familia: "'Lora', Georgia, serif", google: 'Lora:wght@400;600;700' },
    { id: 'libre-baskerville', nome: 'Libre Baskerville', tipo: 'Com serifa · clássica', familia: "'Libre Baskerville', Georgia, serif", google: 'Libre+Baskerville:wght@400;700' },
  ];
  const fonte = (id) => FONTES.find((f) => f.id === id) || FONTES[0];
  const urlFonte = (id) => { const f = fonte(id); return f.google ? `https://fonts.googleapis.com/css2?family=${f.google}&display=swap` : ''; };

  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const registro = [];

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /** "2023-05" → "mai 2023". Lê o texto direto, sem passar por Date (evita o erro de fuso). */
  function mesAno(valor) {
    const m = /^(\d{4})-(\d{2})$/.exec(valor || '');
    if (!m) return '';
    const i = parseInt(m[2], 10) - 1;
    return i >= 0 && i < 12 ? `${MESES[i]} ${m[1]}` : m[1];
  }

  function periodo(inicio, fim, atual, rotuloAtual) {
    const a = mesAno(inicio);
    const b = atual ? rotuloAtual : mesAno(fim);
    if (a && b) return `${a} – ${b}`;
    if (b) return atual ? b : `até ${b}`;
    return a;
  }

  function telefone(t) {
    const n = String(t || '').replace(/\D/g, '');
    if (n.length === 11) return n.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    if (n.length === 10) return n.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    if (n.length === 13 && n.startsWith('55')) return n.replace(/55(\d{2})(\d{5})(\d{4})/, '+55 ($1) $2-$3');
    return String(t || '').trim();
  }

  function rotuloDoLink(t) {
    const s = String(t).toLowerCase();
    const conhecidos = [['github', 'GitHub'], ['gitlab', 'GitLab'], ['lattes', 'Lattes'], ['orcid', 'ORCID'], ['behance', 'Behance'], ['dribbble', 'Dribbble'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn']];
    const k = conhecidos.find(([c]) => s.includes(c));
    return k ? k[1] : /^\d{4}-\d{4}-\d{4}-\d{3}[\dx]$/i.test(s) ? 'ORCID' : 'Site';
  }
  function linkedin(url) {
    const limpo = String(url || '').trim();
    if (!limpo) return null;
    const semProtocolo = limpo.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
    return { href: `https://${semProtocolo}`, texto: semProtocolo };
  }

  /** Texto livre → HTML. Linhas que começam com -, • ou * viram lista. */
  function paragrafos(textoLivre) {
    const linhas = String(textoLivre || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!linhas.length) return '';
    let html = '';
    let emLista = false;
    linhas.forEach((l) => {
      const item = /^[-•*–]\s*(.+)$/.exec(l);
      if (item) {
        if (!emLista) { html += '<ul>'; emLista = true; }
        html += `<li>${esc(item[1])}</li>`;
      } else {
        if (emLista) { html += '</ul>'; emLista = false; }
        html += `<p>${esc(l)}</p>`;
      }
    });
    if (emLista) html += '</ul>';
    return html;
  }

  // Cores derivadas da cor escolhida (calculadas aqui porque html2canvas não entende color-mix).
  function rgb(hex) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hex = (r, g, b) => '#' + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const misturar = (cor, outra, p) => { const a = rgb(cor), b = rgb(outra); return hex(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p); };
  function luminancia(cor) {
    const c = rgb(cor).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function variaveisDeCor(cor) {
    const base = /^#[0-9a-f]{6}$/i.test(cor || '') ? cor : '#1A2947';
    // Cor clara demais some no papel branco: escurece o texto colorido até ter contraste.
    let texto = base;
    for (let i = 0; i < 10 && (1.05) / (luminancia(texto) + 0.05) < 4.5; i++) texto = misturar(texto, '#000000', 0.15);
    const sobre = luminancia(base) > 0.4 ? '#111111' : '#ffffff';
    return `--cv-cor:${base};--cv-cor-texto:${texto};--cv-cor-clara:${misturar(base, '#ffffff', 0.9)};--cv-cor-media:${misturar(base, '#ffffff', 0.7)};--cv-sobre-cor:${sobre}`;
  }

  const ICONES = {
    telefone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    local: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    site: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20z"/>',
    registro: '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    cnh: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c.6-1.4 1.7-2 3-2s2.4.6 3 2"/><path d="M14 10h5M14 14h4"/>',
    disponibilidade: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const icone = (nome) => `<svg class="cv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome]}</svg>`;

  function preparar(d, opcoes) {
    const previa = !!(opcoes && opcoes.previa);
    const p = d.personal || {};
    const contatos = [];
    if (p.phone) contatos.push({ tipo: 'telefone', rotulo: 'Telefone', html: esc(telefone(p.phone)), href: `tel:${String(p.phone).replace(/[^\d+]/g, '')}` });
    if (p.email) contatos.push({ tipo: 'email', rotulo: 'E-mail', html: esc(p.email), href: `mailto:${p.email}` });
    const li = linkedin(p.linkedin);
    if (li) contatos.push({ tipo: 'linkedin', rotulo: 'LinkedIn', html: esc(li.texto), href: li.href });
    [p.site, p.site2].forEach((s) => {
      const l = linkedin(s);
      if (l) contatos.push({ tipo: 'site', rotulo: rotuloDoLink(l.texto), html: esc(l.texto), href: l.href });
    });
    const local = [p.neighborhood, p.city, p.state].map((x) => (x || '').trim()).filter(Boolean).join(', ');
    if (local) contatos.push({ tipo: 'local', rotulo: 'Localização', html: esc(local) });
    const registroProf = esc(p.registro || '');
    if (registroProf) contatos.push({ tipo: 'registro', rotulo: 'Registro', html: registroProf });
    const cnh = esc(p.license || '');
    if (cnh) contatos.push({ tipo: 'cnh', rotulo: 'CNH', html: `CNH ${cnh}` });
    const disponibilidade = esc(p.availability || '');
    if (disponibilidade) contatos.push({ tipo: 'disponibilidade', rotulo: 'Disponibilidade', html: disponibilidade });

    const experiencias = (d.experience || []).filter((e) => e.title || e.company || e.description).map((e) => ({
      titulo: esc(e.title || e.company),
      sub: e.title ? esc(e.company) : '',
      periodo: esc(periodo(e.startDate, e.endDate, e.current, 'atual')),
      descricao: paragrafos(e.description),
      inicio: String(e.startDate || ''), fim: e.current ? '9999' : String(e.endDate || e.startDate || ''),
    }));
    const formacoes = (d.education || []).filter((e) => e.degree || e.school).map((e) => ({
      titulo: esc(e.degree || e.school),
      sub: e.degree ? esc(e.school) : '',
      periodo: esc(periodo(e.startYear, e.endYear, e.current, 'em andamento')),
      andamento: e.current ? esc(e.term || '') : '',
      atual: !!e.current,
      inicio: String(e.startYear || ''), fim: e.current ? '9999' : String(e.endYear || e.startYear || ''),
    }));
    const cursos = (d.courses || []).filter((c) => c.name).map((c) => ({
      titulo: esc(c.name),
      sub: esc([c.school, c.hours, c.year].filter(Boolean).join(' · ')),
      escola: esc(c.school), horas: esc(c.hours), ano: esc(c.year),
    }));
    // Habilidades em grupos: uma linha por grupo, "Linguagens: Python, Go".
    const GRUPO = /^([^:,;]{1,32}):\s*(.+)$/;
    const linhas = String(d.skills || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const grupos = linhas.some((l) => GRUPO.test(l)) ? linhas.map((l) => {
      const m = GRUPO.exec(l);
      return { nome: esc(m ? m[1].trim() : 'Outras'), itens: (m ? m[2] : l).split(/[,;]/).map((s) => esc(s.trim())).filter(Boolean) };
    }).filter((g) => g.itens.length) : [];
    const vistas = new Set();
    const habilidades = linhas.map((l) => (GRUPO.exec(l) || [0, 0, l])[2]).join(',').split(/[,;]/).map((s) => s.trim()).filter((s) => {
      const k = s.toLowerCase();
      if (!s || vistas.has(k)) return false;
      vistas.add(k);
      return true;
    }).map(esc);
    const idiomas = (d.languages || []).filter((l) => l.name).map((l) => ({ nome: esc(l.name), nivel: esc(l.level) }));
    const resultados = (d.results || []).filter((r) => r.number || r.text).slice(0, 4).map((r) => ({ numero: esc(r.number), texto: esc(r.text) }));
    const projetos = (d.projects || []).filter((x) => x.name || x.description).map((x) => {
      const l = linkedin(x.link);
      return { titulo: esc(x.name), sub: esc(x.tech), descricao: paragrafos(x.description), link: l ? { texto: esc(l.texto), href: l.href } : null };
    });
    const certificacoes = (d.certifications || []).filter((c) => c.name).map((c) => ({ titulo: esc(c.name), sub: esc([c.issuer, c.valid].filter(Boolean).join(' · ')) }));
    const publicacoes = String(d.publications || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map(esc);
    const bolsas = (d.grants || []).filter((g) => g.name).map((g) => ({ titulo: esc(g.name), sub: esc(g.issuer), periodo: esc(g.period) }));

    const nome = esc(p.fullName);
    const vazio = window.JF.dados ? window.JF.dados.estaVazio(d) : false;
    return {
      previa, vazio,
      nome: nome || (previa ? '<span class="cv-vazio">Seu nome</span>' : ''),
      temNome: !!nome,
      foto: p.photo || '',
      cargo: esc(p.headline || ''), registro: registroProf, cnh,
      contatos, objetivo: paragrafos(d.objective),
      experiencias, formacoes, cursos, habilidades, grupos, idiomas,
      resultados, projetos, certificacoes, publicacoes, bolsas,
      disponibilidade,
      pausa: d.careerBreak && (d.careerBreak.text || d.careerBreak.period) ? { periodo: esc(d.careerBreak.period), texto: paragrafos(d.careerBreak.text) } : null,
    };
  }

  const h = {
    esc, icone,
    secao(titulo, miolo, classe) {
      if (!miolo) return '';
      return `<section class="cv-secao ${classe || ''}"><h2 class="cv-secao-titulo">${titulo}</h2>${miolo}</section>`;
    },
    foto(v, classe) {
      return v.foto ? `<div class="cv-foto ${classe || ''}"><img src="${v.foto}" alt=""></div>` : '';
    },
    contatos(v, o) {
      o = o || {};
      const lista = v.contatos.filter((c) => !(o.semRegistro && c.tipo === 'registro') && !(o.semDisponibilidade && c.tipo === 'disponibilidade') && !(o.semCnh && c.tipo === 'cnh'));
      if (!lista.length) return '';
      return `<ul class="cv-contatos">${lista.map((c) => {
        const valor = c.href && c.tipo !== 'telefone' ? `<a href="${esc(c.href)}">${c.html}</a>` : c.html;
        return `<li class="cv-contato cv-contato--${c.tipo}">${o.semIcone ? '' : icone(c.tipo)}${o.rotulos ? `<span class="cv-contato-rotulo">${c.rotulo}</span>` : ''}<span class="cv-contato-valor">${valor}</span></li>`;
      }).join('')}</ul>`;
    },
    itens(lista) {
      return lista.map((i) => `<div class="cv-item">
          <div class="cv-item-topo"><div class="cv-item-cabeca"><h3 class="cv-item-titulo">${i.titulo}</h3>${i.sub ? `<div class="cv-item-sub">${i.sub}</div>` : ''}</div>${i.periodo ? `<div class="cv-item-periodo">${i.periodo}</div>` : ''}</div>
          ${i.andamento ? `<p class="cv-andamento">${i.andamento}</p>` : ''}${i.descricao ? `<div class="cv-desc">${i.descricao}</div>` : ''}
        </div>`).join('');
    },
    experienciaSo(v, titulo) { return v.experiencias.length ? h.secao(titulo || 'Experiência profissional', h.itens(v.experiencias), 'cv-secao--experiencia') : ''; },
    formacaoSo(v, titulo) { return v.formacoes.length ? h.secao(titulo || 'Formação', h.itens(v.formacoes), 'cv-secao--formacao') : ''; },
    cursosSo(v, titulo) { return v.cursos.length ? h.secao(titulo || 'Cursos e certificações', h.itens(v.cursos), 'cv-secao--cursos') : ''; },
    objetivoSo(v, titulo) { return v.objetivo ? h.secao(titulo || 'Objetivo', `<div class="cv-desc cv-objetivo">${v.objetivo}</div>`, 'cv-secao--objetivo') : ''; },
    // Nos modelos que não arrumam as seções novas, elas vêm junto da peça mais próxima.
    experiencia(v, titulo) { return h.experienciaSo(v, titulo) + h.pausa(v) + h.projetos(v); },
    pausa(v, titulo) {
      if (!v.pausa) return '';
      return h.secao(titulo || 'Pausa na carreira', `<div class="cv-item cv-pausa"><div class="cv-item-topo"><div class="cv-item-cabeca"><h3 class="cv-item-titulo">Pausa na carreira</h3></div>${v.pausa.periodo ? `<div class="cv-item-periodo">${v.pausa.periodo}</div>` : ''}</div>${v.pausa.texto ? `<div class="cv-desc">${v.pausa.texto}</div>` : ''}</div>`, 'cv-secao--pausa');
    },
    disponibilidade(v, titulo) { return v.disponibilidade ? h.secao(titulo || 'Disponibilidade', `<p class="cv-disponibilidade">${v.disponibilidade}</p>`, 'cv-secao--disponibilidade') : ''; },
    formacao(v, titulo) { return h.formacaoSo(v, titulo) + h.publicacoes(v); },
    cursos(v, titulo) { return h.cursosSo(v, titulo) + h.certificacoes(v) + h.bolsas(v); },
    objetivo(v, titulo) { return h.objetivoSo(v, titulo) + h.resultados(v); },
    habilidades(v, titulo, estilo) {
      if (v.grupos.length) {
        return h.secao(titulo || 'Habilidades', `<div class="cv-grupos">${v.grupos.map((g) => `<p class="cv-grupo"><span class="cv-grupo-nome">${g.nome}</span> <span class="cv-grupo-itens">${g.itens.join(' · ')}</span></p>`).join('')}</div>`, 'cv-secao--habilidades');
      }
      if (!v.habilidades.length) return '';
      return h.secao(titulo || 'Habilidades', `<ul class="cv-habilidades cv-habilidades--${estilo || 'lista'}">${v.habilidades.map((x) => `<li>${x}</li>`).join('')}</ul>`, 'cv-secao--habilidades');
    },
    cargo(v) { return v.cargo ? `<p class="cv-cargo">${v.cargo}</p>` : ''; },
    registro(v) { return v.registro ? `<p class="cv-registro"><span class="cv-registro-rotulo">Registro profissional</span><span class="cv-registro-valor">${v.registro}</span></p>` : ''; },
    resultados(v, titulo) {
      if (!v.resultados.length) return '';
      return h.secao(titulo || 'Resultados', `<div class="cv-resultados cv-resultados--${v.resultados.length}">${v.resultados.map((r) => `<div class="cv-resultado"><span class="cv-resultado-num">${r.numero}</span><span class="cv-resultado-texto">${r.texto}</span></div>`).join('')}</div>`, 'cv-secao--resultados');
    },
    projetos(v, titulo) {
      if (!v.projetos.length) return '';
      return h.secao(titulo || 'Projetos', v.projetos.map((x) => `<div class="cv-item cv-projeto">
          <div class="cv-item-topo"><div class="cv-item-cabeca"><h3 class="cv-item-titulo">${x.titulo}</h3></div>${x.sub ? `<div class="cv-item-periodo">${x.sub}</div>` : ''}</div>
          ${x.descricao ? `<div class="cv-desc">${x.descricao}</div>` : ''}${x.link ? `<p class="cv-link"><a href="${esc(x.link.href)}">${x.link.texto}</a></p>` : ''}
        </div>`).join(''), 'cv-secao--projetos');
    },
    certificacoes(v, titulo) { return v.certificacoes.length ? h.secao(titulo || 'Certificações', h.itens(v.certificacoes), 'cv-secao--certificacoes') : ''; },
    bolsas(v, titulo) { return v.bolsas.length ? h.secao(titulo || 'Bolsas e prêmios', h.itens(v.bolsas), 'cv-secao--bolsas') : ''; },
    publicacoes(v, titulo) {
      return v.publicacoes.length ? h.secao(titulo || 'Publicações', `<ol class="cv-publicacoes">${v.publicacoes.map((x) => `<li>${x}</li>`).join('')}</ol>`, 'cv-secao--publicacoes') : '';
    },
    idiomas(v, titulo) {
      if (!v.idiomas.length) return '';
      return h.secao(titulo || 'Idiomas', `<ul class="cv-idiomas">${v.idiomas.map((l) => `<li><span class="cv-idioma-nome">${l.nome}</span>${l.nivel ? `<span class="cv-idioma-nivel">${l.nivel}</span>` : ''}</li>`).join('')}</ul>`, 'cv-secao--idiomas');
    },
    dica(v) {
      return v.previa && v.vazio ? '<p class="cv-dica">Seu currículo vai aparecendo aqui enquanto você preenche o formulário.</p>' : '';
    },
  };

  const CSS_BASE = `
.cv{box-sizing:border-box;width:210mm;min-height:297mm;background:#fff;color:#2b2b2b;font-family:'Inter','Helvetica Neue',Arial,sans-serif;font-size:9.5pt;line-height:1.45;position:relative;text-align:left;overflow-wrap:anywhere;-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cv *,.cv *::before,.cv *::after{box-sizing:border-box;margin:0;padding:0;border:0;font:inherit;color:inherit;background:none;letter-spacing:normal;text-transform:none;text-decoration:none;box-shadow:none}
.cv ul{list-style:none}
.cv a{color:inherit;text-decoration:none}
.cv img{display:block;max-width:none}
.cv h1,.cv h2,.cv h3{font-weight:700;break-after:avoid;page-break-after:avoid}
.cv .cv-item,.cv .cv-contato,.cv .cv-idiomas li{break-inside:avoid;page-break-inside:avoid}
.cv .cv-secao-titulo{break-after:avoid;page-break-after:avoid}
.cv .cv-desc p+p,.cv .cv-desc ul+p,.cv .cv-desc p+ul{margin-top:2pt}
.cv .cv-desc ul{list-style:disc;padding-left:11pt}
.cv .cv-desc li+li{margin-top:1pt}
.cv .cv-ic{width:9pt;height:9pt;flex:none;margin-top:2pt}
.cv .cv-contato{display:flex;gap:5pt;align-items:flex-start}
.cv .cv-foto{overflow:hidden;border-radius:50%;flex:none}
.cv .cv-foto img{width:100%;height:100%;object-fit:cover}
.cv .cv-item-topo{display:flex;justify-content:space-between;gap:8pt;align-items:baseline}
.cv .cv-item-periodo{white-space:nowrap;flex:none}
.cv .cv-idiomas li{display:flex;justify-content:space-between;gap:8pt}
.cv .cv-vazio{color:#a8a8a8}
.cv.cv--fonte-livre{font-family:var(--cv-fonte)!important}
.cv .cv-andamento{font-size:.9em;margin-top:.4mm;color:var(--cv-cor-texto)}
.cv .cv-cargo{font-size:1.15em;margin-top:.8mm;opacity:.9}
.cv .cv-registro{display:inline-flex;flex-direction:column;font-weight:700;line-height:1.25}
.cv .cv-registro-rotulo{font-size:6.8pt;letter-spacing:.8pt;text-transform:uppercase;font-weight:400;opacity:.75}
.cv .cv-resultados{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.cv .cv-resultados--1{grid-template-columns:1fr}.cv .cv-resultados--2{grid-template-columns:1fr 1fr}.cv .cv-resultados--4{grid-template-columns:repeat(4,1fr)}
.cv .cv-resultado{break-inside:avoid;page-break-inside:avoid}
.cv .cv-resultado-num{display:block;font-size:17pt;line-height:1.1;font-weight:700;color:var(--cv-cor-texto)}
.cv .cv-resultado-texto{display:block;font-size:.88em;opacity:.85}
.cv .cv-link{font-size:.88em;margin-top:.6mm;opacity:.85}
.cv .cv-publicacoes{list-style:decimal;padding-left:5mm}
.cv .cv-publicacoes li{margin-bottom:1.4mm;break-inside:avoid;page-break-inside:avoid}
.cv .cv-grupo{margin-bottom:1mm;break-inside:avoid;page-break-inside:avoid}
.cv .cv-grupo-nome{font-weight:700}
.cv .cv-grupo-nome::after{content:":"}
.cv .cv-dica{margin-top:10mm;padding:5mm;border:1px dashed #c7c7c7;border-radius:3mm;color:#888;font-size:10pt;text-align:center}
`;

  function registrar(m) {
    const i = registro.findIndex((x) => x.id === m.id);
    if (i >= 0) registro[i] = m; else registro.push(m);
  }
  const obter = (id) => registro.find((m) => m.id === idAtual(id)) || registro[0];
  const FILTROS = [
    ['primeiro-emprego', 'Primeiro emprego e estágio'], ['voltando', 'Voltando ao mercado'], ['mudando', 'Mudando de área'], ['carreira-longa', 'Carreira longa'],
    ['saude', 'Profissões com registro'], ['ti', 'TI e técnica'], ['industria', 'Indústria e logística'], ['comercio', 'Comércio e serviços'],
    ['educacao', 'Educação e concursos'], ['criacao', 'Criação e comunicação'], ['geral', 'Para qualquer área'],
  ];
  const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtrosEmUso = () => FILTROS.filter(([id]) => registro.some((m) => (m.filtros || []).includes(id)));
  const textoDeBusca = (m) => semAcento(`${m.nome} ${m.paraQuem || ''} ${m.descricao || ''} ${(m.filtros || []).map((f) => (FILTROS.find(([i]) => i === f) || ['', ''])[1]).join(' ')}`);

  /** Marcação do currículo: { css, html }. O CSS fica todo dentro de .cv--<id>. */
  function montar(d, opcoes) {
    const m = obter(d.modelo);
    const v = preparar(d, opcoes);
    const f = fonte(d.fonte);
    const html = `<article class="cv cv--${m.id}${f.familia ? ' cv--fonte-livre' : ''}" style="${variaveisDeCor(d.cor)}${f.familia ? `;--cv-fonte:${f.familia.replace(/"/g, '')}` : ''}" data-a11y-manter-fonte>${m.html(v, h)}</article>`;
    return { css: CSS_BASE + m.css(), html, modelo: m };
  }

  function documento(d, opcoes) {
    const { css, html } = montar(d, opcoes);
    const extra = (opcoes && opcoes.cssExtra) || '';
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=820">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${urlFontes(d) ? `<link href="${urlFontes(d)}" rel="stylesheet">` : ''}
<style>html,body{margin:0;padding:0;background:transparent}${css}${extra}</style></head><body>${html}</body></html>`;
  }

  registrar({
    id: 'carteira', filtros: ['geral'], nome: 'Carteira', descricao: 'O jeito JobFrame: moldura de documento e títulos como carimbo',
    paraQuem: 'Para quase tudo',
    google: ['Atkinson+Hyperlegible:wght@400;700', 'Bitter:wght@500;700'],
    css: () => `
.cv--carteira{padding:15mm 16mm;font-family:'Atkinson Hyperlegible',Arial,sans-serif;font-size:9.8pt;color:#262626}
.cv--carteira::before,.cv--carteira::after{content:"";position:absolute;pointer-events:none;border:1.3pt solid var(--cv-cor-texto)}
.cv--carteira::before{inset:7mm}
.cv--carteira::after{inset:8.6mm;border-width:.5pt}
.cv--carteira .cv-topo{display:flex;justify-content:space-between;align-items:flex-start;gap:6mm;padding-bottom:4.5mm;border-bottom:1.3pt dashed #BE9261;margin-bottom:5mm}
.cv--carteira .cv-topo-nome{display:flex;gap:5mm;align-items:center;min-width:0}
.cv--carteira .cv-foto{width:24mm;height:24mm;border:1.3pt solid var(--cv-cor-texto)}
.cv--carteira .cv-rotulo{font-size:7.5pt;font-weight:700;letter-spacing:1pt;text-transform:uppercase;color:#7A5A28}
.cv--carteira .cv-nome{font-family:Bitter,Georgia,serif;font-size:23pt;line-height:1.1;color:var(--cv-cor-texto);margin-top:1mm}
.cv--carteira .cv-cargo{font-family:Bitter,Georgia,serif;font-size:11pt;color:#7A5A28;opacity:1}
.cv--carteira .cv-contatos{font-size:8.8pt;text-align:right;flex:none;max-width:72mm}
.cv--carteira .cv-contato{justify-content:flex-end;margin-bottom:1mm}
.cv--carteira .cv-ic{color:#7A5A28}
.cv--carteira .cv-secao{margin-bottom:5mm}
.cv--carteira .cv-secao-titulo{display:inline-block;font-size:8pt;letter-spacing:1.2pt;text-transform:uppercase;color:var(--cv-cor-texto);border:1.1pt solid var(--cv-cor-texto);border-radius:1.5pt;padding:.6mm 2.4mm;margin-bottom:3mm}
.cv--carteira .cv-item{padding-bottom:2.6mm;margin-bottom:2.6mm;border-bottom:.6pt dashed #cfc7b3}
.cv--carteira .cv-item:last-child{border-bottom:0;margin-bottom:0;padding-bottom:0}
.cv--carteira .cv-item-titulo{font-family:Bitter,Georgia,serif;font-size:10.5pt;color:var(--cv-cor-texto)}
.cv--carteira .cv-item-sub{color:#444}
.cv--carteira .cv-item-periodo{font-size:8.6pt;color:#555}
.cv--carteira .cv-desc{margin-top:1.2mm;color:#333}
.cv--carteira .cv-grade{display:grid;grid-template-columns:1.4fr 1fr;gap:0 8mm}
.cv--carteira .cv-habilidades li{margin-bottom:1mm}
.cv--carteira .cv-habilidades li::before{content:"— ";color:#BE9261}
.cv--carteira .cv-idiomas li{margin-bottom:1mm}
.cv--carteira .cv-idioma-nivel{color:#555}
@media print{.cv--carteira::before,.cv--carteira::after{position:fixed}}
`,
    html: (v, h) => `<header class="cv-topo">
  <div class="cv-topo-nome">${h.foto(v)}<div><p class="cv-rotulo">Currículo</p><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div></div>
  ${h.contatos(v)}
</header>
${h.objetivo(v)}
${h.experiencia(v, 'Experiência')}
<div class="cv-grade">
  <div>${h.formacao(v)}${h.cursos(v, 'Cursos')}</div>
  <div>${h.habilidades(v)}${h.idiomas(v)}</div>
</div>
${h.dica(v)}`,
  });

  registrar({
    id: 'primeiro', filtros: ['primeiro-emprego'], nome: 'Primeiro passo', descricao: 'Para quem tem pouca experiência: estudos e cursos vêm antes',
    paraQuem: 'Primeiro emprego',
    google: ['Inter:wght@400;500;600;700'],
    css: () => `
.cv--primeiro{padding:16mm 17mm;font-family:Inter,Arial,sans-serif}
.cv--primeiro .cv-topo{display:flex;justify-content:space-between;align-items:center;gap:6mm;border-left:2.4mm solid var(--cv-cor);padding-left:5mm;margin-bottom:6mm}
.cv--primeiro .cv-nome{font-size:24pt;line-height:1.1;color:#1a1a1a}
.cv--primeiro .cv-contatos{display:flex;flex-wrap:wrap;gap:1mm 5mm;margin-top:2mm;color:#444;font-size:9pt}
.cv--primeiro .cv-ic{color:var(--cv-cor-texto)}
.cv--primeiro .cv-foto{width:26mm;height:26mm}
.cv--primeiro .cv-secao--objetivo{background:var(--cv-cor-clara);border-radius:2mm;padding:3.5mm 5mm;margin-bottom:5.5mm}
.cv--primeiro .cv-secao--objetivo .cv-secao-titulo{border:0;padding:0;margin-bottom:1mm;font-size:7.8pt}
.cv--primeiro .cv-objetivo{font-size:10.5pt;line-height:1.5;color:#1f1f1f}
.cv--primeiro .cv-secao{margin-bottom:5mm}
.cv--primeiro .cv-cargo{color:var(--cv-cor-texto);font-weight:600;font-size:11pt;opacity:1}
.cv--primeiro .cv-secao-titulo{font-size:8.8pt;letter-spacing:1.2pt;text-transform:uppercase;color:var(--cv-cor-texto);padding-bottom:1mm;border-bottom:.75pt solid var(--cv-cor-media);margin-bottom:2.6mm}
.cv--primeiro .cv-item{margin-bottom:3mm}
.cv--primeiro .cv-item-titulo{font-size:10pt}
.cv--primeiro .cv-item-sub{color:#444}
.cv--primeiro .cv-item-periodo{font-size:8.6pt;color:#555}
.cv--primeiro .cv-desc{margin-top:1mm;color:#333}
.cv--primeiro .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--primeiro .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.6mm}
.cv--primeiro .cv-habilidades li{border:.9pt solid var(--cv-cor-texto);color:var(--cv-cor-texto);border-radius:6mm;padding:.6mm 3mm;font-weight:500}
.cv--primeiro .cv-idiomas li{margin-bottom:1mm}
.cv--primeiro .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => {
      // Com até uma experiência, estudos e cursos sobem: é o que a pessoa tem de mais forte.
      const pouca = v.experiencias.length <= 1 && (v.formacoes.length + v.cursos.length) > 0;
      const exp = h.experiencia(v, pouca ? 'Experiência e atividades' : 'Experiência');
      const estudos = h.formacao(v) + h.cursos(v, 'Cursos');
      return `<header class="cv-topo"><div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${h.contatos(v)}</div>${h.foto(v)}</header>
${h.objetivo(v, 'O que eu busco')}
${pouca ? estudos + exp : exp + estudos}
<div class="cv-grade"><div>${h.habilidades(v, 'O que eu sei fazer')}</div><div>${h.idiomas(v)}</div></div>
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'direto', filtros: ['geral', 'industria', 'comercio'], nome: 'Direto', descricao: 'Letra grande e quase só preto: sai bem em qualquer impressora',
    paraQuem: 'Para imprimir',
    google: ['Atkinson+Hyperlegible:wght@400;700'],
    css: () => `
.cv--direto{padding:16mm 18mm;font-family:'Atkinson Hyperlegible',Arial,sans-serif;font-size:11pt;line-height:1.5;color:#111}
.cv--direto .cv-topo{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;margin-bottom:3mm}
.cv--direto .cv-nome{font-size:26pt;line-height:1.1;color:var(--cv-cor-texto)}
.cv--direto .cv-cargo{font-size:13pt;color:#333;opacity:1}
.cv--direto .cv-foto{width:26mm;height:26mm;border-radius:2mm}
.cv--direto .cv-contatos{display:grid;grid-template-columns:1fr 1fr;gap:1mm 6mm;padding:3mm 0;border-top:2.2pt solid #111;border-bottom:.9pt solid #111;margin-bottom:5.5mm;font-size:11pt}
.cv--direto .cv-contato-rotulo{font-weight:700;margin-right:1.5mm}
.cv--direto .cv-contato-rotulo::after{content:":"}
.cv--direto .cv-secao{margin-bottom:5mm}
.cv--direto .cv-secao-titulo{font-size:13pt;display:flex;align-items:center;gap:3mm;margin-bottom:2.4mm}
.cv--direto .cv-secao-titulo::after{content:"";flex:1;border-top:.9pt solid #888}
.cv--direto .cv-item{margin-bottom:3.2mm}
.cv--direto .cv-item-titulo{font-size:11.5pt}
.cv--direto .cv-item-periodo{font-size:10.5pt;color:#333}
.cv--direto .cv-desc{margin-top:.8mm}
.cv--direto .cv-habilidades{display:grid;grid-template-columns:1fr 1fr;gap:1.4mm 6mm}
.cv--direto .cv-habilidades li{position:relative;padding-left:6.5mm}
.cv--direto .cv-habilidades li::before{content:"✓";position:absolute;left:0;top:.6mm;width:4mm;height:4mm;border:1.1pt solid #111;border-radius:.6mm;font-size:8.5pt;line-height:4mm;text-align:center;font-weight:700}
.cv--direto .cv-idiomas li{margin-bottom:1mm}
`,
    html: (v, h) => `<header class="cv-topo"><div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.foto(v)}</header>
${h.contatos(v, { rotulos: true, semIcone: true })}
${h.objetivo(v)}
${h.experiencia(v, 'Experiência')}
${h.habilidades(v, 'Habilidades')}
${h.formacao(v, 'Formação')}
${h.cursos(v, 'Cursos')}
${h.idiomas(v)}
${h.dica(v)}`,
  });

  registrar({
    id: 'compacto', filtros: ['geral', 'carreira-longa'], nome: 'Compacto', descricao: 'Uma coluna, títulos na margem: cabe muita coisa numa página',
    paraQuem: 'Carreira longa',
    google: ['Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400', 'Inter:wght@400;600'],
    css: () => `
.cv--compacto{padding:14mm 16mm;font-family:'Source Serif 4',Georgia,serif;font-size:9.8pt;line-height:1.42}
.cv--compacto .cv-topo{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;padding-bottom:3mm;border-bottom:1.3pt solid var(--cv-cor-texto);margin-bottom:4.5mm}
.cv--compacto .cv-topo-nome{display:flex;align-items:center;gap:4mm}
.cv--compacto .cv-foto{width:18mm;height:18mm}
.cv--compacto .cv-nome{font-size:21pt;line-height:1.05;color:var(--cv-cor-texto)}
.cv--compacto .cv-cargo{font-style:italic;font-size:11pt;color:#444;opacity:1}
.cv--compacto .cv-contatos{font-family:Inter,Arial,sans-serif;font-size:8.4pt;color:#333;text-align:right}
.cv--compacto .cv-contato{justify-content:flex-end;margin-bottom:.4mm}
.cv--compacto .cv-ic{display:none}
.cv--compacto .cv-secao{display:grid;grid-template-columns:30mm 1fr;gap:0 5mm;margin-bottom:3.6mm}
.cv--compacto .cv-secao-titulo{font-family:Inter,Arial,sans-serif;font-size:7.8pt;letter-spacing:.7pt;text-transform:uppercase;color:var(--cv-cor-texto);padding-top:.8mm}
.cv--compacto .cv-secao>*:not(.cv-secao-titulo){grid-column:2}
.cv--compacto .cv-item{margin-bottom:2.2mm}
.cv--compacto .cv-item-cabeca{display:flex;flex-wrap:wrap;gap:0 1.5mm;align-items:baseline}
.cv--compacto .cv-item-titulo{font-size:10pt}
.cv--compacto .cv-item-sub{font-style:italic;color:#444}
.cv--compacto .cv-item-sub::before{content:"· ";font-style:normal}
.cv--compacto .cv-item-periodo{font-family:Inter,Arial,sans-serif;font-size:8pt;color:#555}
.cv--compacto .cv-desc{margin-top:.6mm}
.cv--compacto .cv-habilidades{display:flex;flex-wrap:wrap}
.cv--compacto .cv-habilidades li:not(:last-child)::after{content:"·";margin:0 1.6mm;color:#888}
.cv--compacto .cv-idiomas{display:flex;flex-wrap:wrap;gap:0 5mm}
.cv--compacto .cv-idiomas li{gap:1.5mm;justify-content:flex-start}
.cv--compacto .cv-idioma-nivel{color:#555}
.cv--compacto .cv-idioma-nivel::before{content:"("}.cv--compacto .cv-idioma-nivel::after{content:")"}
`,
    html: (v, h) => `<header class="cv-topo"><div class="cv-topo-nome">${h.foto(v)}<div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div></div>${h.contatos(v)}</header>
${h.objetivo(v, 'Resumo')}
${h.experiencia(v, 'Experiência')}
${h.formacao(v)}
${h.cursos(v, 'Cursos')}
${h.habilidades(v)}
${h.idiomas(v)}
${h.dica(v)}`,
  });

  registrar({
    id: 'lateral', filtros: ['geral', 'comercio', 'criacao'], nome: 'Lateral', descricao: 'Duas colunas, com contatos e habilidades numa faixa colorida',
    paraQuem: 'Duas colunas',
    google: ['Inter:wght@400;500;600;700'],
    css: () => `
.cv--lateral{padding:0;display:grid;grid-template-columns:72mm 1fr;font-family:Inter,Arial,sans-serif;font-size:9.4pt;color:#2b2b2b}
.cv--lateral .cv-lado{background:var(--cv-cor);color:var(--cv-sobre-cor);padding:15mm 7mm 15mm 9mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cv--lateral .cv-principal{padding:15mm 12mm 15mm 10mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cv--lateral .cv-foto{width:32mm;height:32mm;margin:0 auto 6mm;border:2pt solid var(--cv-sobre-cor)}
.cv--lateral .cv-nome{font-size:20pt;line-height:1.15;margin-bottom:7mm}
.cv--lateral .cv-cargo{margin:-5.5mm 0 7mm;font-size:10.5pt}
.cv--lateral .cv-lado .cv-resultado-num{color:inherit}
.cv--lateral .cv-secao{margin-bottom:5.5mm}
.cv--lateral .cv-lado .cv-secao-titulo{font-size:8.5pt;letter-spacing:1pt;text-transform:uppercase;padding-bottom:1mm;margin-bottom:2.4mm;border-bottom:1pt solid currentColor;display:inline-block}
.cv--lateral .cv-contato{flex-direction:column;gap:0;margin-bottom:2mm;font-size:8.8pt}
.cv--lateral .cv-contato-rotulo{font-size:7pt;letter-spacing:.6pt;text-transform:uppercase;opacity:.8}
.cv--lateral .cv-habilidades li{padding:.8mm 0}
.cv--lateral .cv-idiomas li{display:block;margin-bottom:1.6mm}
.cv--lateral .cv-idioma-nome{display:block;font-weight:700}
.cv--lateral .cv-principal .cv-secao-titulo{font-size:8.8pt;letter-spacing:1.2pt;text-transform:uppercase;color:var(--cv-cor-texto);padding-bottom:1mm;border-bottom:.8pt solid var(--cv-cor-media);margin-bottom:3mm}
.cv--lateral .cv-item{margin-bottom:3.6mm}
.cv--lateral .cv-item-titulo{font-size:10.3pt;color:#111}
.cv--lateral .cv-item-sub{color:var(--cv-cor-texto);font-weight:500}
.cv--lateral .cv-item-periodo{font-size:8.4pt;color:#555}
.cv--lateral .cv-desc{margin-top:1.2mm;color:#444}
@media print{.cv--lateral::before{content:"";position:fixed;left:0;top:0;bottom:0;width:72mm;background:var(--cv-cor);z-index:0}
.cv--lateral .cv-lado,.cv--lateral .cv-principal{position:relative;z-index:1}}
`,
    html: (v, h) => `<aside class="cv-lado">
    ${h.foto(v)}
    <h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}
    ${h.secao('Contato', h.contatos(v, { rotulos: true, semIcone: true }))}
    ${h.habilidades(v)}
    ${h.idiomas(v)}
  </aside>
  <main class="cv-principal">
    ${h.objetivo(v, 'Resumo')}
    ${h.experiencia(v, 'Experiência')}
    ${h.formacao(v)}
    ${h.cursos(v, 'Cursos')}
    ${h.dica(v)}
  </main>`,
  });

  registrar({
    id: 'executivo', filtros: ['carreira-longa'], nome: 'Executivo', descricao: 'Serifado e sóbrio, com resultados em números logo no topo',
    paraQuem: '10 anos ou mais de carreira',
    google: ['Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400'],
    css: () => `
.cv--executivo{padding:16mm 18mm;font-family:'Source Serif 4',Georgia,serif;font-size:9.8pt;line-height:1.45;color:#232323}
.cv--executivo .cv-topo{text-align:center;padding-bottom:4mm;margin-bottom:5mm;border-bottom:.8pt solid #222}
.cv--executivo .cv-foto{width:22mm;height:22mm;margin:0 auto 3mm}
.cv--executivo .cv-nome{font-size:24pt;font-weight:600;letter-spacing:.4pt;line-height:1.1;color:#111}
.cv--executivo .cv-cargo{font-style:italic;font-size:12pt;color:#444;margin:1mm 0 2.5mm}
.cv--executivo .cv-registro{margin:0 auto 2.5mm;border:.8pt solid #222;padding:1mm 3.5mm}
.cv--executivo .cv-contatos{display:flex;flex-wrap:wrap;justify-content:center;gap:.5mm 5mm;font-size:8.8pt;color:#444}
.cv--executivo .cv-ic{display:none}
.cv--executivo .cv-secao{margin-bottom:4.6mm}
.cv--executivo .cv-secao-titulo{font-size:9.2pt;letter-spacing:1.6pt;text-transform:uppercase;color:var(--cv-cor-texto);border-bottom:.5pt solid #b9b9b9;padding-bottom:.8mm;margin-bottom:2.4mm}
.cv--executivo .cv-objetivo{font-size:10.4pt;line-height:1.55}
.cv--executivo .cv-resultados{border-top:.5pt solid #b9b9b9;border-bottom:.5pt solid #b9b9b9;padding:3mm 0;text-align:center}
.cv--executivo .cv-secao--resultados .cv-secao-titulo{border-bottom:0;margin-bottom:1mm}
.cv--executivo .cv-resultado-num{font-weight:600;font-size:18pt}
.cv--executivo .cv-item{margin-bottom:3mm}
.cv--executivo .cv-item-titulo{font-size:10.4pt}
.cv--executivo .cv-item-sub{font-style:italic;color:#444}
.cv--executivo .cv-item-periodo{font-size:8.8pt;color:#555}
.cv--executivo .cv-desc{margin-top:.8mm}
.cv--executivo .cv-grade{display:grid;grid-template-columns:1.3fr 1fr;gap:0 9mm}
.cv--executivo .cv-habilidades{display:flex;flex-wrap:wrap;gap:.8mm 0}
.cv--executivo .cv-habilidades li:not(:last-child)::after{content:"·";margin:0 2mm;color:#999}
.cv--executivo .cv-idiomas li{margin-bottom:.8mm}
.cv--executivo .cv-idioma-nivel{color:#555;font-style:italic}
`,
    html: (v, h) => `<header class="cv-topo">${h.foto(v)}<h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${h.registro(v)}${h.contatos(v, { semRegistro: true })}</header>
${h.objetivoSo(v, 'Resumo')}
${h.resultados(v)}
${h.experienciaSo(v, 'Experiência')}
${h.projetos(v)}
<div class="cv-grade">
  <div>${h.formacaoSo(v)}${h.cursosSo(v, 'Cursos')}${h.certificacoes(v)}${h.publicacoes(v)}</div>
  <div>${h.habilidades(v, 'Competências')}${h.idiomas(v)}${h.bolsas(v)}</div>
</div>
${h.dica(v)}`,
  });

  registrar({
    id: 'tecnico', filtros: ['ti', 'industria'], nome: 'Técnico', descricao: 'Títulos na margem, habilidades em grupos e projetos com link',
    paraQuem: 'TI e áreas técnicas',
    google: ['Inter:wght@400;500;600;700', 'JetBrains+Mono:wght@500;600'],
    css: () => `
.cv--tecnico{padding:15mm 16mm;font-family:Inter,Arial,sans-serif;font-size:9.4pt;line-height:1.45;color:#262626}
.cv--tecnico .cv-topo{display:grid;grid-template-columns:auto 1fr auto;gap:1mm 5mm;align-items:end;padding-bottom:3.6mm;margin-bottom:4mm;border-bottom:2pt solid var(--cv-cor-texto)}
.cv--tecnico .cv-foto{width:20mm;height:20mm;grid-row:1/3}
.cv--tecnico .cv-nome{font-size:23pt;letter-spacing:-.3pt;line-height:1.05;color:#111}
.cv--tecnico .cv-cargo{font-size:11pt;font-weight:600;color:var(--cv-cor-texto);margin-top:.6mm;opacity:1}
.cv--tecnico .cv-registro{text-align:right;color:var(--cv-cor-texto);font-size:10pt}
.cv--tecnico .cv-contatos{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.5mm 5mm;font-size:8.5pt;color:#444;margin-top:1.6mm}
.cv--tecnico .cv-ic{color:var(--cv-cor-texto)}
.cv--tecnico .cv-secao{display:grid;grid-template-columns:34mm 1fr;gap:0 5mm;padding-top:2.6mm;border-top:.6pt solid #e2e2e2;margin-bottom:2.6mm}
.cv--tecnico .cv-secao:first-of-type{border-top:0;padding-top:0}
.cv--tecnico .cv-secao-titulo{font-size:7.8pt;letter-spacing:.9pt;text-transform:uppercase;color:var(--cv-cor-texto);padding-top:.6mm}
.cv--tecnico .cv-secao>*:not(.cv-secao-titulo){grid-column:2}
.cv--tecnico .cv-grupo-nome{display:inline-block;min-width:27mm;font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-size:8.6pt;font-weight:600;color:var(--cv-cor-texto)}
.cv--tecnico .cv-grupo-nome::after{content:""}
.cv--tecnico .cv-projeto .cv-item-titulo{font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-size:9.4pt}
.cv--tecnico .cv-link{font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-size:8pt;color:var(--cv-cor-texto);opacity:1}
.cv--tecnico .cv-item{margin-bottom:2.4mm}
.cv--tecnico .cv-item-titulo{font-size:9.8pt}
.cv--tecnico .cv-item-sub{color:#555}
.cv--tecnico .cv-item-periodo{font-size:8.2pt;color:#666}
.cv--tecnico .cv-desc{margin-top:.6mm}
.cv--tecnico .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.2mm}
.cv--tecnico .cv-habilidades li{border:.7pt solid #cfcfcf;border-radius:1mm;padding:.2mm 1.8mm;font-size:8.6pt}
.cv--tecnico .cv-resultados{grid-column:2}
.cv--tecnico .cv-idiomas li{margin-bottom:.6mm;justify-content:flex-start;gap:3mm}
.cv--tecnico .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => `<header class="cv-topo">${h.foto(v)}<div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.registro(v)}${h.contatos(v, { semRegistro: true })}</header>
${h.objetivoSo(v, 'Resumo')}
${h.habilidades(v, 'Habilidades técnicas')}
${h.projetos(v)}
${h.experienciaSo(v, 'Experiência')}
${h.resultados(v)}
${h.certificacoes(v)}
${h.formacaoSo(v)}
${h.cursosSo(v, 'Cursos')}
${h.publicacoes(v)}
${h.bolsas(v)}
${h.idiomas(v)}
${h.dica(v)}`,
  });

  registrar({
    id: 'saude', filtros: ['saude'], nome: 'Saúde e serviços regulados', descricao: 'Registro profissional em destaque numa faixa da cor escolhida',
    paraQuem: 'Conselho de classe',
    google: ['Inter:wght@400;500;600;700'],
    css: () => `
.cv--saude{padding:0 0 14mm;font-family:Inter,Arial,sans-serif;font-size:9.4pt;color:#262626}
.cv--saude .cv-topo{background:var(--cv-cor);color:var(--cv-sobre-cor);padding:13mm 17mm 7mm;margin-bottom:5.5mm;display:grid;grid-template-columns:auto 1fr auto;gap:2mm 6mm;align-items:end}
.cv--saude .cv-foto{width:24mm;height:24mm;border:1.6pt solid var(--cv-sobre-cor);grid-row:1/3}
.cv--saude .cv-nome{font-size:25pt;line-height:1.05}
.cv--saude .cv-cargo{font-size:12pt}
.cv--saude .cv-registro{background:#fff;color:var(--cv-cor-texto);padding:1.8mm 3.6mm;font-size:11pt;align-self:center}
.cv--saude .cv-contatos{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.5mm 5mm;font-size:8.6pt;border-top:.6pt solid currentColor;padding-top:2.6mm;margin-top:1mm}
.cv--saude .cv-secao{padding:0 17mm;margin-bottom:4.4mm}
.cv--saude .cv-secao-titulo{font-size:10pt;color:var(--cv-cor-texto);margin-bottom:2.2mm;display:flex;align-items:center;gap:3mm}
.cv--saude .cv-secao-titulo::after{content:"";flex:1;border-top:.6pt solid var(--cv-cor-media)}
.cv--saude .cv-resultado{background:var(--cv-cor-clara);padding:2.6mm 3mm}
.cv--saude .cv-item{margin-bottom:2.8mm}
.cv--saude .cv-item-titulo{font-size:10pt}
.cv--saude .cv-item-sub{color:#555}
.cv--saude .cv-item-periodo{font-size:8.4pt;color:#555}
.cv--saude .cv-desc{margin-top:.8mm}
.cv--saude .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0}
.cv--saude .cv-grade .cv-secao:first-child{padding-right:5mm}.cv--saude .cv-grade .cv-secao:last-child{padding-left:5mm}
.cv--saude .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.2mm 4mm}
.cv--saude .cv-habilidades li::before{content:"• ";color:var(--cv-cor-texto)}
.cv--saude .cv-idiomas{display:flex;flex-wrap:wrap;gap:0 6mm}
.cv--saude .cv-idiomas li{gap:2mm;justify-content:flex-start}
.cv--saude .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => `<header class="cv-topo">${h.foto(v)}<div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.registro(v)}${h.contatos(v, { semRegistro: true, semIcone: true })}</header>
${h.objetivoSo(v, 'Perfil')}
${h.resultados(v)}
${h.experienciaSo(v, 'Experiência')}
${h.formacaoSo(v, 'Formação e especialização')}
${h.certificacoes(v, 'Cursos e certificações')}
${h.cursosSo(v, 'Outros cursos')}
${h.projetos(v)}
${h.publicacoes(v)}
${h.bolsas(v)}
<div class="cv-grade">${h.habilidades(v, 'Competências')}${h.idiomas(v)}</div>
${h.dica(v)}`,
  });

  registrar({
    id: 'academico', filtros: ['educacao'], nome: 'Acadêmico', descricao: 'Formação primeiro, com publicações, bolsas e links do Lattes',
    paraQuem: 'Mestrado, concurso e docência',
    google: ['Inter:wght@400;500;600;700', 'Source+Serif+4:ital,wght@0,400;0,600;1,400'],
    css: () => `
.cv--academico{padding:0;display:grid;grid-template-columns:70mm 1fr;font-family:Inter,Arial,sans-serif;font-size:9.2pt;color:#262626}
.cv--academico .cv-lado{background:var(--cv-cor-clara);padding:14mm 7mm 14mm 10mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cv--academico .cv-principal{padding:14mm 13mm 14mm 9mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cv--academico .cv-foto{width:28mm;height:28mm;margin-bottom:5mm}
.cv--academico .cv-nome{font-family:'Source Serif 4',Georgia,serif;font-size:20pt;font-weight:600;line-height:1.12;color:#111}
.cv--academico .cv-cargo{font-size:10.5pt;font-weight:600;color:var(--cv-cor-texto);margin:1.2mm 0 0;opacity:1}
.cv--academico .cv-registro{margin-top:3mm;background:var(--cv-cor-texto);color:#fff;padding:1.6mm 2.6mm}
.cv--academico .cv-topo{margin-bottom:6mm}
.cv--academico .cv-secao{margin-bottom:4.6mm}
.cv--academico .cv-secao-titulo{font-size:8.2pt;letter-spacing:1.1pt;text-transform:uppercase;color:var(--cv-cor-texto);margin-bottom:2mm}
.cv--academico .cv-principal .cv-secao-titulo{padding-bottom:.8mm;border-bottom:.6pt solid var(--cv-cor-media)}
.cv--academico .cv-contato{flex-direction:column;gap:0;margin-bottom:1.8mm;font-size:8.4pt}
.cv--academico .cv-contato-rotulo{font-size:6.8pt;letter-spacing:.6pt;text-transform:uppercase;color:#666}
.cv--academico .cv-lado .cv-habilidades li{padding:.7mm 0;border-bottom:.5pt solid var(--cv-cor-media)}
.cv--academico .cv-lado .cv-item{margin-bottom:2mm}
.cv--academico .cv-lado .cv-item-topo{display:block}
.cv--academico .cv-lado .cv-item-periodo{font-size:8pt;color:#555}
.cv--academico .cv-lado .cv-grupo-nome{display:block}
.cv--academico .cv-lado .cv-grupo-nome::after{content:""}
.cv--academico .cv-idiomas li{display:block;margin-bottom:1.2mm}
.cv--academico .cv-idioma-nome{display:block;font-weight:600}
.cv--academico .cv-idioma-nivel{color:#555}
.cv--academico .cv-objetivo{font-family:'Source Serif 4',Georgia,serif;font-size:10.2pt}
.cv--academico .cv-item{margin-bottom:2.8mm}
.cv--academico .cv-item-titulo{font-size:9.8pt}
.cv--academico .cv-item-sub{color:#555}
.cv--academico .cv-item-periodo{font-size:8.2pt;color:#555}
.cv--academico .cv-desc{margin-top:.6mm}
.cv--academico .cv-publicacoes{font-family:'Source Serif 4',Georgia,serif;font-size:9.4pt}
@media print{.cv--academico::before{content:"";position:fixed;left:0;top:0;bottom:0;width:70mm;background:var(--cv-cor-clara);z-index:0}
.cv--academico .cv-lado,.cv--academico .cv-principal{position:relative;z-index:1}}
`,
    html: (v, h) => `<aside class="cv-lado">
    <div class="cv-topo">${h.foto(v)}<h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${h.registro(v)}</div>
    ${h.secao('Contato', h.contatos(v, { rotulos: true, semIcone: true, semRegistro: true }))}
    ${h.bolsas(v, 'Bolsas e financiamentos')}
    ${h.habilidades(v, 'Técnicas')}
    ${h.certificacoes(v)}
    ${h.idiomas(v)}
  </aside>
  <main class="cv-principal">
    ${h.objetivoSo(v, 'Áreas de interesse')}
    ${h.formacaoSo(v, 'Formação acadêmica')}
    ${h.publicacoes(v, 'Publicações e apresentações')}
    ${h.experienciaSo(v, 'Docência e experiência')}
    ${h.resultados(v)}
    ${h.projetos(v, 'Projetos de pesquisa')}
    ${h.cursosSo(v, 'Cursos')}
    ${h.dica(v)}
  </main>`,
  });

  registrar({
    id: 'criativo', filtros: ['criacao'], nome: 'Criativo', descricao: 'Nome grande, trabalhos selecionados em destaque e uma cor de apoio',
    paraQuem: 'Design, marketing e comunicação',
    google: ['DM+Serif+Display:ital@0;1', 'DM+Sans:wght@400;500;700'],
    css: () => `
.cv--criativo{padding:15mm 16mm 14mm;font-family:'DM Sans',Inter,Arial,sans-serif;font-size:9.4pt;line-height:1.45;color:#232323}
.cv--criativo::before{content:"";position:absolute;left:0;top:0;width:10mm;height:62mm;background:var(--cv-cor)}
.cv--criativo .cv-topo{display:grid;grid-template-columns:1fr auto;gap:2mm 8mm;align-items:end;margin-bottom:6mm}
.cv--criativo .cv-nome{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:38pt;line-height:.98;letter-spacing:-.6pt;color:#111}
.cv--criativo .cv-cargo{font-family:'DM Serif Display',Georgia,serif;font-style:italic;font-size:15pt;color:var(--cv-cor-texto);margin-top:1.4mm;opacity:1}
.cv--criativo .cv-foto{width:30mm;height:30mm;border-radius:2mm}
.cv--criativo .cv-registro{color:var(--cv-cor-texto)}
.cv--criativo .cv-contatos{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.5mm 5mm;font-size:8.6pt;color:#444;padding-top:2.6mm;border-top:1.4pt solid #111}
.cv--criativo .cv-ic{color:var(--cv-cor-texto)}
.cv--criativo{counter-reset:secao}
.cv--criativo .cv-secao{margin-bottom:4.6mm}
.cv--criativo .cv-secao-titulo{counter-increment:secao;font-size:8.2pt;letter-spacing:1.4pt;text-transform:uppercase;color:#111;margin-bottom:2.4mm;display:flex;gap:2.6mm;align-items:baseline}
.cv--criativo .cv-secao-titulo::before{content:counter(secao,decimal-leading-zero);font-family:'DM Serif Display',Georgia,serif;font-size:13pt;letter-spacing:0;color:var(--cv-cor-texto)}
.cv--criativo .cv-objetivo{font-size:10.8pt;line-height:1.5;max-width:150mm}
.cv--criativo .cv-secao--projetos{}
.cv--criativo .cv-projetos-grade,.cv--criativo .cv-secao--projetos{display:grid;grid-template-columns:1fr 1fr;gap:3mm 5mm}
.cv--criativo .cv-secao--projetos .cv-secao-titulo{grid-column:1/-1;margin-bottom:0}
.cv--criativo .cv-projeto{border-left:2.2pt solid var(--cv-cor);padding-left:3mm;margin:0}
.cv--criativo .cv-projeto .cv-item-topo{display:block}
.cv--criativo .cv-projeto .cv-item-titulo{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:13pt;line-height:1.15}
.cv--criativo .cv-projeto .cv-item-periodo{font-size:7.8pt;letter-spacing:.6pt;text-transform:uppercase;color:var(--cv-cor-texto)}
.cv--criativo .cv-link{color:var(--cv-cor-texto);opacity:1}
.cv--criativo .cv-resultado-num{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:20pt}
.cv--criativo .cv-item{margin-bottom:2.8mm}
.cv--criativo .cv-item-titulo{font-size:10pt}
.cv--criativo .cv-item-sub{color:#555}
.cv--criativo .cv-item-periodo{font-size:8.4pt;color:#555}
.cv--criativo .cv-desc{margin-top:.6mm}
.cv--criativo .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--criativo .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.4mm}
.cv--criativo .cv-habilidades li{background:var(--cv-cor-clara);padding:.4mm 2.2mm;border-radius:4mm;font-weight:500}
.cv--criativo .cv-idiomas li{margin-bottom:.8mm}
.cv--criativo .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => `<header class="cv-topo"><div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.foto(v) || h.registro(v)}${h.contatos(v)}</header>
${h.objetivoSo(v, 'Sobre')}
${h.projetos(v, 'Trabalhos selecionados')}
${h.resultados(v)}
${h.experienciaSo(v, 'Experiência')}
<div class="cv-grade">${h.habilidades(v, 'Ferramentas')}${h.formacaoSo(v)}${h.idiomas(v)}${h.cursosSo(v, 'Cursos')}${h.certificacoes(v)}${h.bolsas(v)}${h.publicacoes(v)}</div>
${h.dica(v)}`,
  });

  registrar({
    id: 'operacional', filtros: ['industria'], nome: 'Operacional', descricao: 'Disponibilidade, NRs e máquinas em destaque, em letra firme e fácil de ler',
    paraQuem: 'Indústria, logística e obra',
    google: ['Barlow:wght@400;500;600;700', 'Barlow+Condensed:wght@600;700'],
    css: () => `
.cv--operacional{padding:14mm 15mm;font-family:Barlow,Arial,sans-serif;font-size:10pt;line-height:1.42;color:#1f1f1f}
.cv--operacional .cv-topo{display:flex;gap:5mm;align-items:center;margin-bottom:4mm}
.cv--operacional .cv-foto{width:24mm;height:24mm;flex:none}
.cv--operacional .cv-nome{font-family:'Barlow Condensed',Arial Narrow,sans-serif;font-size:28pt;line-height:1;text-transform:uppercase;letter-spacing:.4pt;color:#111}
.cv--operacional .cv-cargo{font-size:12.5pt;font-weight:600;color:var(--cv-cor-texto);margin-top:1mm;opacity:1}
.cv--operacional .cv-faixa{border:1.2pt solid #1f1f1f;margin-bottom:5mm}
.cv--operacional .cv-faixa .cv-contatos{display:flex;flex-wrap:wrap}
.cv--operacional .cv-faixa .cv-contato{flex:1 1 38mm}
.cv--operacional .cv-faixa .cv-contato{flex-direction:column;align-items:flex-start;gap:0;padding:2mm 3mm;border-right:.8pt solid #1f1f1f;font-weight:600;font-size:9.4pt}
.cv--operacional .cv-faixa .cv-contato:last-child{border-right:0}
.cv--operacional .cv-faixa .cv-contato--disponibilidade{background:var(--cv-cor);color:var(--cv-sobre-cor);flex-basis:100%;border-right:0;border-bottom:1.2pt solid #1f1f1f;font-size:10.5pt;order:-1}
.cv--operacional .cv-contato-rotulo{font-size:7pt;letter-spacing:.8pt;text-transform:uppercase;font-weight:500;opacity:.8}
.cv--operacional .cv-secao{margin-bottom:4.2mm}
.cv--operacional .cv-secao-titulo{font-family:'Barlow Condensed',Arial Narrow,sans-serif;font-size:12.5pt;text-transform:uppercase;letter-spacing:.8pt;color:#111;border-left:2.4mm solid var(--cv-cor);padding-left:2.4mm;margin-bottom:2.2mm;line-height:1.1}
.cv--operacional .cv-checklist{display:grid;grid-template-columns:1fr 1fr;gap:1.2mm 6mm}
.cv--operacional .cv-checklist li{display:grid;grid-template-columns:4.6mm 1fr;gap:1.6mm;align-items:start}
.cv--operacional .cv-checklist li::before{content:"✓";display:grid;place-items:center;width:4.2mm;height:4.2mm;background:var(--cv-cor);color:var(--cv-sobre-cor);font-size:7pt;font-weight:700;margin-top:.5mm}
.cv--operacional .cv-checklist b{font-weight:600}
.cv--operacional .cv-checklist small{display:block;color:#555;font-size:8.6pt}
.cv--operacional .cv-item{margin-bottom:3mm}
.cv--operacional .cv-item-titulo{font-size:11pt;font-weight:700}
.cv--operacional .cv-item-sub{font-weight:500;color:#444}
.cv--operacional .cv-item-periodo{font-weight:600;font-size:9pt;color:#333}
.cv--operacional .cv-desc{margin-top:.8mm}
.cv--operacional .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--operacional .cv-idiomas li{gap:3mm;justify-content:flex-start}
`,
    html: (v, h) => {
      // NRs, cursos e certificações viram uma lista de "pode fazer" com ✓.
      const check = [...v.certificacoes, ...v.cursos].map((c) => `<li><span><b>${c.titulo}</b>${c.sub ? `<small>${c.sub}</small>` : ''}</span></li>`).join('');
      const habs = v.grupos.length ? v.grupos.flatMap((g) => g.itens) : v.habilidades;
      return `<header class="cv-topo">${h.foto(v)}<div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div></header>
<div class="cv-faixa">${h.contatos(v, { rotulos: true, semIcone: true })}</div>
${h.objetivoSo(v)}
${check ? h.secao('Cursos, NRs e certificações', `<ul class="cv-checklist">${check}</ul>`, 'cv-secao--cursos') : ''}
${h.experienciaSo(v, 'Experiência')}
${h.pausa(v)}
${h.resultados(v)}
${habs.length ? h.secao('Máquinas e habilidades', `<ul class="cv-checklist">${habs.map((x) => `<li><span>${x}</span></li>`).join('')}</ul>`, 'cv-secao--habilidades') : ''}
<div class="cv-grade">${h.formacaoSo(v, 'Escolaridade')}${h.idiomas(v)}</div>
${h.projetos(v)}${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'comercio', filtros: ['comercio'], nome: 'Comércio e atendimento', descricao: 'Metas batidas em destaque, disponibilidade de horário e um visual simpático',
    paraQuem: 'Vendas, loja e atendimento',
    google: ['Manrope:wght@400;500;600;700;800'],
    css: () => `
.cv--comercio{padding:14mm 15mm;font-family:Manrope,Arial,sans-serif;font-size:9.5pt;line-height:1.48;color:#222}
.cv--comercio .cv-topo{padding-bottom:4mm;margin-bottom:4.5mm;border-bottom:1pt solid #e4e4e4}
.cv--comercio .cv-topo-linha{display:flex;gap:5mm;align-items:center;margin-bottom:2mm}
.cv--comercio .cv-topo-nome{flex:1}
.cv--comercio .cv-foto{width:24mm;height:24mm;border-radius:50%;flex:none}
.cv--comercio .cv-nome{font-size:24pt;font-weight:800;letter-spacing:-.5pt;line-height:1.05;color:#151515}
.cv--comercio .cv-cargo{display:inline-block;font-weight:700;font-size:11pt;color:var(--cv-cor-texto);background:linear-gradient(transparent 62%,var(--cv-cor-clara) 62%);opacity:1;margin-top:1mm}
.cv--comercio .cv-selo{flex:none;max-width:56mm;background:var(--cv-cor);color:var(--cv-sobre-cor);border-radius:3mm;padding:2.4mm 3.4mm;font-weight:700;font-size:9.4pt;line-height:1.3}
.cv--comercio .cv-selo span{display:block;font-size:6.8pt;letter-spacing:.8pt;text-transform:uppercase;font-weight:600;opacity:.85}
.cv--comercio .cv-contatos{display:flex;flex-wrap:wrap;gap:.6mm 5mm;font-size:8.8pt;color:#444}
.cv--comercio .cv-ic{color:var(--cv-cor-texto)}
.cv--comercio .cv-secao{margin-bottom:4.4mm}
.cv--comercio .cv-secao-titulo{font-size:10.5pt;font-weight:800;color:#151515;margin-bottom:2.2mm;display:flex;align-items:center;gap:2.4mm}
.cv--comercio .cv-secao-titulo::before{content:"";width:2.6mm;height:2.6mm;border-radius:50%;background:var(--cv-cor)}
.cv--comercio .cv-resultado{background:var(--cv-cor-clara);border-radius:3mm;padding:3mm 3.4mm}
.cv--comercio .cv-resultado-num{font-weight:800;font-size:19pt}
.cv--comercio .cv-item{margin-bottom:3mm}
.cv--comercio .cv-item-titulo{font-size:10.4pt;font-weight:700}
.cv--comercio .cv-item-sub{color:#555;font-weight:500}
.cv--comercio .cv-item-periodo{font-size:8.6pt;color:#555;font-weight:600}
.cv--comercio .cv-desc{margin-top:.8mm}
.cv--comercio .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.6mm}
.cv--comercio .cv-habilidades li{border:1pt solid var(--cv-cor-media);border-radius:5mm;padding:.5mm 2.6mm;font-weight:600;font-size:8.8pt}
.cv--comercio .cv-grupo-nome{color:var(--cv-cor-texto)}
.cv--comercio .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--comercio .cv-idiomas li{gap:3mm;justify-content:flex-start}
.cv--comercio .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => `<header class="cv-topo"><div class="cv-topo-linha">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${v.disponibilidade ? `<p class="cv-selo"><span>Disponibilidade</span>${v.disponibilidade}</p>` : ''}</div>${h.contatos(v, { semDisponibilidade: true })}</header>
${h.objetivoSo(v, 'Sobre mim')}
${h.resultados(v, 'Resultados e metas')}
${h.experienciaSo(v, 'Experiência')}
${h.pausa(v)}
${h.habilidades(v, 'O que eu faço bem')}
<div class="cv-grade">${h.cursosSo(v, 'Cursos')}${h.certificacoes(v)}${h.formacaoSo(v)}${h.idiomas(v)}</div>
${h.projetos(v)}${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}`,
  });

  registrar({
    id: 'retorno', filtros: ['voltando'], nome: 'Volta ao mercado', descricao: 'A pausa na carreira entra na linha do tempo, sem constrangimento, e os cursos recentes vêm antes',
    paraQuem: 'Quem ficou um tempo fora',
    google: ['Lora:ital,wght@0,500;0,600;1,500', 'Nunito+Sans:wght@400;600;700'],
    css: () => `
.cv--retorno{padding:15mm 17mm;font-family:'Nunito Sans',Arial,sans-serif;font-size:9.6pt;line-height:1.5;color:#2a2a2a}
.cv--retorno .cv-topo{display:grid;grid-template-columns:1fr auto;gap:1mm 6mm;align-items:end;padding-bottom:4mm;margin-bottom:5mm;border-bottom:.8pt solid var(--cv-cor-media)}
.cv--retorno .cv-foto{width:24mm;height:24mm;border-radius:50%;grid-row:1/3;grid-column:2}
.cv--retorno .cv-nome{font-family:Lora,Georgia,serif;font-weight:600;font-size:25pt;line-height:1.1;color:#1d1d1d}
.cv--retorno .cv-cargo{font-family:Lora,Georgia,serif;font-style:italic;font-weight:500;font-size:12pt;color:var(--cv-cor-texto);opacity:1}
.cv--retorno .cv-contatos{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.6mm 5mm;font-size:8.8pt;color:#444;margin-top:2mm}
.cv--retorno .cv-ic{color:var(--cv-cor-texto)}
.cv--retorno .cv-secao{margin-bottom:4.6mm}
.cv--retorno .cv-secao-titulo{font-family:Lora,Georgia,serif;font-weight:600;font-size:12pt;color:var(--cv-cor-texto);margin-bottom:2.4mm}
.cv--retorno .cv-objetivo{font-size:10.6pt}
.cv--retorno .cv-linha{position:relative;padding-left:6mm}
.cv--retorno .cv-linha::before{content:"";position:absolute;left:1.3mm;top:1.5mm;bottom:2mm;width:.8pt;background:var(--cv-cor-media)}
.cv--retorno .cv-linha .cv-item{position:relative;margin-bottom:3.2mm}
.cv--retorno .cv-linha .cv-item::before{content:"";position:absolute;left:-6mm;top:1.2mm;width:2.6mm;height:2.6mm;border-radius:50%;background:var(--cv-cor)}
.cv--retorno .cv-linha .cv-pausa::before{background:#fff;border:1.2pt solid var(--cv-cor)}
.cv--retorno .cv-pausa{background:var(--cv-cor-clara);padding:2.2mm 3mm;border-radius:1.5mm}
.cv--retorno .cv-pausa .cv-item-titulo{font-style:italic}
.cv--retorno .cv-item-titulo{font-size:10.4pt;font-weight:700}
.cv--retorno .cv-item-sub{color:#555}
.cv--retorno .cv-item-periodo{font-size:8.6pt;color:#555}
.cv--retorno .cv-desc{margin-top:.8mm}
.cv--retorno .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--retorno .cv-habilidades{display:flex;flex-wrap:wrap;gap:1mm 0}
.cv--retorno .cv-habilidades li:not(:last-child)::after{content:"·";margin:0 2mm;color:#999}
.cv--retorno .cv-idiomas li{gap:3mm;justify-content:flex-start}
.cv--retorno .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => {
      // A pausa entra na linha do tempo: antes dos trabalhos já encerrados (ou depois do atual).
      const exps = v.experiencias.map((e) => ({ ...e }));
      const pausa = v.pausa ? `<div class="cv-item cv-pausa"><div class="cv-item-topo"><div class="cv-item-cabeca"><h3 class="cv-item-titulo">Pausa na carreira</h3></div>${v.pausa.periodo ? `<div class="cv-item-periodo">${v.pausa.periodo}</div>` : ''}</div>${v.pausa.texto ? `<div class="cv-desc">${v.pausa.texto}</div>` : ''}</div>` : '';
      const atuais = exps.filter((e) => /atual/.test(e.periodo || ''));
      const resto = exps.filter((e) => !/atual/.test(e.periodo || ''));
      const linha = h.itens(atuais) + pausa + h.itens(resto);
      return `<header class="cv-topo"><div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.foto(v)}${h.contatos(v)}</header>
${h.objetivoSo(v, 'O que busco agora')}
${h.cursosSo(v, 'Atualização recente')}
${h.certificacoes(v)}
${linha ? h.secao('Trajetória', `<div class="cv-linha">${linha}</div>`, 'cv-secao--experiencia') : ''}
${h.resultados(v)}
<div class="cv-grade">${h.habilidades(v)}${h.formacaoSo(v)}${h.idiomas(v)}</div>
${h.projetos(v)}${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'transicao', filtros: ['mudando'], nome: 'Mudança de área', descricao: 'O que você leva para a nova área vem antes do histórico, com projetos e cursos da área nova',
    paraQuem: 'Quem está mudando de profissão',
    google: ['IBM+Plex+Sans:wght@400;500;600;700'],
    css: () => `
.cv--transicao{padding:14mm 16mm;font-family:'IBM Plex Sans',Arial,sans-serif;font-size:9.4pt;line-height:1.46;color:#222}
.cv--transicao .cv-topo{display:flex;gap:5mm;align-items:center;margin-bottom:4mm}
.cv--transicao .cv-foto{width:22mm;height:22mm;flex:none}
.cv--transicao .cv-nome{font-size:23pt;font-weight:700;letter-spacing:-.3pt;line-height:1.05;color:#141414}
.cv--transicao .cv-rumo{display:flex;flex-wrap:wrap;align-items:center;gap:2mm;font-size:11pt;margin-top:1mm}
.cv--transicao .cv-rumo-de{color:#666;text-decoration:line-through;text-decoration-color:#bbb}
.cv--transicao .cv-rumo-seta{color:var(--cv-cor-texto);font-weight:700}
.cv--transicao .cv-rumo-para{font-weight:700;color:var(--cv-cor-texto)}
.cv--transicao .cv-contatos{display:flex;flex-wrap:wrap;gap:.6mm 5mm;font-size:8.6pt;color:#444;margin-top:1.4mm}
.cv--transicao .cv-ic{color:var(--cv-cor-texto)}
.cv--transicao .cv-secao{margin-bottom:4.2mm}
.cv--transicao .cv-secao-titulo{font-size:8.4pt;font-weight:600;letter-spacing:1.1pt;text-transform:uppercase;color:var(--cv-cor-texto);margin-bottom:2mm;padding-bottom:.8mm;border-bottom:.6pt solid #ddd}
.cv--transicao .cv-leva{background:var(--cv-cor-clara);border-left:1.6mm solid var(--cv-cor);padding:3mm 4mm}
.cv--transicao .cv-leva .cv-secao-titulo{border-bottom:0;padding-bottom:0}
.cv--transicao .cv-grupo-nome{color:var(--cv-cor-texto)}
.cv--transicao .cv-leva .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.2mm 4mm}
.cv--transicao .cv-leva .cv-habilidades li::before{content:"→ ";color:var(--cv-cor-texto)}
.cv--transicao .cv-item{margin-bottom:2.8mm}
.cv--transicao .cv-item-titulo{font-size:10pt;font-weight:600}
.cv--transicao .cv-item-sub{color:#555}
.cv--transicao .cv-item-periodo{font-size:8.4pt;color:#666}
.cv--transicao .cv-desc{margin-top:.6mm}
.cv--transicao .cv-link{color:var(--cv-cor-texto);opacity:1}
.cv--transicao .cv-trajetoria .cv-item{margin-bottom:2mm}
.cv--transicao .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--transicao .cv-idiomas li{gap:3mm;justify-content:flex-start}
`,
    html: (v, h) => {
      const de = v.experiencias[0] ? v.experiencias[0].titulo : '';
      const rumo = v.cargo ? `<p class="cv-rumo">${de ? `<span class="cv-rumo-de">${de}</span><span class="cv-rumo-seta" aria-hidden="true">→</span>` : ''}<span class="cv-rumo-para">${v.cargo}</span></p>` : '';
      const leva = h.habilidades(v, 'O que levo para a nova área');
      return `<header class="cv-topo">${h.foto(v)}<div><h1 class="cv-nome">${v.nome}</h1>${rumo}${h.contatos(v)}</div></header>
${h.objetivoSo(v, 'Por que esta mudança')}
${leva ? `<div class="cv-leva">${leva}</div>` : ''}
${h.projetos(v, 'Projetos na nova área')}
${h.cursosSo(v, 'Formação para a nova área')}
${h.certificacoes(v)}
${h.resultados(v)}
${v.experiencias.length ? `<div class="cv-trajetoria">${h.experienciaSo(v, 'Trajetória até aqui')}</div>` : ''}
${h.pausa(v)}
<div class="cv-grade">${h.formacaoSo(v)}${h.idiomas(v)}</div>
${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'estagio', filtros: ['primeiro-emprego'], nome: 'Estágio e trainee', descricao: 'Curso, semestre e previsão de formatura logo no topo, com atividades e projetos da faculdade',
    paraQuem: 'Estudantes',
    google: ['Outfit:wght@400;500;600;700'],
    css: () => `
.cv--estagio{padding:14mm 15mm;font-family:Outfit,Arial,sans-serif;font-size:9.6pt;line-height:1.46;color:#222}
.cv--estagio .cv-topo{display:grid;grid-template-columns:1fr auto;gap:2mm 6mm;align-items:start;margin-bottom:4mm}
.cv--estagio .cv-foto{width:26mm;height:26mm;border-radius:3mm;grid-row:1/3;grid-column:2}
.cv--estagio .cv-nome{font-size:25pt;font-weight:700;letter-spacing:-.4pt;line-height:1.05;color:#141414}
.cv--estagio .cv-cargo{font-size:11.5pt;color:#555;opacity:1;margin-top:.6mm}
.cv--estagio .cv-contatos{grid-column:1;display:flex;flex-wrap:wrap;gap:.6mm 5mm;font-size:8.8pt;color:#444}
.cv--estagio .cv-ic{color:var(--cv-cor-texto)}
.cv--estagio .cv-curso{display:grid;grid-template-columns:1fr auto;gap:1mm 6mm;align-items:center;background:var(--cv-cor);color:var(--cv-sobre-cor);border-radius:3mm;padding:3.6mm 5mm;margin-bottom:5mm}
.cv--estagio .cv-curso-rotulo{grid-column:1/-1;font-size:7pt;letter-spacing:1pt;text-transform:uppercase;opacity:.85}
.cv--estagio .cv-curso-nome{font-size:14pt;font-weight:700;line-height:1.15}
.cv--estagio .cv-curso-escola{font-size:9.6pt;opacity:.92}
.cv--estagio .cv-curso-quando{grid-row:2/4;grid-column:2;text-align:right;font-weight:600;font-size:10pt;max-width:55mm}
.cv--estagio .cv-secao{margin-bottom:4.2mm}
.cv--estagio .cv-secao-titulo{font-size:10.5pt;font-weight:700;color:var(--cv-cor-texto);margin-bottom:2mm}
.cv--estagio .cv-item{margin-bottom:2.8mm}
.cv--estagio .cv-item-titulo{font-size:10.2pt;font-weight:600}
.cv--estagio .cv-item-sub{color:#555}
.cv--estagio .cv-item-periodo{font-size:8.6pt;color:#666}
.cv--estagio .cv-desc{margin-top:.6mm}
.cv--estagio .cv-link{color:var(--cv-cor-texto);opacity:1}
.cv--estagio .cv-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
.cv--estagio .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.4mm}
.cv--estagio .cv-habilidades li{background:var(--cv-cor-clara);border-radius:4mm;padding:.4mm 2.4mm;font-weight:500}
.cv--estagio .cv-idiomas li{gap:3mm;justify-content:flex-start}
.cv--estagio .cv-idioma-nivel{color:#555}
`,
    html: (v, h) => {
      // O curso que a pessoa está fazendo vira o cartão do topo; as outras formações vão para baixo.
      const i = v.formacoes.findIndex((f) => f.atual);
      const atual = i >= 0 ? v.formacoes[i] : null;
      const outras = { ...v, formacoes: v.formacoes.filter((_, k) => k !== i) };
      const cartao = atual ? `<section class="cv-curso cv-secao--formacao"><span class="cv-curso-rotulo">Cursando</span><span class="cv-curso-nome">${atual.titulo}</span><span class="cv-curso-escola">${atual.sub}</span><span class="cv-curso-quando">${atual.andamento || atual.periodo}</span></section>` : '';
      return `<header class="cv-topo"><div><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.foto(v)}${h.contatos(v)}</header>
${cartao}
${h.objetivoSo(v)}
${h.experienciaSo(v, 'Experiência e atividades')}
${h.projetos(v, 'Projetos da faculdade')}
${h.resultados(v)}
${h.cursosSo(v, 'Cursos')}
${h.certificacoes(v)}
<div class="cv-grade">${h.habilidades(v)}${h.idiomas(v)}</div>
${h.formacaoSo(outras, atual ? 'Outras formações' : 'Formação')}
${h.pausa(v)}${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'educacao', filtros: ['educacao'], nome: 'Sala de aula', descricao: 'Margem de caderno, formação para lecionar primeiro e disciplinas e níveis numa tabela',
    paraQuem: 'Professores e educadores',
    google: ['Fraunces:wght@600;700', 'Nunito:wght@400;600;700'],
    css: () => `
.cv--educacao{padding:14mm 15mm 14mm 34mm;font-family:Nunito,Arial,sans-serif;font-size:9.6pt;line-height:1.5;color:#26282c}
.cv--educacao::before{content:"";position:absolute;top:0;bottom:0;left:25mm;width:.9pt;background:var(--cv-cor)}
.cv--educacao .cv-topo{display:flex;gap:6mm;align-items:center;margin-bottom:6mm}
.cv--educacao .cv-foto{width:24mm;height:24mm}
.cv--educacao .cv-topo-texto{flex:1;min-width:0}
.cv--educacao .cv-nome{font-family:Fraunces,Georgia,serif;font-size:26pt;font-weight:700;line-height:1.05;color:#1d1f23}
.cv--educacao .cv-cargo{font-size:11.5pt;color:var(--cv-cor-texto);opacity:1;font-weight:600}
.cv--educacao .cv-contatos{display:flex;flex-wrap:wrap;gap:.8mm 5mm;margin-top:2.4mm;font-size:8.8pt;color:#4a4d52}
.cv--educacao .cv-ic{color:var(--cv-cor-texto)}
.cv--educacao .cv-secao{margin-bottom:4.6mm;position:relative}
.cv--educacao .cv-secao-titulo{font-family:Fraunces,Georgia,serif;font-size:12.5pt;font-weight:600;color:#1d1f23;margin-bottom:2mm;position:relative}
.cv--educacao .cv-secao-titulo::before{content:"";position:absolute;left:-10.4mm;top:.45em;width:2.6mm;height:2.6mm;border-radius:50%;background:#fff;border:1.2pt solid var(--cv-cor)}
.cv--educacao .cv-item{margin-bottom:2.8mm}
.cv--educacao .cv-item-titulo{font-size:10.2pt;font-weight:700}
.cv--educacao .cv-item-sub{color:#555a60}
.cv--educacao .cv-item-periodo{font-size:8.6pt;color:#6a6e74}
.cv--educacao .cv-desc{margin-top:.6mm}
.cv--educacao .cv-grade>.cv-secao:not(:first-child) .cv-secao-titulo::before{display:none}
.cv--educacao .cv-tabela{width:100%;border-collapse:collapse}
.cv--educacao .cv-tabela th{text-align:left;font-weight:700;width:34mm;padding:1.4mm 4mm 1.4mm 0;vertical-align:top;color:var(--cv-cor-texto)}
.cv--educacao .cv-tabela td{padding:1.4mm 0}
.cv--educacao .cv-tabela tr+tr th,.cv--educacao .cv-tabela tr+tr td{border-top:.6pt solid #e2e3e6}
.cv--educacao .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.2mm 4mm}
.cv--educacao .cv-habilidades li::before{content:"✎ ";color:var(--cv-cor-texto)}
.cv--educacao .cv-grade{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:0 8mm}
.cv--educacao .cv-idiomas li{gap:3mm}
.cv--educacao .cv-idioma-nivel{color:#5a5e64}
`,
    html: (v, h) => {
      // Habilidades em grupos ("Disciplinas: …", "Níveis: …") viram uma tabela; sem grupos, uma lista simples.
      const tabela = v.grupos.length ? h.secao('Disciplinas e níveis', `<table class="cv-tabela"><tbody>${v.grupos.map((g) => `<tr><th scope="row">${g.nome}</th><td>${g.itens.join(', ')}</td></tr>`).join('')}</tbody></table>`, 'cv-secao--habilidades') : h.habilidades(v, 'O que trago para a sala');
      return `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-texto"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${h.contatos(v)}</div></header>
${h.objetivoSo(v, 'Apresentação')}
${h.formacaoSo(v, 'Formação')}
${h.experienciaSo(v, 'Onde lecionei')}
${h.pausa(v)}
${tabela}
${h.projetos(v, 'Projetos com as turmas')}${h.resultados(v)}
<div class="cv-grade">${h.cursosSo(v, 'Formação continuada')}${h.idiomas(v)}</div>
${h.certificacoes(v)}${h.publicacoes(v)}${h.bolsas(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'juridico', filtros: ['saude'], nome: 'Jurídico', descricao: 'Sóbrio e serifado, com a inscrição na OAB sob o nome e as áreas de atuação numa linha',
    paraQuem: 'Advocacia e área jurídica',
    google: ['Spectral:ital,wght@0,400;0,500;0,600;1,400'],
    css: () => `
.cv--juridico{padding:16mm 19mm;font-family:Spectral,Georgia,serif;font-size:10pt;line-height:1.5;color:#1f1f1f}
.cv--juridico .cv-topo{text-align:center;padding-bottom:4mm;border-bottom:3.2pt double #1f1f1f;margin-bottom:6mm}
.cv--juridico .cv-foto{width:24mm;height:24mm;margin:0 auto 3mm}
.cv--juridico .cv-nome{font-size:21pt;font-weight:500;letter-spacing:1pt;text-transform:uppercase;line-height:1.15}
.cv--juridico .cv-cargo{font-style:italic;font-size:11.5pt;margin-top:1mm;opacity:1;color:#444}
.cv--juridico .cv-oab{display:inline-block;margin-top:2.4mm;padding:.6mm 3.4mm;border:.6pt solid var(--cv-cor-texto);color:var(--cv-cor-texto);font-size:9pt;letter-spacing:1.4pt;text-transform:uppercase;font-weight:600}
.cv--juridico .cv-contatos{display:flex;flex-wrap:wrap;justify-content:center;gap:.6mm 0;margin-top:2.6mm;font-size:9pt;color:#444}
.cv--juridico .cv-contato+.cv-contato::before{content:"·";margin:0 2.6mm;color:#999}
.cv--juridico .cv-secao{margin-bottom:5mm}
.cv--juridico .cv-secao-titulo{display:flex;align-items:center;gap:4mm;font-size:9.4pt;font-weight:600;letter-spacing:2.4pt;text-transform:uppercase;color:var(--cv-cor-texto);margin-bottom:2.6mm}
.cv--juridico .cv-secao-titulo::before,.cv--juridico .cv-secao-titulo::after{content:"";flex:1;height:.5pt;background:#bdbdbd}
.cv--juridico .cv-item{margin-bottom:3mm}
.cv--juridico .cv-item-titulo{font-size:10.6pt;font-weight:600}
.cv--juridico .cv-item-sub{font-style:italic;color:#444}
.cv--juridico .cv-item-periodo{font-size:9pt;color:#555}
.cv--juridico .cv-desc{margin-top:.6mm;text-align:justify;hyphens:auto}
.cv--juridico .cv-objetivo{text-align:center;font-style:italic;max-width:150mm;margin:0 auto}
.cv--juridico .cv-areas{text-align:center;line-height:1.7}
.cv--juridico .cv-areas span+span::before{content:"◆";font-size:5pt;vertical-align:.35em;margin:0 2.4mm;color:var(--cv-cor-texto)}
.cv--juridico .cv-grupo-nome{font-weight:600}
.cv--juridico .cv-grade{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 10mm}
.cv--juridico .cv-idiomas li{gap:3mm}
.cv--juridico .cv-idioma-nivel{font-style:italic;color:#555}
`,
    html: (v, h) => {
      const areas = !v.grupos.length && v.habilidades.length ? h.secao('Áreas de atuação', `<p class="cv-areas">${v.habilidades.map((x) => `<span>${x}</span>`).join('')}</p>`, 'cv-secao--habilidades') : h.habilidades(v, 'Áreas de atuação');
      return `<header class="cv-topo">${h.foto(v)}<h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${v.registro ? `<p class="cv-oab cv-registro-valor">${v.registro}</p>` : ''}${h.contatos(v, { semRegistro: true, semIcone: true })}</header>
${h.objetivoSo(v, 'Perfil')}
${areas}
${h.experienciaSo(v, 'Experiência profissional')}
${h.pausa(v)}${h.resultados(v)}
${h.formacaoSo(v, 'Formação acadêmica')}
${h.publicacoes(v, 'Publicações e artigos')}
${h.cursosSo(v, 'Cursos e eventos')}
${h.certificacoes(v)}${h.bolsas(v)}${h.projetos(v)}
${h.idiomas(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'gastronomia', filtros: ['comercio'], nome: 'Cardápio', descricao: 'Jeito de cardápio: casas e períodos ligados por pontilhado, especialidades em duas colunas',
    paraQuem: 'Cozinha, confeitaria, salão e bar',
    google: ['Playfair+Display:ital,wght@0,500;0,700;1,500', 'Josefin+Sans:wght@400;600;700'],
    css: () => `
.cv--gastronomia{padding:15mm 18mm;font-family:'Josefin Sans',Arial,sans-serif;font-size:9.8pt;line-height:1.5;color:#2a2622}
.cv--gastronomia .cv-topo{text-align:center;margin-bottom:6mm}
.cv--gastronomia .cv-foto{width:26mm;height:26mm;margin:0 auto 3mm;border:1.4pt solid var(--cv-cor)}
.cv--gastronomia .cv-cargo{font-size:9pt;letter-spacing:3pt;text-transform:uppercase;font-weight:600;color:var(--cv-cor-texto);opacity:1;margin:0 0 1.2mm}
.cv--gastronomia .cv-nome{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:500;font-size:30pt;line-height:1.05}
.cv--gastronomia .cv-enfeite{display:flex;align-items:center;justify-content:center;gap:3mm;margin:3mm auto 0;width:70mm;color:var(--cv-cor-texto)}
.cv--gastronomia .cv-enfeite::before,.cv--gastronomia .cv-enfeite::after{content:"";flex:1;height:.6pt;background:currentColor}
.cv--gastronomia .cv-contatos{display:flex;flex-wrap:wrap;justify-content:center;gap:.8mm 5mm;margin-top:3mm;font-size:8.8pt;color:#57504a}
.cv--gastronomia .cv-ic{color:var(--cv-cor-texto)}
.cv--gastronomia .cv-secao{margin-bottom:5mm}
.cv--gastronomia .cv-secao-titulo{font-family:'Playfair Display',Georgia,serif;font-size:14pt;font-weight:700;text-align:center;margin-bottom:2.6mm}
.cv--gastronomia .cv-secao-titulo::after{content:"";display:block;width:12mm;height:1.2pt;background:var(--cv-cor);margin:1.4mm auto 0}
.cv--gastronomia .cv-item{margin-bottom:3mm}
.cv--gastronomia .cv-item-topo{align-items:baseline;gap:2mm}
.cv--gastronomia .cv-item-cabeca{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 2mm;flex:1;min-width:0}
.cv--gastronomia .cv-secao--experiencia .cv-item-cabeca::after{content:"";flex:1 1 10mm;border-bottom:1.2pt dotted #b9b0a6;transform:translateY(-1mm);min-width:10mm}
.cv--gastronomia .cv-item-titulo{font-weight:700;font-size:10.4pt}
.cv--gastronomia .cv-item-sub{font-style:italic;font-family:'Playfair Display',Georgia,serif;color:#57504a}
.cv--gastronomia .cv-item-periodo{font-weight:600;color:var(--cv-cor-texto);font-size:9.2pt}
.cv--gastronomia .cv-desc{margin-top:.6mm;color:#3d3833}
.cv--gastronomia .cv-objetivo{text-align:center;max-width:150mm;margin:0 auto;font-size:10.4pt}
.cv--gastronomia .cv-habilidades{columns:2;column-gap:10mm}
.cv--gastronomia .cv-habilidades li{break-inside:avoid;padding:.8mm 0;border-bottom:.5pt solid #ebe5de}
.cv--gastronomia .cv-habilidades li::before{content:"— ";color:var(--cv-cor-texto)}
.cv--gastronomia .cv-grupo{margin-bottom:1mm}.cv--gastronomia .cv-grupo-nome{font-weight:700}
.cv--gastronomia .cv-grade{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:0 10mm}
.cv--gastronomia .cv-idiomas li{gap:3mm}
`,
    html: (v, h) => `<header class="cv-topo">${h.foto(v)}${h.cargo(v)}<h1 class="cv-nome">${v.nome}</h1><p class="cv-enfeite" aria-hidden="true">✦</p>${h.contatos(v)}</header>
${h.objetivoSo(v, 'Sobre mim')}
${h.habilidades(v, 'Especialidades')}
${h.experienciaSo(v, 'Onde trabalhei')}
${h.pausa(v)}${h.resultados(v)}${h.projetos(v, 'Projetos e eventos')}
<div class="cv-grade">${h.cursosSo(v, 'Cursos')}<div>${h.formacaoSo(v, 'Formação')}${h.idiomas(v)}</div></div>
${h.certificacoes(v)}${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}`,
  });

  registrar({
    id: 'transporte', filtros: ['industria'], nome: 'Rota', descricao: 'CNH em destaque no topo, experiências numa linha de paradas e cursos obrigatórios com carga horária',
    paraQuem: 'Motoristas, entregadores e transporte',
    google: ['Archivo:wght@400;500;600;700;800', 'Archivo+Narrow:wght@600;700'],
    css: () => `
.cv--transporte{padding:0 0 13mm;font-family:Archivo,Arial,sans-serif;font-size:9.6pt;line-height:1.46;color:#1f2124}
.cv--transporte .cv-topo{display:flex;align-items:center;gap:6mm;padding:10mm 15mm 8mm;background:#1f2124;color:#fff}
.cv--transporte .cv-foto{width:24mm;height:24mm;border:1.4pt solid var(--cv-cor)}
.cv--transporte .cv-topo-nome{flex:1;min-width:0}
.cv--transporte .cv-nome{font-family:'Archivo Narrow',Arial,sans-serif;font-size:27pt;font-weight:700;line-height:1.02;text-transform:uppercase;letter-spacing:.3pt}
.cv--transporte .cv-cargo{color:#d9dadc;opacity:1;font-size:11.5pt}
.cv--transporte .cv-cnh{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:34mm;max-width:52mm;padding:2.4mm 4mm;background:var(--cv-cor);color:var(--cv-sobre-cor);border-radius:2mm;text-align:center}
.cv--transporte .cv-cnh-rotulo{font-size:7pt;letter-spacing:1.6pt;text-transform:uppercase;font-weight:600}
.cv--transporte .cv-cnh-valor{font-family:'Archivo Narrow',Arial,sans-serif;font-size:13pt;font-weight:700;line-height:1.12}
.cv--transporte .cv-cnh-cat{font-family:'Archivo Narrow',Arial,sans-serif;font-size:30pt;font-weight:700;line-height:1}
.cv--transporte .cv-cnh-extra{font-size:8pt;font-weight:600;letter-spacing:.4pt;margin-top:.6mm}
.cv--transporte .cv-contatos{display:flex;flex-wrap:wrap;gap:1mm 6mm;padding:3mm 15mm;background:#eceded;font-size:8.8pt}
.cv--transporte .cv-ic{color:#1f2124}
.cv--transporte .cv-contato--disponibilidade{flex-basis:100%;font-weight:700}
.cv--transporte .cv-miolo{padding:6mm 15mm 0}
.cv--transporte .cv-secao{margin-bottom:4.6mm}
.cv--transporte .cv-secao-titulo{font-family:'Archivo Narrow',Arial,sans-serif;font-size:12pt;font-weight:700;text-transform:uppercase;letter-spacing:.6pt;margin-bottom:2.4mm;display:flex;align-items:center;gap:3mm}
.cv--transporte .cv-secao-titulo::after{content:"";flex:1;height:1.4pt;background:repeating-linear-gradient(90deg,var(--cv-cor) 0 4mm,transparent 4mm 6.5mm)}
.cv--transporte .cv-rota .cv-item{position:relative;padding-left:8mm;padding-bottom:2.6mm;margin:0}
.cv--transporte .cv-rota .cv-item::before{content:"";position:absolute;left:1.4mm;top:1.6mm;bottom:-1.6mm;width:1.4pt;background:#c9cbcf}
.cv--transporte .cv-rota .cv-item:last-child::before{display:none}
.cv--transporte .cv-rota .cv-item::after{content:"";position:absolute;left:0;top:1.2mm;width:3.2mm;height:3.2mm;border-radius:50%;background:#fff;border:1.4pt solid var(--cv-cor)}
.cv--transporte .cv-rota .cv-item:first-child::after{background:var(--cv-cor)}
.cv--transporte .cv-item{margin-bottom:2.6mm}
.cv--transporte .cv-item-titulo{font-size:10.4pt;font-weight:700}
.cv--transporte .cv-item-sub{color:#4b4f55}
.cv--transporte .cv-item-periodo{font-size:8.8pt;font-weight:600;color:#4b4f55}
.cv--transporte .cv-desc{margin-top:.6mm}
.cv--transporte .cv-grade{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:0 9mm}
.cv--transporte .cv-habilidades li{padding-left:5mm;position:relative;margin-bottom:.8mm}
.cv--transporte .cv-habilidades li::before{content:"";position:absolute;left:0;top:1.5mm;width:2.4mm;height:2.4mm;background:var(--cv-cor);transform:rotate(45deg)}
.cv--transporte .cv-idiomas li{gap:3mm}
`,
    html: (v, h) => {
      // "Categoria E · EAR · MOPP" → letra grande (E) e o resto embaixo; sem categoria reconhecível, o texto inteiro.
      const cat = /(?:^|[^A-Za-z])(ACC|AB|A?[A-E])(?![A-Za-z])/.exec(v.cnh);
      const extra = cat ? v.cnh.replace(/categoria/i, '').replace(cat[1], '').replace(/^[\s·,;\-–]+|[\s·,;\-–]+$/g, '') : '';
      const cnh = !v.cnh ? '' : cat ? `<p class="cv-cnh"><span class="cv-cnh-rotulo">CNH categoria</span><span class="cv-cnh-cat">${cat[1]}</span>${extra ? `<span class="cv-cnh-extra">${extra}</span>` : ''}</p>` : `<p class="cv-cnh"><span class="cv-cnh-rotulo">CNH</span><span class="cv-cnh-valor">${v.cnh}</span></p>`;
      return `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${cnh}</header>
${h.contatos(v, { semCnh: true })}
<div class="cv-miolo">
${h.objetivoSo(v, 'Objetivo')}
${v.experiencias.length ? h.secao('Experiência', `<div class="cv-rota">${h.itens(v.experiencias)}</div>`, 'cv-secao--experiencia') : ''}
${h.pausa(v)}${h.resultados(v)}
<div class="cv-grade">${h.cursosSo(v, 'Cursos obrigatórios e capacitações')}${h.habilidades(v, 'O que sei fazer')}</div>
${h.certificacoes(v)}
<div class="cv-grade">${h.formacaoSo(v, 'Escolaridade')}${h.idiomas(v)}</div>
${h.projetos(v)}${h.bolsas(v)}${h.publicacoes(v)}
${h.dica(v)}
</div>`;
    },
  });

  registrar({
    id: 'publico', filtros: ['educacao', 'carreira-longa'], nome: 'Serviço público', descricao: 'Seções numeradas, dados em tabela e cursos com carga horária somada',
    paraQuem: 'Concursos, processos seletivos e servidores',
    google: ['Public+Sans:wght@400;500;600;700'],
    css: () => `
.cv--publico{padding:15mm 17mm;font-family:'Public Sans',Arial,sans-serif;font-size:9.6pt;line-height:1.48;color:#1b1f24}
.cv--publico .cv-topo{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2mm 6mm;align-items:center;padding-bottom:4mm;border-bottom:2pt solid var(--cv-cor);margin-bottom:4mm}
.cv--publico .cv-foto{width:26mm;height:32mm;border-radius:1mm}
.cv--publico .cv-topo-nome{grid-column:-2}
.cv--publico .cv-nome{font-size:20pt;font-weight:700;line-height:1.1}
.cv--publico .cv-cargo{font-size:11pt;color:#3d434b;opacity:1}
.cv--publico .cv-dados{margin-bottom:5mm}
.cv--publico .cv-contatos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border:.6pt solid #c8ccd2;border-bottom:0}
.cv--publico .cv-contato{padding:1.6mm 3mm;border-bottom:.6pt solid #c8ccd2;gap:3mm;align-items:baseline}
.cv--publico .cv-contato:nth-child(odd){border-right:.6pt solid #c8ccd2}
.cv--publico .cv-contato:last-child:nth-child(odd){grid-column:1/-1;border-right:0}
.cv--publico .cv-contato-rotulo{flex:none;width:24mm;font-size:7.6pt;font-weight:600;text-transform:uppercase;letter-spacing:.5pt;color:#59606a}
.cv--publico .cv-secoes{counter-reset:secao}
.cv--publico .cv-secao{margin-bottom:4.6mm;counter-increment:secao}
.cv--publico .cv-secao-titulo{font-size:10.6pt;font-weight:700;text-transform:uppercase;letter-spacing:.6pt;padding-bottom:1mm;border-bottom:.6pt solid #c8ccd2;margin-bottom:2.4mm}
.cv--publico .cv-secao-titulo::before{content:counter(secao) ". ";color:var(--cv-cor-texto)}
.cv--publico .cv-item{margin-bottom:2.6mm}
.cv--publico .cv-item-titulo{font-weight:700;font-size:10pt}
.cv--publico .cv-item-sub{color:#3d434b}
.cv--publico .cv-item-periodo{font-size:8.8pt;color:#3d434b}
.cv--publico .cv-desc{margin-top:.6mm}
.cv--publico .cv-tabela{width:100%;border-collapse:collapse;font-size:9pt}
.cv--publico .cv-tabela th{text-align:left;font-size:7.6pt;font-weight:600;text-transform:uppercase;letter-spacing:.5pt;color:#59606a;padding:1mm 2mm;border-bottom:.8pt solid #1b1f24}
.cv--publico .cv-tabela td{padding:1.3mm 2mm;border-bottom:.5pt solid #dde0e4;vertical-align:top}
.cv--publico .cv-tabela tr{break-inside:avoid;page-break-inside:avoid}
.cv--publico .cv-tabela .cv-num{text-align:right;white-space:nowrap}
.cv--publico .cv-tabela tfoot td{font-weight:700;border-bottom:0;border-top:.8pt solid #1b1f24}
.cv--publico .cv-habilidades{display:flex;flex-wrap:wrap;gap:1mm 0}
.cv--publico .cv-habilidades li+li::before{content:"·";margin:0 2.2mm;color:#8a9099}
.cv--publico .cv-grupo-nome{font-weight:600}
.cv--publico .cv-idiomas li{gap:3mm;justify-content:flex-start}
`,
    html: (v, h) => {
      // Cursos numa tabela; se houver carga horária em números, soma no rodapé.
      const horas = v.cursos.map((c) => Number((/(\d+(?:[.,]\d+)?)/.exec(c.horas) || [0, '0'])[1].replace(',', '.'))).filter((n) => n > 0);
      const total = horas.reduce((a, b) => a + b, 0);
      const tabela = v.cursos.length ? h.secao('Cursos e capacitações', `<table class="cv-tabela"><thead><tr><th scope="col">Curso</th><th scope="col">Instituição</th><th scope="col" class="cv-num">Carga horária</th><th scope="col" class="cv-num">Ano</th></tr></thead><tbody>${v.cursos.map((c) => `<tr class="cv-item"><td>${c.titulo}</td><td>${c.escola}</td><td class="cv-num">${c.horas}</td><td class="cv-num">${c.ano}</td></tr>`).join('')}</tbody>${horas.length > 1 ? `<tfoot><tr><td colspan="2">Total</td><td class="cv-num">${String(Math.round(total * 10) / 10).replace('.', ',')} h</td><td></td></tr></tfoot>` : ''}</table>`, 'cv-secao--cursos') : '';
      return `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div></header>
<div class="cv-dados">${h.contatos(v, { rotulos: true, semIcone: true })}</div>
<div class="cv-secoes">
${h.objetivoSo(v, 'Objetivo')}
${h.formacaoSo(v, 'Formação acadêmica')}
${h.experienciaSo(v, 'Experiência profissional')}
${h.pausa(v)}${h.resultados(v)}
${tabela}
${h.certificacoes(v, 'Certificações e aprovações')}
${h.habilidades(v, 'Conhecimentos')}
${h.idiomas(v)}
${h.publicacoes(v)}${h.bolsas(v)}${h.projetos(v)}
</div>
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'moderno', filtros: ['geral', 'ti', 'criacao'], nome: 'Duas colunas moderno', descricao: 'Nome grande no topo e uma coluna estreita à direita com contatos, habilidades e idiomas',
    paraQuem: 'Escritório, tecnologia e áreas criativas',
    google: ['Sora:wght@300;400;600;700'],
    css: () => `
.cv--moderno{padding:14mm 14mm 14mm 16mm;font-family:Sora,Arial,sans-serif;font-size:9pt;line-height:1.5;color:#23262b}
.cv--moderno .cv-topo{display:flex;align-items:center;gap:6mm;padding-bottom:5mm;margin-bottom:5mm;border-bottom:.8pt solid #e3e5e8}
.cv--moderno .cv-foto{width:25mm;height:25mm;border-radius:6mm}
.cv--moderno .cv-topo-nome{flex:1;min-width:0}
.cv--moderno .cv-nome{font-size:27pt;font-weight:700;letter-spacing:-.8pt;line-height:1.02}
.cv--moderno .cv-nome::after{content:"";display:block;width:14mm;height:1.6mm;border-radius:1mm;background:var(--cv-cor);margin-top:2.4mm}
.cv--moderno .cv-cargo{font-weight:300;font-size:12pt;margin-top:1.6mm;opacity:1;color:#4b5058}
.cv--moderno .cv-corpo{display:grid;grid-template-columns:minmax(0,1fr) 58mm;gap:0 8mm}
.cv--moderno .cv-lado{border-left:.8pt solid #e3e5e8;padding-left:6mm}
.cv--moderno .cv-secao{margin-bottom:4.6mm}
.cv--moderno .cv-secao-titulo{font-size:8pt;font-weight:600;letter-spacing:1.6pt;text-transform:uppercase;color:var(--cv-cor-texto);margin-bottom:2.2mm}
.cv--moderno .cv-item{margin-bottom:3mm}
.cv--moderno .cv-item-titulo{font-size:10pt;font-weight:600}
.cv--moderno .cv-item-sub{color:#5a5f67}
.cv--moderno .cv-item-periodo{font-size:8pt;color:#6a6f77;background:#f2f3f5;border-radius:1.4mm;padding:.2mm 1.8mm}
.cv--moderno .cv-desc{margin-top:.8mm}
.cv--moderno .cv-lado .cv-item-topo{flex-direction:column;gap:0}
.cv--moderno .cv-lado .cv-item-periodo{background:none;padding:0}
.cv--moderno .cv-lado .cv-item-titulo{font-size:9pt}
.cv--moderno .cv-contatos{display:flex;flex-direction:column;gap:1.8mm}
.cv--moderno .cv-contato-rotulo{display:block;font-size:6.8pt;letter-spacing:.8pt;text-transform:uppercase;color:#7a7f87}
.cv--moderno .cv-contato{gap:2.4mm}
.cv--moderno .cv-contato>span{display:flex;flex-direction:column}
.cv--moderno .cv-ic{color:var(--cv-cor-texto);margin-top:1pt}
.cv--moderno .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.4mm}
.cv--moderno .cv-habilidades li{border:.8pt solid #d6d9de;border-radius:4mm;padding:.3mm 2.2mm;font-size:8.4pt}
.cv--moderno .cv-grupo{margin-bottom:1.6mm}.cv--moderno .cv-grupo-nome{display:block;font-weight:600}
.cv--moderno .cv-idiomas li{flex-direction:column;gap:0}
.cv--moderno .cv-idioma-nome{font-weight:600}
.cv--moderno .cv-idioma-nivel{color:#5a5f67}
`,
    html: (v, h) => {
      const contatos = h.contatos(v);
      return `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div></header>
<div class="cv-corpo"><div class="cv-principal">
${h.objetivoSo(v, 'Sobre')}${h.resultados(v)}
${h.experienciaSo(v, 'Experiência')}${h.pausa(v)}${h.projetos(v)}
${h.formacaoSo(v, 'Formação')}${h.publicacoes(v)}
</div><aside class="cv-lado">
${contatos ? h.secao('Contato', contatos, 'cv-secao--contatos') : ''}
${h.habilidades(v, 'Habilidades', 'pilulas')}
${h.idiomas(v)}
${h.cursosSo(v, 'Cursos')}${h.certificacoes(v)}${h.bolsas(v)}
</aside></div>
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'pagina-unica', filtros: ['geral'], nome: 'Uma página', descricao: 'Letra compacta e duas colunas no corpo: feito para caber tudo numa folha',
    paraQuem: 'Quem precisa de uma folha só',
    google: ['Inter+Tight:wght@400;500;600;700'],
    css: () => `
.cv--pagina-unica{padding:11mm 12mm;font-family:'Inter Tight',Arial,sans-serif;font-size:8.5pt;line-height:1.38;color:#202226}
.cv--pagina-unica .cv-topo{display:flex;align-items:flex-end;gap:5mm;padding-bottom:3mm;margin-bottom:4mm;border-bottom:2pt solid var(--cv-cor)}
.cv--pagina-unica .cv-foto{width:18mm;height:18mm}
.cv--pagina-unica .cv-topo-nome{flex:1;min-width:0}
.cv--pagina-unica .cv-nome{font-size:20pt;font-weight:700;letter-spacing:-.4pt;line-height:1.05}
.cv--pagina-unica .cv-cargo{font-size:10pt;margin-top:.4mm;color:var(--cv-cor-texto);opacity:1;font-weight:500}
.cv--pagina-unica .cv-contatos{flex:none;max-width:82mm;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.4mm 4mm;font-size:8pt;color:#44484f}
.cv--pagina-unica .cv-ic{width:8pt;height:8pt;margin-top:1.5pt;color:var(--cv-cor-texto)}
.cv--pagina-unica .cv-colunas{columns:2;column-gap:7mm;column-rule:.5pt solid #e2e4e7}
.cv--pagina-unica .cv-secao{margin-bottom:3.4mm;break-inside:auto}
.cv--pagina-unica .cv-secao-titulo{font-size:8pt;font-weight:700;letter-spacing:1pt;text-transform:uppercase;color:var(--cv-cor-texto);padding-bottom:.6mm;border-bottom:.5pt solid #d6d9de;margin-bottom:1.6mm}
.cv--pagina-unica .cv-item{margin-bottom:2mm;break-inside:avoid}
.cv--pagina-unica .cv-item-titulo{font-size:9pt;font-weight:600}
.cv--pagina-unica .cv-item-sub{color:#555a62}
.cv--pagina-unica .cv-item-periodo{font-size:7.6pt;color:#6a6f77}
.cv--pagina-unica .cv-desc{margin-top:.4mm}
.cv--pagina-unica .cv-desc ul{padding-left:9pt}
.cv--pagina-unica .cv-resumo{margin-bottom:3.4mm;font-size:9pt}
.cv--pagina-unica .cv-habilidades{display:block}.cv--pagina-unica .cv-habilidades li{display:inline}
.cv--pagina-unica .cv-habilidades li+li::before{content:"·";margin:0 1.6mm;color:#9aa0a8}
.cv--pagina-unica .cv-grupo{margin-bottom:.8mm}.cv--pagina-unica .cv-grupo-nome{font-weight:600}
.cv--pagina-unica .cv-resultados{gap:2mm}.cv--pagina-unica .cv-resultado-num{font-size:13pt}
`,
    html: (v, h) => `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.contatos(v)}</header>
${v.objetivo ? `<div class="cv-desc cv-objetivo cv-resumo cv-secao--objetivo">${v.objetivo}</div>` : ''}
<div class="cv-colunas">
${h.resultados(v)}
${h.experienciaSo(v, 'Experiência')}${h.pausa(v)}
${h.formacaoSo(v, 'Formação')}
${h.cursosSo(v, 'Cursos')}${h.certificacoes(v)}
${h.habilidades(v)}${h.idiomas(v)}
${h.projetos(v)}${h.publicacoes(v)}${h.bolsas(v)}
</div>
${h.dica(v)}`,
  });

  registrar({
    id: 'minimalista', filtros: ['geral'], nome: 'Minimalista', descricao: 'Preto no branco, muito espaço e as datas numa coluna à esquerda',
    paraQuem: 'Qualquer área, para quem gosta de pouco',
    google: ['Work+Sans:wght@300;400;500;600'],
    css: () => `
.cv--minimalista{padding:20mm 20mm 18mm;font-family:'Work Sans',Arial,sans-serif;font-size:9.4pt;line-height:1.55;color:#1c1c1c}
.cv--minimalista .cv-topo{margin-bottom:10mm}
.cv--minimalista .cv-foto{width:20mm;height:20mm;margin-bottom:5mm}
.cv--minimalista .cv-nome{font-size:24pt;font-weight:300;letter-spacing:-.4pt;line-height:1.1}
.cv--minimalista .cv-cargo{font-size:11pt;color:#6b6b6b;opacity:1;margin-top:1mm}
.cv--minimalista .cv-contatos{display:flex;flex-wrap:wrap;gap:.6mm 6mm;margin-top:4mm;font-size:8.6pt;color:#444}
.cv--minimalista .cv-contato-valor a{border-bottom:.5pt solid var(--cv-cor)}
.cv--minimalista .cv-secao{padding-left:40mm;margin-bottom:7mm}
.cv--minimalista .cv-secao-titulo{margin-left:-40mm;font-size:8.4pt;font-weight:500;color:#8a8a8a;margin-bottom:3mm}
.cv--minimalista .cv-item{margin-left:-40mm;display:grid;grid-template-columns:34mm minmax(0,1fr);gap:0 6mm;margin-bottom:4mm}
.cv--minimalista .cv-item-topo{display:contents}
.cv--minimalista .cv-item-periodo{grid-column:1;grid-row:1;font-size:8.4pt;color:#6b6b6b;white-space:normal;padding-top:.6mm}
.cv--minimalista .cv-item>*{grid-column:2}
.cv--minimalista .cv-item-cabeca{grid-column:2;grid-row:1}
.cv--minimalista .cv-item-titulo{font-weight:500;font-size:10pt}
.cv--minimalista .cv-item-sub{color:#555}
.cv--minimalista .cv-desc{margin-top:.6mm;color:#333}
.cv--minimalista .cv-habilidades{display:block}.cv--minimalista .cv-habilidades li{display:inline}
.cv--minimalista .cv-habilidades li+li::before{content:", "}
.cv--minimalista .cv-idiomas li{justify-content:flex-start;gap:3mm}
.cv--minimalista .cv-idioma-nivel{color:#6b6b6b}
.cv--minimalista .cv-resultado-num{color:#1c1c1c;font-weight:400}
`,
    html: (v, h) => `<header class="cv-topo">${h.foto(v)}<h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${h.contatos(v, { semIcone: true })}</header>
${h.objetivoSo(v, 'Sobre')}
${h.experienciaSo(v, 'Experiência')}${h.pausa(v)}${h.resultados(v)}
${h.formacaoSo(v, 'Formação')}
${h.cursosSo(v, 'Cursos')}${h.certificacoes(v)}
${h.projetos(v)}
${h.habilidades(v)}${h.idiomas(v)}
${h.publicacoes(v)}${h.bolsas(v)}
${h.dica(v)}`,
  });

  registrar({
    id: 'linha', filtros: ['geral', 'carreira-longa'], nome: 'Linha do tempo', descricao: 'Trabalhos e estudos numa linha só, do mais recente ao mais antigo, com o ano em destaque',
    paraQuem: 'Quem quer mostrar a trajetória',
    google: ['Plus+Jakarta+Sans:wght@400;500;600;700;800'],
    css: () => `
.cv--linha{padding:14mm 16mm;font-family:'Plus Jakarta Sans',Arial,sans-serif;font-size:9.2pt;line-height:1.5;color:#22252a}
.cv--linha .cv-topo{display:grid;grid-template-columns:auto minmax(0,1fr);gap:1mm 6mm;align-items:center;margin-bottom:6mm}
.cv--linha .cv-foto{width:24mm;height:24mm}
.cv--linha .cv-topo-nome{grid-column:-2}
.cv--linha .cv-nome{font-size:25pt;font-weight:800;letter-spacing:-.6pt;line-height:1.05}
.cv--linha .cv-cargo{font-size:11.5pt;color:var(--cv-cor-texto);opacity:1;font-weight:600}
.cv--linha .cv-contatos{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.6mm 5mm;margin-top:2.4mm;font-size:8.6pt;color:#4b4f57}
.cv--linha .cv-ic{color:var(--cv-cor-texto)}
.cv--linha .cv-secao{margin-bottom:4.6mm}
.cv--linha .cv-secao-titulo{font-size:11pt;font-weight:800;margin-bottom:2.6mm}
.cv--linha .cv-trilha{position:relative;padding-left:24mm}
.cv--linha .cv-trilha::before{content:"";position:absolute;left:19mm;top:1mm;bottom:2mm;width:1.4pt;background:var(--cv-cor-media)}
.cv--linha .cv-marco{position:relative;margin-bottom:3.4mm;break-inside:avoid;page-break-inside:avoid}
.cv--linha .cv-marco::before{content:"";position:absolute;left:-6.4mm;top:1.1mm;width:3.4mm;height:3.4mm;border-radius:50%;background:#fff;border:1.6pt solid var(--cv-cor)}
.cv--linha .cv-marco--estudo::before{border-radius:.8mm;background:var(--cv-cor-clara)}
.cv--linha .cv-ano{position:absolute;left:-24mm;top:.4mm;width:14mm;text-align:right;font-weight:800;font-size:10pt;color:var(--cv-cor-texto)}
.cv--linha .cv-tipo{display:inline-block;font-size:6.8pt;font-weight:700;letter-spacing:.8pt;text-transform:uppercase;color:#6a6f77;margin-bottom:.4mm}
.cv--linha .cv-item{margin:0}
.cv--linha .cv-item-titulo{font-size:10pt;font-weight:700}
.cv--linha .cv-item-sub{color:#555a62}
.cv--linha .cv-item-periodo{font-size:8.2pt;color:#6a6f77}
.cv--linha .cv-desc{margin-top:.6mm}
.cv--linha .cv-grade{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 9mm}
.cv--linha .cv-habilidades{display:flex;flex-wrap:wrap;gap:1.4mm}
.cv--linha .cv-habilidades li{background:var(--cv-cor-clara);border-radius:1.4mm;padding:.3mm 2mm;font-weight:500}
.cv--linha .cv-idiomas li{gap:3mm;justify-content:flex-start}
.cv--linha .cv-idioma-nivel{color:#5a5f67}
`,
    html: (v, h) => {
      // Trabalhos e estudos juntos, do que começou mais tarde ao mais antigo (o ano mostrado é o do começo).
      const marcos = [...v.experiencias.map((x) => ({ ...x, tipo: 'Trabalho', classe: 'trabalho' })), ...v.formacoes.map((x) => ({ ...x, tipo: 'Estudo', classe: 'estudo' }))]
        .sort((a, b) => (b.inicio || b.fim || '').localeCompare(a.inicio || a.fim || ''));
      const trilha = marcos.length ? h.secao('Trajetória', `<div class="cv-trilha">${marcos.map((m) => `<div class="cv-marco cv-marco--${m.classe} ${m.classe === 'trabalho' ? 'cv-secao--experiencia' : 'cv-secao--formacao'}">${m.inicio ? `<span class="cv-ano">${esc(m.inicio.slice(0, 4))}</span>` : ''}<span class="cv-tipo">${m.tipo}</span>${h.itens([m])}</div>`).join('')}</div>`, 'cv-secao--trajetoria') : '';
      return `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}</div>${h.contatos(v)}</header>
${h.objetivoSo(v, 'Sobre mim')}${h.resultados(v)}
${trilha}
${h.pausa(v)}${h.projetos(v)}
<div class="cv-grade">${h.cursosSo(v, 'Cursos')}<div>${h.habilidades(v, 'Habilidades', 'pilulas')}${h.idiomas(v)}</div></div>
${h.certificacoes(v)}${h.publicacoes(v)}${h.bolsas(v)}
${h.dica(v)}`;
    },
  });

  registrar({
    id: 'duas-paginas', filtros: ['carreira-longa'], nome: 'Duas páginas executivo', descricao: 'Primeira página com perfil, números e competências; o histórico completo segue com folga',
    paraQuem: 'Gestores e carreiras de 15 anos ou mais',
    google: ['Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500', 'Mulish:wght@400;600;700'],
    css: () => `
.cv--duas-paginas{padding:0 18mm 16mm;font-family:Mulish,Arial,sans-serif;font-size:9.4pt;line-height:1.55;color:#24262a}
.cv--duas-paginas::before{content:"";display:block;height:3mm;margin:0 -18mm 10mm;background:var(--cv-cor)}
.cv--duas-paginas .cv-topo{display:flex;align-items:center;gap:7mm;margin-bottom:6mm}
.cv--duas-paginas .cv-foto{width:28mm;height:28mm}
.cv--duas-paginas .cv-topo-nome{flex:1;min-width:0}
.cv--duas-paginas .cv-nome{font-family:'Cormorant Garamond',Georgia,serif;font-size:32pt;font-weight:600;line-height:1}
.cv--duas-paginas .cv-cargo{font-size:10pt;letter-spacing:2pt;text-transform:uppercase;font-weight:700;color:var(--cv-cor-texto);opacity:1;margin-top:2mm}
.cv--duas-paginas .cv-contatos{display:flex;flex-wrap:wrap;gap:.6mm 5mm;margin-top:2.6mm;font-size:8.6pt;color:#50545b}
.cv--duas-paginas .cv-ic{color:var(--cv-cor-texto)}
.cv--duas-paginas .cv-painel{display:grid;grid-template-columns:minmax(0,1fr) 56mm;gap:0 8mm;padding:5mm 6mm;background:#f5f4f1;margin-bottom:7mm}
.cv--duas-paginas .cv-painel .cv-secao:last-child{margin-bottom:0}
.cv--duas-paginas .cv-secao{margin-bottom:5mm}
.cv--duas-paginas .cv-secao-titulo{font-family:'Cormorant Garamond',Georgia,serif;font-size:15pt;font-weight:600;color:#1b1c1f;margin-bottom:2.4mm;padding-bottom:1mm;border-bottom:.6pt solid #cfcac1}
.cv--duas-paginas .cv-painel .cv-secao-titulo{font-size:13pt}
.cv--duas-paginas .cv-objetivo{font-size:10pt}
.cv--duas-paginas .cv-resultados{margin-top:4mm}
.cv--duas-paginas .cv-resultado-num{font-family:'Cormorant Garamond',Georgia,serif;font-size:22pt;font-weight:700}
.cv--duas-paginas .cv-habilidades li{padding:.6mm 0;border-bottom:.5pt solid #e0dcd5}
.cv--duas-paginas .cv-grupo{margin-bottom:1.4mm}.cv--duas-paginas .cv-grupo-nome{display:block;font-weight:700}
.cv--duas-paginas .cv-item{margin-bottom:4.4mm}
.cv--duas-paginas .cv-item-titulo{font-size:10.6pt;font-weight:700}
.cv--duas-paginas .cv-item-sub{font-size:8.6pt;letter-spacing:1pt;text-transform:uppercase;color:#5a5e66}
.cv--duas-paginas .cv-item-periodo{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:11pt;color:#50545b}
.cv--duas-paginas .cv-desc{margin-top:1mm}
.cv--duas-paginas .cv-grade{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 10mm}
.cv--duas-paginas .cv-idiomas li{gap:3mm}
.cv--duas-paginas .cv-idioma-nivel{color:#5a5e66}
`,
    html: (v, h) => {
      const temPainel = v.objetivo || v.resultados.length || v.habilidades.length;
      const painel = temPainel ? `<div class="cv-painel"><div>${h.objetivoSo(v, 'Perfil executivo')}${h.resultados(v, 'Resultados')}</div><div>${h.habilidades(v, 'Competências')}</div></div>` : '';
      return `<header class="cv-topo">${h.foto(v)}<div class="cv-topo-nome"><h1 class="cv-nome">${v.nome}</h1>${h.cargo(v)}${h.contatos(v)}</div></header>
${painel}
${h.experienciaSo(v, 'Trajetória profissional')}${h.pausa(v)}${h.projetos(v)}
<div class="cv-grade"><div>${h.formacaoSo(v, 'Formação')}${h.publicacoes(v)}</div><div>${h.idiomas(v)}${h.certificacoes(v)}</div></div>
${h.cursosSo(v, 'Cursos e programas executivos')}${h.bolsas(v)}
${h.dica(v)}`;
    },
  });

  // Modelos que saíram → o mais parecido (quem já usava não fica sem modelo).
  const ANTIGOS = { classic: 'lateral', executive: 'compacto', minimal: 'primeiro', elegant: 'lateral', professional: 'lateral', creative: 'lateral' };
  const idAtual = (id) => (registro.some((m) => m.id === id) ? id : ANTIGOS[id] || registro[0].id);

  function urlFontes(d) {
    const f = fonte(d.fonte);
    const familias = f.google ? [f.google] : (obter(d.modelo).google || []);
    return familias.length ? `https://fonts.googleapis.com/css2?${familias.map((x) => `family=${x}`).join('&')}&display=swap` : '';
  }
  window.JF = window.JF || {};
  window.JF.modelos = {
    registrar, obter, montar, documento, preparar,
    fontes: () => FONTES.slice(), fonte, urlFonte, urlFontes, idAtual,
    lista: () => registro.slice(),
    filtros: filtrosEmUso, textoDeBusca,
    // expostos para testes
    _util: { semAcento, mesAno, periodo, telefone, esc, paragrafos, variaveisDeCor },
  };
})();
