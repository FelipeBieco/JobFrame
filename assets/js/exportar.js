(function () {
  'use strict';

  const D = () => window.JF.dados;
  const M = () => window.JF.modelos;
  const A4_LARGURA_PX = 794; // 210 mm a 96 dpi

  let restaurarImpressao = null;

  function esperarImagens(raiz) {
    const imgs = [...raiz.querySelectorAll('img')];
    return Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; }))));
  }

  function pdf(dados) {
    const { css, html } = M().montar(dados, { previa: false });
    return imprimir({
      css: `${css}\n@media print{#jf-impressao .cv{min-height:296mm}}`, html,
      titulo: dados.personal.fullName ? `Currículo - ${dados.personal.fullName}` : 'Currículo',
      fonteUrl: M().urlFontes(dados),
    });
  }

  async function imprimir({ css, html, titulo, fonteUrl, margem }) {
    if (restaurarImpressao) restaurarImpressao();
    const estilo = document.createElement('style');
    estilo.id = 'jf-impressao-estilo';
    estilo.textContent = `${css}
#jf-impressao{display:none}
@page{size:A4;margin:${margem || 0}}
@media print{
  html,body{margin:0!important;padding:0!important;background:#fff!important;width:auto!important;height:auto!important;min-height:0!important;overflow:visible!important;transform:none!important;filter:none!important}
  body>*:not(#jf-impressao){display:none!important}
  #jf-impressao{display:block!important}
}`;
    let linkFonte = null;
    if (fonteUrl) {
      linkFonte = document.createElement('link');
      linkFonte.rel = 'stylesheet';
      linkFonte.href = fonteUrl;
      await new Promise((r) => { linkFonte.onload = linkFonte.onerror = r; document.head.appendChild(linkFonte); setTimeout(r, 3000); });
    }
    const area = document.createElement('div');
    area.id = 'jf-impressao';
    area.innerHTML = html;
    document.head.appendChild(estilo);
    document.body.appendChild(area);

    // Opções do menu de acessibilidade (fonte, contraste, filtros de cor) não podem ir para o papel.
    const raiz = document.documentElement;
    const guardados = [...raiz.attributes].filter((a) => a.name.startsWith('data-a11y')).map((a) => [a.name, a.value]);
    guardados.forEach(([n]) => raiz.removeAttribute(n));
    const fonteRaiz = raiz.style.fontSize;
    raiz.style.fontSize = '';
    const tituloAntigo = document.title;
    // O navegador usa o título como nome sugerido do arquivo.
    document.title = titulo;

    restaurarImpressao = () => {
      guardados.forEach(([n, v]) => raiz.setAttribute(n, v));
      raiz.style.fontSize = fonteRaiz;
      document.title = tituloAntigo;
      area.remove();
      estilo.remove();
      if (linkFonte) linkFonte.remove();
      window.removeEventListener('afterprint', restaurarImpressao);
      restaurarImpressao = null;
    };
    window.addEventListener('afterprint', restaurarImpressao);

    await esperarImagens(area);
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    window.print();
  }

  let carregandoH2C = null;
  function carregarScript(doc, src) {
    return new Promise((resolver, rejeitar) => {
      const s = doc.createElement('script');
      s.src = src;
      s.onload = resolver;
      s.onerror = () => rejeitar(new Error('Não consegui carregar o gerador de imagem. Verifique a internet e tente de novo.'));
      doc.head.appendChild(s);
    });
  }

  async function imagem(dados, tipo) {
    const formato = tipo === 'jpg' ? 'image/jpeg' : 'image/png';
    const quadro = document.createElement('iframe');
    quadro.setAttribute('aria-hidden', 'true');
    quadro.tabIndex = -1;
    quadro.style.cssText = `position:fixed;left:-12000px;top:0;width:${A4_LARGURA_PX}px;height:1123px;border:0;`;
    document.body.appendChild(quadro);
    try {
      await new Promise((r) => { quadro.onload = r; quadro.srcdoc = M().documento(dados, { previa: false, cssExtra: 'body{background:#fff}' }); });
      const doc = quadro.contentDocument;
      const win = quadro.contentWindow;
      if (doc.fonts && doc.fonts.ready) await Promise.race([doc.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
      await esperarImagens(doc);
      carregandoH2C = carregarScript(doc, new URL('assets/vendor/html2canvas.min.js', document.baseURI).href);
      await carregandoH2C;
      const alvo = doc.querySelector('.cv');
      const altura = alvo.scrollHeight;
      // Celulares recusam imagens gigantes: limita a ~16 milhões de pixels.
      const escala = Math.max(1, Math.min(2, Math.sqrt(16e6 / (A4_LARGURA_PX * altura))));
      const tela = await win.html2canvas(alvo, {
        scale: escala, backgroundColor: '#ffffff', useCORS: true, logging: false,
        windowWidth: A4_LARGURA_PX, width: A4_LARGURA_PX, height: altura,
      });
      const blob = await new Promise((r) => tela.toBlob(r, formato, 0.92));
      if (!blob) throw new Error('O navegador não conseguiu criar a imagem.');
      const nome = `curriculo-${D().nomeDeArquivo(dados.personal.fullName, 'jobframe')}.${tipo === 'jpg' ? 'jpg' : 'png'}`;
      D().baixarBlob(blob, nome);
      return nome;
    } finally {
      quadro.remove();
    }
  }

  const TABELA_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = TABELA_CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  /** ZIP sem compressão (é o que um .docx precisa ser). */
  function zip(arquivos) {
    const cod = new TextEncoder();
    const partes = [];
    const central = [];
    let posicao = 0;
    const agora = new Date();
    const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
    const data = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
    arquivos.forEach(({ nome, conteudo }) => {
      const nomeB = cod.encode(nome);
      const dadosB = typeof conteudo === 'string' ? cod.encode(conteudo) : conteudo;
      const crc = crc32(dadosB);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true); local.setUint16(10, hora, true); local.setUint16(12, data, true);
      local.setUint32(14, crc, true); local.setUint32(18, dadosB.length, true); local.setUint32(22, dadosB.length, true);
      local.setUint16(26, nomeB.length, true); local.setUint16(28, 0, true);
      partes.push(local.buffer, nomeB, dadosB);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, hora, true); c.setUint16(14, data, true);
      c.setUint32(16, crc, true); c.setUint32(20, dadosB.length, true); c.setUint32(24, dadosB.length, true);
      c.setUint16(28, nomeB.length, true); c.setUint32(42, posicao, true);
      central.push(c.buffer, nomeB);
      posicao += 30 + nomeB.length + dadosB.length;
    });
    const tamanhoCentral = central.reduce((s, p) => s + p.byteLength, 0);
    const fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
    fim.setUint32(12, tamanhoCentral, true); fim.setUint32(16, posicao, true);
    return new Blob([...partes, ...central, fim.buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  const x = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function word(dados, opcoes) {
    opcoes = opcoes || {};
    const u = M()._util;
    const p = dados.personal;
    const cor = (dados.cor || '#1A2947').replace('#', '').toUpperCase();
    const rels = [];
    const novoRel = (tipo, alvo, externo) => { const id = `rId${rels.length + 10}`; rels.push({ id, tipo, alvo, externo }); return id; };

    const run = (t, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.cor ? `<w:color w:val="${o.cor}"/>` : ''}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ''}${o.link ? '<w:rStyle w:val="Hyperlink"/>' : ''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
    const par = (conteudo, o = {}) => `<w:p><w:pPr>${o.estilo ? `<w:pStyle w:val="${o.estilo}"/>` : ''}${o.tab ? '<w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs>' : ''}${o.recuo ? '<w:ind w:left="284" w:hanging="227"/>' : ''}${o.depois != null || o.antes ? `<w:spacing${o.antes ? ` w:before="${o.antes}"` : ''}${o.depois != null ? ` w:after="${o.depois}"` : ''}/>` : ''}${o.manter ? '<w:keepNext/>' : ''}</w:pPr>${conteudo}</w:p>`;
    const link = (texto, href) => `<w:hyperlink r:id="${novoRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', href, true)}">${run(texto, { link: true })}</w:hyperlink>`;
    const descricao = (t) => String(t || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = /^[-•*–]\s*(.+)$/.exec(l);
      return m ? par(run('•\t') + run(m[1]), { recuo: true, depois: 40 }) : par(run(l), { depois: 60 });
    }).join('');
    const titulo = (t) => par(run(t), { estilo: 'Heading1' });

    let corpo = '';

    if (!opcoes.carta && p.photo && /^data:image\/(jpeg|png);base64,/.test(p.photo)) {
      const ext = p.photo.startsWith('data:image/png') ? 'png' : 'jpeg';
      const id = novoRel('http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', `media/foto.${ext}`);
      const emu = 1080000; // 3 cm
      corpo += `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu}" cy="${emu}"/><wp:docPr id="1" name="Foto"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="foto.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu}" cy="${emu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    }

    corpo += par(run(p.fullName || 'Currículo'), { estilo: 'Title' });
    if (!opcoes.carta && p.headline) corpo += par(run(p.headline, { i: true, cor, sz: 26 }), { depois: 60 });
    if (!opcoes.carta && p.license) corpo += par(run('CNH: ', { cor: '666666' }) + run(p.license, { b: true }), { depois: 60 });
    if (!opcoes.carta && p.registro) corpo += par(run('Registro profissional: ', { cor: '666666' }) + run(p.registro, { b: true }), { depois: 60 });

    const contatos = [];
    if (p.phone) contatos.push(run(u.telefone(p.phone)));
    if (p.email) contatos.push(link(p.email, `mailto:${p.email}`));
    if (p.linkedin) {
      const semProt = p.linkedin.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
      contatos.push(link(semProt, `https://${semProt}`));
    }
    [p.site, p.site2].filter(Boolean).forEach((s) => {
      const semProt = s.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
      contatos.push(link(semProt, `https://${semProt}`));
    });
    const local = [p.neighborhood, p.city, p.state].filter(Boolean).join(', ');
    if (local) contatos.push(run(local));
    if (contatos.length) corpo += par(contatos.join(run('  ·  ', { cor: '888888' })), { depois: p.availability && !opcoes.carta ? 60 : 240 });
    if (!opcoes.carta && p.availability) corpo += par(run('Disponibilidade: ', { cor: '666666' }) + run(p.availability, { b: true }), { depois: 240 });

    if (opcoes.carta) {
      String(opcoes.carta).split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
        .forEach((b) => { corpo += par(b.split('\n').map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + run(l)).join(''), { depois: 200 }); });
    }
    if (!opcoes.carta && dados.objective) corpo += titulo('Objetivo') + descricao(dados.objective);

    if (!opcoes.carta) {
    const resultados = (dados.results || []).filter((r) => r.number || r.text);
    if (resultados.length) {
      corpo += titulo('Resultados');
      resultados.forEach((r) => { corpo += par(run(r.number, { b: true, cor, sz: 28 }) + run(`  ${r.text}`), { depois: 60 }); });
    }
    const exps = dados.experience.filter((e) => e.title || e.company || e.description);
    if (exps.length) {
      corpo += titulo('Experiência profissional');
      exps.forEach((e) => {
        const per = u.periodo(e.startDate, e.endDate, e.current, 'atual');
        corpo += par(run(e.title || e.company, { b: true }) + (per ? run('\t') + run(per, { cor: '666666' }) : ''), { tab: true, antes: 160, depois: 0, manter: true });
        if (e.title && e.company) corpo += par(run(e.company, { i: true, cor }), { depois: 60, manter: !!e.description });
        corpo += descricao(e.description);
      });
    }

    const pausa = dados.careerBreak || {};
    if (pausa.text || pausa.period) {
      corpo += titulo('Pausa na carreira');
      if (pausa.period) corpo += par(run(pausa.period, { b: true }), { depois: 40, manter: true });
      corpo += descricao(pausa.text);
    }

    const projetos = (dados.projects || []).filter((x) => x.name || x.description);
    if (projetos.length) {
      corpo += titulo('Projetos');
      projetos.forEach((x) => {
        corpo += par(run(x.name, { b: true }) + (x.tech ? run('\t') + run(x.tech, { cor: '666666' }) : ''), { tab: true, antes: 120, depois: 0, manter: true });
        corpo += descricao(x.description);
        if (x.link) {
          const semProt = x.link.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
          corpo += par(link(semProt, `https://${semProt}`), { depois: 60 });
        }
      });
    }

    const forms = dados.education.filter((e) => e.degree || e.school);
    if (forms.length) {
      corpo += titulo('Formação');
      forms.forEach((e) => {
        const per = u.periodo(e.startYear, e.endYear, e.current, 'em andamento');
        corpo += par(run(e.degree || e.school, { b: true }) + (per ? run('\t') + run(per, { cor: '666666' }) : ''), { tab: true, depois: 0, manter: true });
        if (e.degree && e.school) corpo += par(run(e.school, { i: true, cor }), { depois: e.current && e.term ? 0 : 120 });
        if (e.current && e.term) corpo += par(run(e.term, { cor: '666666' }), { depois: 120 });
      });
    }

    const cursos = dados.courses.filter((c) => c.name);
    if (cursos.length) {
      corpo += titulo('Cursos e certificações');
      cursos.forEach((c) => {
        corpo += par(run(c.name, { b: true }) + ([c.school, c.hours, c.year].filter(Boolean).length ? run(` — ${[c.school, c.hours, c.year].filter(Boolean).join(', ')}`) : ''), { depois: 60 });
      });
    }

    const lista3 = (arr, tituloSecao, a, b, c) => {
      const itens = (arr || []).filter((i) => i[a]);
      if (!itens.length) return;
      corpo += titulo(tituloSecao);
      itens.forEach((i) => { corpo += par(run(i[a], { b: true }) + ([i[b], i[c]].filter(Boolean).length ? run(` — ${[i[b], i[c]].filter(Boolean).join(', ')}`) : ''), { depois: 60 }); });
    };
    lista3(dados.certifications, 'Certificações', 'name', 'issuer', 'valid');
    const pubs = String(dados.publications || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (pubs.length) {
      corpo += titulo('Publicações');
      pubs.forEach((l, i) => { corpo += par(run(`${i + 1}.\t`) + run(l), { recuo: true, depois: 60 }); });
    }
    lista3(dados.grants, 'Bolsas e prêmios', 'name', 'issuer', 'period');

    const prep = M().preparar(dados, {});
    // preparar() devolve o texto escapado para HTML; aqui voltamos ao texto puro.
    const puro = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    if (prep.grupos.length) {
      corpo += titulo('Habilidades');
      prep.grupos.forEach((g) => { corpo += par(run(`${puro(g.nome)}: `, { b: true }) + run(g.itens.map(puro).join('  ·  ')), { depois: 40 }); });
    } else if (prep.habilidades.length) {
      corpo += titulo('Habilidades');
      corpo += par(run(prep.habilidades.map(puro).join('  ·  ')));
    }

    const idiomas = dados.languages.filter((l) => l.name);
    if (idiomas.length) {
      corpo += titulo('Idiomas');
      idiomas.forEach((l) => { corpo += par(run(l.name, { b: true }) + (l.level ? run(` — ${l.level}`) : ''), { depois: 40 }); });
    }

    }

    // Fonte escolhida: o Word usa se estiver instalada; se não, troca por uma parecida.
    const fonteWord = x(M().fonte(dados.fonte).familia ? M().fonte(dados.fonte).nome : 'Calibri');
    const documento = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${corpo}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;

    const estilos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${fonteWord}" w:hAnsi="${fonteWord}" w:eastAsia="${fonteWord}" w:cs="${fonteWord}"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/></w:pPr><w:rPr><w:b/><w:color w:val="${cor}"/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="${cor}"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:caps/><w:color w:val="${cor}"/><w:spacing w:val="10"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="${cor}"/><w:u w:val="single"/></w:rPr></w:style>
</w:styles>`;

    const arquivos = [
      { nome: '[Content_Types].xml', conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
      { nome: '_rels/.rels', conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
      { nome: 'docProps/core.xml', conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(p.fullName ? `Currículo - ${p.fullName}` : 'Currículo')}</dc:title><dc:creator>${x(p.fullName || 'JobFrame')}</dc:creator><dc:language>pt-BR</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>` },
      { nome: 'word/document.xml', conteudo: documento },
      { nome: 'word/styles.xml', conteudo: estilos },
      { nome: 'word/_rels/document.xml.rels', conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.map((r) => `<Relationship Id="${r.id}" Type="${r.tipo}" Target="${x(r.alvo)}"${r.externo ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>` },
    ];
    const relFoto = rels.find((r) => r.alvo.startsWith('media/'));
    if (relFoto) {
      const base64 = p.photo.split(',')[1];
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      arquivos.push({ nome: `word/${relFoto.alvo}`, conteudo: bytes });
    }
    const nome = `${opcoes.carta ? 'carta' : 'curriculo'}-${D().nomeDeArquivo(p.fullName, 'jobframe')}.docx`;
    D().baixarBlob(zip(arquivos), nome);
    return nome;
  }

  window.JF = window.JF || {};
  window.JF.exportar = { pdf, imprimir, imagem, word, _zip: zip, _crc32: crc32 };
})();
