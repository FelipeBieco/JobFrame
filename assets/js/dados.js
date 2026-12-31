/* Nada daqui sai do navegador: o site não tem servidor. */
(function () {
  'use strict';

  const VERSAO = 2;
  const CHAVE = 'jobframe_resume_data';          // Mesma chave das versões antigas: trocar apagaria o que as pessoas já salvaram.
  const CHAVES_ANTIGAS = { modelo: 'resume-template', cor: 'resume-color' };
  const MODELO_PADRAO = 'carteira';
  const COR_PADRAO = '#1A2947';
  // Modelos que saíram → o mais parecido, para quem já usava não ficar sem modelo.
  const MODELOS_ANTIGOS = { classic: 'lateral', executive: 'compacto', minimal: 'primeiro', elegant: 'lateral', professional: 'lateral', creative: 'lateral' };

  const texto = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim();
  const lista = (v) => (Array.isArray(v) ? v : []);
  const mes = (v) => (/^\d{4}-\d{2}$/.test(texto(v)) ? texto(v) : '');
  const corValida = (v) => (/^#[0-9a-f]{6}$/i.test(texto(v)) ? texto(v).toUpperCase() : '');

  function vazio() {
    return {
      versao: VERSAO,
      modelo: MODELO_PADRAO,
      cor: COR_PADRAO,
      fonte: 'padrao',
      personal: { fullName: '', headline: '', email: '', phone: '', linkedin: '', site: '', site2: '', registro: '', license: '', availability: '', neighborhood: '', city: '', state: '', photo: '' },
      objective: '',
      experience: [],
      education: [],
      courses: [],
      skills: '',
      languages: [],
      results: [],
      projects: [],
      certifications: [],
      publications: '',
      grants: [],
      careerBreak: { period: '', text: '' },
    };
  }

  /** Aceita o formato atual e o de 2025 e devolve sempre o formato atual, sem perder nada. */
  function normalizar(bruto) {
    const d = vazio();
    if (!bruto || typeof bruto !== 'object') return d;
    const p = bruto.personal || {};
    Object.keys(d.personal).forEach((k) => { d.personal[k] = texto(p[k]); });
    if (!/^data:image\/(png|jpe?g|webp);base64,/.test(d.personal.photo)) d.personal.photo = '';

    d.objective = texto(bruto.objective);
    d.skills = texto(bruto.skills);
    d.modelo = texto(bruto.modelo) || MODELO_PADRAO;
    if (MODELOS_ANTIGOS[d.modelo]) d.modelo = MODELOS_ANTIGOS[d.modelo];
    d.cor = corValida(bruto.cor) || COR_PADRAO;
    d.fonte = /^[a-z0-9-]{1,40}$/.test(texto(bruto.fonte)) ? texto(bruto.fonte) : 'padrao';

    d.experience = lista(bruto.experience).map((e) => {
      // A versão de 2025 gravava "Atual" no lugar da data de fim.
      const atual = e.current === true || texto(e.endDate) === 'Atual';
      return {
        title: texto(e.title), company: texto(e.company),
        startDate: mes(e.startDate), endDate: atual ? '' : mes(e.endDate),
        current: atual, description: texto(e.description),
      };
    });
    d.education = lista(bruto.education).map((e) => {
      const atual = e.current === true || texto(e.endYear) === 'Em Andamento';
      return {
        degree: texto(e.degree), school: texto(e.school),
        startYear: mes(e.startYear), endYear: atual ? '' : mes(e.endYear), current: atual,
        term: atual ? texto(e.term).slice(0, 80) : '',
      };
    });
    d.courses = lista(bruto.courses).map((c) => ({ name: texto(c.name), school: texto(c.school), year: texto(c.year).slice(0, 4), hours: texto(c.hours).slice(0, 16) }));
    d.languages = lista(bruto.languages).map((l) => ({ name: texto(l.name), level: texto(l.level) }));
    d.results = lista(bruto.results).map((r) => ({ number: texto(r.number).slice(0, 24), text: texto(r.text) }));
    d.projects = lista(bruto.projects).map((x) => ({ name: texto(x.name), link: texto(x.link), tech: texto(x.tech), description: texto(x.description) }));
    d.certifications = lista(bruto.certifications).map((c) => ({ name: texto(c.name), issuer: texto(c.issuer), valid: texto(c.valid) }));
    d.publications = texto(bruto.publications);
    d.grants = lista(bruto.grants).map((g) => ({ name: texto(g.name), issuer: texto(g.issuer), period: texto(g.period) }));
    const pausa = bruto.careerBreak && typeof bruto.careerBreak === 'object' ? bruto.careerBreak : {};
    d.careerBreak = { period: texto(pausa.period).slice(0, 60), text: texto(pausa.text) };
    return d;
  }

  function estaVazio(d) {
    const p = d.personal;
    const algum = (arr, campos) => arr.some((i) => campos.some((c) => i[c]));
    return !(p.fullName || p.email || p.phone || p.linkedin || p.city || p.photo || d.objective || d.skills ||
      algum(d.experience, ['title', 'company', 'description']) || algum(d.education, ['degree', 'school']) ||
      algum(d.courses, ['name']) || algum(d.languages, ['name']) || p.site || p.registro || p.license || p.availability || d.publications || d.careerBreak.text ||
      algum(d.results, ['number', 'text']) || algum(d.projects, ['name', 'description']) || algum(d.certifications, ['name']) || algum(d.grants, ['name']));
  }

  // Navegação privada e cota cheia podem bloquear o localStorage: nada disso pode quebrar a página.

  const CHAVE_LISTA = 'jobframe_curriculos';

  function armazenamento() {
    try { const s = window.localStorage; s.getItem('x'); return s; } catch (e) { return null; }
  }

  const novoId = () => `cv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  function entradaNova(dados, titulo) {
    const agora = new Date().toISOString();
    return { id: novoId(), titulo: texto(titulo), criadoEm: agora, atualizadoEm: agora, etapa: 0, dados: normalizar(dados), carta: null, origem: null, vaga: '' };
  }

  /** Lê a lista inteira; converte o formato antigo (um currículo só, chave de 2025) na primeira leitura. */
  function carregar() {
    const s = armazenamento();
    if (!s) return { versao: 1, atual: null, lista: [] };
    try {
      const salvo = s.getItem(CHAVE_LISTA);
      if (salvo) {
        const b = JSON.parse(salvo);
        const lista = lista_(b.lista).filter((e) => e && e.id).map((e) => ({
          id: String(e.id), titulo: texto(e.titulo), criadoEm: texto(e.criadoEm), atualizadoEm: texto(e.atualizadoEm),
          etapa: Number(e.etapa) || 0, dados: normalizar(e.dados), carta: e.carta && typeof e.carta === 'object' ? e.carta : null,
          origem: e.origem ? String(e.origem) : null, vaga: texto(e.vaga).slice(0, 120),
        }));
        // Uma origem que não existe mais vira "principal".
        lista.forEach((e) => { if (e.origem && !lista.some((x) => x.id === e.origem)) e.origem = null; });
        const atual = lista.some((e) => e.id === b.atual) ? b.atual : (lista[0] ? lista[0].id : null);
        return { versao: 1, atual, lista, copiaEm: texto(b.copiaEm) };
      }
      const antigo = s.getItem(CHAVE);
      if (antigo) {
        const bruto = JSON.parse(antigo);
        // Modelo e cor ficavam em chaves separadas em 2025.
        if (!bruto.modelo) bruto.modelo = s.getItem(CHAVES_ANTIGAS.modelo) || undefined;
        if (!bruto.cor) bruto.cor = s.getItem(CHAVES_ANTIGAS.cor) || undefined;
        const e = entradaNova(bruto, '');
        const banco = { versao: 1, atual: e.id, lista: [e] };
        if (gravar(banco).ok) [CHAVE, CHAVES_ANTIGAS.modelo, CHAVES_ANTIGAS.cor].forEach((k) => s.removeItem(k));
        return banco;
      }
    } catch (e) { /* dado corrompido: começa vazio */ }
    return { versao: 1, atual: null, lista: [] };
  }
  const lista_ = lista;

  /** Grava a lista. Devolve { ok, motivo } — motivo: 'bloqueado' | 'cheio'. */
  function gravar(banco) {
    const s = armazenamento();
    if (!s) return { ok: false, motivo: 'bloqueado' };
    try { s.setItem(CHAVE_LISTA, JSON.stringify(banco)); return { ok: true }; } catch (e) { return { ok: false, motivo: 'cheio' }; }
  }

  const copiar = (e) => JSON.parse(JSON.stringify(e));

  function listar() {
    return carregar().lista.map(copiar).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || ''));
  }
  function atual() {
    const b = carregar();
    const e = b.lista.find((x) => x.id === b.atual);
    return e ? copiar(e) : null;
  }
  function ler() { const e = atual(); return e ? e.dados : null; }

  function salvar(d, extras) {
    const b = carregar();
    let e = b.lista.find((x) => x.id === b.atual);
    if (!e) { e = entradaNova(d, ''); b.lista.push(e); b.atual = e.id; }
    e.dados = normalizar(d);
    e.atualizadoEm = new Date().toISOString();
    if (extras) Object.assign(e, extras);
    return gravar(b);
  }
  function mudarAtual(campos) {
    const b = carregar();
    const e = b.lista.find((x) => x.id === b.atual);
    if (!e) return { ok: false, motivo: 'vazio' };
    Object.assign(e, campos);
    return gravar(b);
  }
  const definirEtapa = (n) => mudarAtual({ etapa: Number(n) || 0 });
  const salvarCarta = (carta) => mudarAtual({ carta });

  function abrir(id) {
    const b = carregar();
    if (!b.lista.some((x) => x.id === id)) return false;
    b.atual = id;
    return gravar(b).ok;
  }
  function novo(dados, titulo) {
    const b = carregar();
    const e = entradaNova(dados || vazio(), titulo);
    b.lista.push(e);
    b.atual = e.id;
    const r = gravar(b);
    return r.ok ? e.id : null;
  }
  function duplicar(id) {
    const b = carregar();
    const o = b.lista.find((x) => x.id === id);
    if (!o) return null;
    const e = entradaNova(o.dados, `Cópia de ${tituloDe(o)}`);
    e.carta = o.carta ? copiar(o.carta) : null;
    e.etapa = o.etapa || 0;
    e.origem = o.id;
    b.lista.push(e);
    b.atual = e.id;
    return gravar(b).ok ? e.id : null;
  }
  function renomear(id, titulo) {
    const b = carregar();
    const e = b.lista.find((x) => x.id === id);
    if (!e) return false;
    e.titulo = texto(titulo).slice(0, 80);
    return gravar(b).ok;
  }
  /** Muda campos de um currículo qualquer (vaga, origem) sem mexer no "editado em". */
  function definir(id, campos) {
    const b = carregar();
    const e = b.lista.find((x) => x.id === id);
    if (!e) return false;
    if ('vaga' in campos) e.vaga = texto(campos.vaga).slice(0, 120);
    if ('origem' in campos) e.origem = campos.origem && b.lista.some((x) => x.id === campos.origem && x.id !== id) ? campos.origem : null;
    return gravar(b).ok;
  }
  function apagarVersao(id) {
    const b = carregar();
    const saiu = b.lista.find((x) => x.id === id);
    // As versões feitas a partir dele passam a ser do "avô" (ou viram principais).
    b.lista.forEach((x) => { if (x.origem === id) x.origem = saiu ? saiu.origem : null; });
    b.lista = b.lista.filter((x) => x.id !== id);
    if (b.atual === id) b.atual = b.lista[0] ? b.lista[0].id : null;
    if (!b.lista.length) { apagar(); return true; }
    return gravar(b).ok;
  }
  function apagar() {
    const s = armazenamento();
    if (!s) return;
    try { [CHAVE_LISTA, CHAVE, CHAVES_ANTIGAS.modelo, CHAVES_ANTIGAS.cor].forEach((k) => s.removeItem(k)); } catch (e) { /* nada */ }
  }

  function tituloDe(e) {
    if (e && e.titulo) return e.titulo;
    const nome = e && e.dados && e.dados.personal.fullName ? e.dados.personal.fullName.split(/\s+/)[0] : '';
    return nome ? `Currículo de ${nome}` : 'Meu currículo';
  }

  function nomeDeArquivo(nome, padrao = 'curriculo') {
    const base = texto(nome).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    return base || padrao;
  }

  function baixarBlob(blob, nomeArquivo) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function exportarArquivo(d) {
    const e = atual();
    const pacote = { app: 'JobFrame', formato: 'copia-de-curriculo', versao: VERSAO, salvoEm: new Date().toISOString(), titulo: e ? e.titulo : '', dados: d, carta: e ? e.carta : null };
    const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: 'application/json' });
    const nome = `copia-${nomeDeArquivo(d.personal.fullName)}.jobframe.json`;
    baixarBlob(blob, nome);
    return nome;
  }

  function exportarTodos() {
    // Na ordem em que foram criados: ao abrir a cópia, a numeração e a família voltam iguais.
    const lista = listar().sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''));
    const pacote = { app: 'JobFrame', formato: 'copia-de-curriculos', versao: VERSAO, salvoEm: new Date().toISOString(),
      curriculos: lista.map((e) => ({ id: e.id, origem: e.origem, vaga: e.vaga, titulo: e.titulo, dados: e.dados, carta: e.carta })) };
    const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: 'application/json' });
    const nome = `copia-${lista.length}-curriculos-${new Date().toISOString().slice(0, 10)}.jobframe.json`;
    baixarBlob(blob, nome);
    const b = carregar();
    b.copiaEm = new Date().toISOString();
    gravar(b);
    return nome;
  }
  const ultimaCopia = () => carregar().copiaEm || '';

  /** Lê um arquivo de cópia. Rejeita com uma mensagem pronta para mostrar à pessoa. */
  function importarArquivo(arquivo) {
    return new Promise((resolver, rejeitar) => {
      if (!arquivo) return rejeitar(new Error('Nenhum arquivo escolhido.'));
      if (arquivo.size > 15 * 1024 * 1024) return rejeitar(new Error('Esse arquivo é grande demais para ser uma cópia do JobFrame.'));
      const leitor = new FileReader();
      leitor.onerror = () => rejeitar(new Error('Não consegui ler esse arquivo. Tente de novo.'));
      leitor.onload = () => {
        try {
          const bruto = JSON.parse(String(leitor.result));
          if (bruto && bruto.app === 'JobFrame' && Array.isArray(bruto.curriculos)) {
            const varios = bruto.curriculos.filter((c) => c && c.dados && typeof c.dados === 'object' && 'personal' in c.dados)
              .map((c) => ({ id: texto(c.id), origem: texto(c.origem), vaga: texto(c.vaga), titulo: texto(c.titulo), dados: normalizar(c.dados), carta: c.carta || null }));
            if (!varios.length) throw new Error('formato');
            resolver({ tipo: 'varios', lista: varios });
            return;
          }
          const dados = bruto && bruto.app === 'JobFrame' ? bruto.dados : bruto;
          if (!dados || typeof dados !== 'object' || !('personal' in dados)) throw new Error('formato');
          resolver({ tipo: 'um', dados: normalizar(dados), titulo: texto(bruto.titulo), carta: bruto.carta || null });
        } catch (e) {
          rejeitar(new Error('Esse arquivo não é uma cópia do JobFrame. Escolha o arquivo que termina em .jobframe.json.'));
        }
      };
      leitor.readAsText(arquivo);
    });
  }

  window.JF = window.JF || {};
  window.JF.dados = {
    VERSAO, CHAVE, CHAVE_LISTA, MODELO_PADRAO, COR_PADRAO,
    vazio, normalizar, estaVazio, ler, salvar, apagar,
    listar, atual, abrir, novo, duplicar, renomear, definir, apagarVersao, ultimaCopia, definirEtapa, salvarCarta, tituloDe,
    exportarArquivo, exportarTodos, importarArquivo, nomeDeArquivo, baixarBlob,
  };
})();
