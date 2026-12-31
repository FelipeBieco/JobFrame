/* Cada item: { nivel: 'ok' | 'sugestao' | 'arrumar', texto, etapa?, acao? } */
(function () {
  'use strict';

  const CPF = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/;
  const DOC_PESSOAL = /\b(estado civil|casad[oa]|solteir[oa]|divorciad[oa]|cpf|rg\b|carteira de identidade|n[ºo°]\s*de filhos)/i;

  function conferir(d, opcoes) {
    const paginas = (opcoes && opcoes.paginas) || 1;
    const itens = [];
    const ok = (texto) => itens.push({ grupo: atual, nivel: 'ok', texto });
    const sug = (texto, etapa, acao) => itens.push({ grupo: atual, nivel: 'sugestao', texto, etapa, acao });
    const arr = (texto, etapa, acao) => itens.push({ grupo: atual, nivel: 'arrumar', texto, etapa, acao });
    let atual = 'Essencial';
    const p = d.personal;

    if (p.fullName.trim().split(/\s+/).length >= 2) ok('Nome completo');
    else if (p.fullName) sug('O nome tem uma palavra só. Use nome e sobrenome.', 0, 'Arrumar o nome');
    else arr('Falta o seu nome.', 0, 'Escrever o nome');

    const tel = p.phone.replace(/\D/g, '');
    if (!p.phone && !p.email) arr('Falta um jeito de falarem com você: telefone ou e-mail.', 0, 'Pôr contato');
    else {
      if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) arr(`O e-mail “${p.email}” parece incompleto.`, 0, 'Arrumar o e-mail');
      else if (p.email) ok('E-mail');
      if (p.phone && tel.length < 10) sug('O telefone parece sem DDD.', 0, 'Pôr o DDD');
      else if (p.phone) ok('Telefone com DDD');
      else sug('Sem telefone: muitas empresas chamam por WhatsApp.', 0, 'Pôr telefone');
    }
    if (!p.city) sug('Sem cidade: algumas vagas filtram por região.', 0, 'Pôr a cidade');

    atual = 'Experiência e formação';
    const exps = d.experience.filter((e) => e.title || e.company);
    if (!exps.length) sug('Sem experiência. Tudo bem; estágio, trabalho voluntário e bicos também contam.', 2, 'Adicionar');
    else {
      const semData = exps.filter((e) => !e.startDate);
      if (semData.length) sug(`${semData.length === 1 ? `“${semData[0].title || semData[0].company}” está` : `${semData.length} experiências estão`} sem data de início.`, 2, 'Pôr as datas');
      else ok('Todas as experiências têm data');
      const semDesc = exps.filter((e) => !e.description);
      if (semDesc.length) sug(`${semDesc.length === 1 ? `“${semDesc[0].title || semDesc[0].company}” está` : `${semDesc.length} experiências estão`} sem descrição. Uma ou duas linhas já ajudam.`, 2, 'Escrever');
      else ok('Todas as experiências têm descrição');
      const inicios = exps.filter((e) => e.startDate).map((e) => (e.current ? '9999' : e.startDate));
      const ordem = inicios.every((v, i) => i === 0 || inicios[i - 1] >= v);
      if (!ordem) sug('As experiências não estão da mais recente para a mais antiga.', 2, 'Reordenar');
      else if (inicios.length > 1) ok('Experiências em ordem, da mais recente para a mais antiga');
    }
    if (!d.education.some((e) => e.degree || e.school)) sug('Sem formação. Coloque pelo menos a escolaridade (ex.: ensino médio completo).', 3, 'Adicionar');
    else ok('Formação preenchida');

    atual = 'Texto e tamanho';
    if (!d.objective) sug('Sem objetivo. Duas frases sobre você e a vaga que procura ajudam quem lê.', 1, 'Escrever');
    else if (d.objective.length > 600) sug('O objetivo está longo. Tente deixar em até 4 frases.', 1, 'Encurtar');
    else ok('Objetivo com bom tamanho');
    if (!d.skills) sug('Sem habilidades.', 4, 'Adicionar');
    else ok('Habilidades preenchidas');
    if (paginas > 2) sug(`O currículo tem cerca de ${paginas} páginas. O comum é 1 ou 2.`, 2, 'Resumir');
    else ok(paginas === 1 ? 'Cabe em 1 página' : 'Cabe em 2 páginas');

    const tudo = [d.objective, d.skills, ...d.experience.map((e) => e.description)].join('\n');
    if (CPF.test(tudo) || DOC_PESSOAL.test(tudo)) sug('Há CPF, RG ou estado civil no texto. Isso não precisa estar no currículo e expõe você.', 1, 'Tirar');
    else ok('Sem CPF, RG ou estado civil');

    const conta = { ok: 0, sugestao: 0, arrumar: 0 };
    itens.forEach((i) => { conta[i.nivel]++; });
    return { itens, conta, pronto: conta.arrumar === 0 };
  }

  window.JF = window.JF || {};
  window.JF.conferencia = { conferir };
})();
