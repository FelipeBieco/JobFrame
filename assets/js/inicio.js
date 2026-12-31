(function () {
  'use strict';
  const JF = window.JF;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const ETAPAS = ['Pessoal', 'Objetivo', 'Experiência', 'Formação', 'Habilidades', 'Idiomas', 'Foto', 'Modelo', 'Baixar'];
  const poucoMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-a11y-sem-animacao');

  const base = { versao: 2, cor: JF.dados.COR_PADRAO, fonte: 'padrao', courses: [], languages: [] };
  const EXEMPLOS = {
    mariana: { ...base, personal: { fullName: 'Mariana Alves Costa', email: 'mariana@email.com', phone: '11987654321', linkedin: 'linkedin.com/in/mariana', neighborhood: '', city: 'São Paulo', state: 'SP', photo: '' },
      objective: 'Analista financeira com 8 anos de experiência em conciliação, fechamento contábil e relatórios gerenciais.',
      experience: [
        { title: 'Analista Financeira Sênior', company: 'Grupo Horizonte', startDate: '2021-06', endDate: '', current: true, description: '- Reduzi o fechamento mensal de 8 para 5 dias úteis\n- Implantei painel de fluxo de caixa usado pela diretoria\n- Lidero 2 analistas' },
        { title: 'Analista Financeira', company: 'Contábil Silva & Associados', startDate: '2018-03', endDate: '2021-05', current: false, description: '- Conciliação bancária de 40 contas\n- Apuração de impostos de 15 clientes' },
        { title: 'Assistente Administrativa', company: 'Distribuidora Paulista', startDate: '2016-01', endDate: '2018-02', current: false, description: '- Contas a pagar e a receber' }],
      education: [{ degree: 'MBA em Finanças Corporativas', school: 'Fundação Escola de Comércio', startYear: '2022-02', endYear: '2023-12', current: false }, { degree: 'Ciências Contábeis', school: 'Universidade Paulista', startYear: '2014-02', endYear: '2017-12', current: false }],
      courses: [{ name: 'Power BI para finanças', school: 'Escola de Dados', hours: '40 h', year: '2022' }],
      skills: 'Excel avançado, Power BI, SAP FI, Conciliação bancária, Fechamento contábil, Liderança', languages: [{ name: 'Inglês', level: 'Avançado' }, { name: 'Espanhol', level: 'Intermediário' }] },
    lucas: { ...base, personal: { fullName: 'Lucas Ferreira Santos', email: 'lucas.fsantos@email.com', phone: '11945671234', linkedin: '', neighborhood: '', city: 'Guarulhos', state: 'SP', photo: '' },
      objective: 'Conseguir meu primeiro emprego como jovem aprendiz na área administrativa, com responsabilidade e vontade de aprender.',
      experience: [{ title: 'Voluntário', company: 'Biblioteca comunitária do bairro', startDate: '2024-03', endDate: '', current: true, description: '- Organizei o acervo de 1.200 livros por assunto\n- Ajudo crianças em atividades de leitura aos sábados' }],
      education: [{ degree: 'Ensino Médio', school: 'E.E. Prof. Carlos Lima', startYear: '2022-02', endYear: '2024-12', current: false }],
      courses: [{ name: 'Informática Básica', school: 'Escola Técnica Municipal', hours: '60 h', year: '2024' }, { name: 'Atendimento ao cliente', school: 'Curso on-line', hours: '20 h', year: '2025' }],
      skills: 'Word e Excel básico, Digitação rápida, Organização, Trabalho em equipe', languages: [{ name: 'Inglês', level: 'Básico' }] },
    rosangela: { ...base, personal: { fullName: 'Rosângela Aparecida Souza', email: 'rosangela.souza@email.com', phone: '21981234567', linkedin: '', neighborhood: '', city: 'Nova Iguaçu', state: 'RJ', photo: '' },
      objective: 'Atuar em limpeza e serviços gerais, com 12 anos de experiência em limpeza hospitalar e de condomínios.',
      experience: [
        { title: 'Auxiliar de limpeza', company: 'Clínica São Lucas', startDate: '2018-02', endDate: '', current: true, description: '- Limpeza e desinfecção de quartos e centro cirúrgico seguindo protocolo\n- Controle do estoque de produtos' },
        { title: 'Auxiliar de serviços gerais', company: 'Condomínio Jardim das Flores', startDate: '2013-05', endDate: '2018-01', current: false, description: '- Limpeza de áreas comuns, jardinagem e pequenos reparos' }],
      education: [{ degree: 'Ensino Fundamental', school: 'E.M. Rui Barbosa', startYear: '', endYear: '', current: false }],
      courses: [{ name: 'NR-32 · Segurança em serviços de saúde', school: 'Clínica São Lucas', year: '2019' }],
      skills: 'CNH categoria B, Disponível para turnos e fins de semana, Limpeza hospitalar, Máquina lavadora de piso' },
  };
  // Página pública: do criador, nunca telefone, endereço nem cidade; a localização é só o estado.
  EXEMPLOS.felipe = { ...base, personal: { fullName: 'Felipe Gustavo Bieco', email: '', phone: '', linkedin: 'linkedin.com/in/felipe-bieco-879893324', neighborhood: '', city: '', state: 'SP', photo: '' },
    objective: 'Desenvolvedor web com foco em acessibilidade e experiência do usuário, com formação em Gestão da TI e em Investigação Forense e Perícia Criminal.',
    experience: [
      { title: 'Desenvolvedor Web', company: 'Grupo Planeta Ferramentas', startDate: '', endDate: '', current: false, description: '- Planejamento, prototipação e execução do site institucional, dos requisitos à entrega\n- Seções dinâmicas para facilitar manutenção, com HTML, CSS e JavaScript\n- Levantamento de necessidades e validação direto com os responsáveis' },
      { title: 'Desenvolvedor Web', company: 'Lions Clube de Tatuí', startDate: '', endDate: '', current: false, description: '- Site institucional acessível para a comunidade, seguindo ARIA e WCAG\n- Interface responsiva (mobile first) com foco na experiência do usuário\n- Versionamento de código e atualizações contínuas' }],
    education: [
      { degree: 'Gestão da Tecnologia da Informação', school: 'FATEC Tatuí', startYear: '', endYear: '', current: false },
      { degree: 'Investigação Forense e Perícia Criminal', school: 'Unicesumar Tatuí', startYear: '', endYear: '', current: false },
      { degree: 'Técnico em Desenvolvimento de Sistemas', school: 'ETEC Sales Gomes', startYear: '', endYear: '', current: false },
      { degree: 'Técnico em Farmácia e Técnico em Química', school: 'ETEC Sales Gomes', startYear: '', endYear: '', current: false }],
    courses: [],
    skills: 'JavaScript (ES6+), HTML5, CSS3, React.js, Node.js, Git e GitHub, APIs REST, Acessibilidade (ARIA e WCAG), Mobile first', languages: [] };

  EXEMPLOS.felipe.personal.headline = 'Desenvolvedor web';
  // Nicolas e Bruno autorizaram o uso, com dados do LinkedIn deles. Como no do criador: sem e-mail, telefone nem cidade.
  EXEMPLOS.nicolas = { ...base, personal: { fullName: 'Nicolas Ferreira Candido', headline: 'Bacharel em Direito', email: '', phone: '', linkedin: 'linkedin.com/in/nicolas-f-candido', neighborhood: '', city: '', state: 'SP', photo: '' },
    objective: 'Bacharel em Direito, com pós-graduação em Direito Internacional e mais de três anos de estágio em vara cível. Interesse em direito internacional, cooperação e políticas públicas.',
    experience: [
      { title: 'Estagiário', company: '3ª Vara Cível · TJSP', startDate: '2023-03', endDate: '', current: true, description: '- Pesquisa jurídica e legislativa\n- Apoio em processos de litígio civil\n- Redação e organização de documentos' },
      { title: 'Aprendiz', company: 'Auto Parts', startDate: '2023-07', endDate: '2023-07', current: false, description: '' }],
    education: [
      { degree: 'Especialização em Diplomacia, Políticas Públicas e Cooperação Internacional', school: 'UNINTER', startYear: '2025-07', endYear: '2026-02', current: false },
      { degree: 'Pós-graduação em Direito Internacional Contemporâneo', school: 'UNINTER', startYear: '2024-03', endYear: '2025-07', current: false },
      { degree: 'Bacharelado em Direito', school: 'FAESB · Faculdade de Ensino Superior Santa Bárbara', startYear: '2019-02', endYear: '2023-12', current: false },
      { degree: 'Técnico em Desenvolvimento de Sistemas', school: 'ETEC Sales Gomes', startYear: '2025-02', endYear: '2026-08', current: false }],
    skills: 'Pesquisa jurídica, Pesquisa legislativa, Redação, Litígios civis, Direito internacional, Políticas públicas, Comércio internacional, Direito aduaneiro, Organização',
    languages: [{ name: 'Inglês', level: 'Avançado' }] };
  EXEMPLOS.bruno = { ...base, personal: { fullName: 'Bruno Moraes Moreira', headline: 'Desenvolvedor full stack júnior', email: '', phone: '', linkedin: 'linkedin.com/in/brunomoraism', neighborhood: '', city: '', state: 'SP', photo: '' },
    objective: 'Desenvolvedor full stack júnior, com prática em JavaScript, React, Node.js e MySQL. Quero crescer em equipes de desenvolvimento, no front-end e no back-end, escrevendo código limpo.',
    experience: [{ title: 'Aprendiz em Engenharia de Software e Arquitetura', company: 'Grupo One7', startDate: '2026-10', endDate: '', current: true, description: '' }],
    education: [
      { degree: 'Tecnologia em Gestão da Tecnologia da Informação', school: 'Fatec Tatuí', startYear: '2026-02', endYear: '2028-12', current: true },
      { degree: 'Técnico em Desenvolvimento de Sistemas', school: 'ETEC Sales Gomes', startYear: '2025-02', endYear: '2026-06', current: false }],
    courses: [],
    skills: 'JavaScript, React, Node.js, MySQL, Lógica de programação (Pascal e C), Gestão de projetos, Trabalho em equipe, Comunicação, Oratória',
    languages: [] };
  // Pessoas fictícias: nomes, empresas, OAB e COREN são inventados.
  const pess = (nome, cargo, email, phone, city, state, extra) => ({ fullName: nome, headline: cargo, email, phone, linkedin: '', site: '', site2: '', registro: '', neighborhood: '', city, state, photo: '', ...extra });
  Object.assign(EXEMPLOS, {
    ricardo: { ...base, personal: pess('Ricardo Menezes Prado', 'Diretor de Operações', 'ricardo.prado@email.com', '11991234567', 'Campinas', 'SP', { linkedin: 'linkedin.com/in/ricardoprado' }),
      objective: 'Executivo de operações com 18 anos em indústria e logística. Liderou fábricas com até 600 pessoas, reestruturou cadeias de suprimento e entregou ganhos de margem sustentados.',
      results: [{ number: 'R$ 42 mi', text: 'de redução de custo em 3 anos' }, { number: '600', text: 'pessoas lideradas em 2 plantas' }, { number: '+9 p.p.', text: 'de margem operacional' }],
      experience: [
        { title: 'Diretor de Operações', company: 'Grupo Tecnar · indústria de embalagens', startDate: '2019-03', endDate: '', current: true, description: '- Responde ao CEO por 2 fábricas, logística e compras (orçamento de R$ 180 mi)\n- Programa de eficiência que reduziu R$ 42 mi em custos\n- Zerou acidentes com afastamento em 2023' },
        { title: 'Gerente Industrial', company: 'Plastipack do Brasil', startDate: '2013-02', endDate: '2019-02', current: false, description: '- Abertura da planta de Itupeva: da obra a 220 pessoas\n- OEE de 61% para 78%' },
        { title: 'Coordenador de Produção', company: 'Alcon Embalagens', startDate: '2007-01', endDate: '2013-01', current: false, description: '- Implantação do Lean em 4 linhas' }],
      education: [{ degree: 'MBA Executivo', school: 'Fundação Dom Cabral', startYear: '2015-03', endYear: '2016-12', current: false }, { degree: 'Engenharia de Produção', school: 'Unicamp', startYear: '2002-02', endYear: '2006-12', current: false }],
      skills: 'Gestão de P&L, Lean e Seis Sigma (Black Belt), Supply chain, Fusões e integração, Gestão de pessoas', languages: [{ name: 'Inglês', level: 'Fluente' }, { name: 'Espanhol', level: 'Avançado' }] },
    thiago: { ...base, cor: '#0F4D3F', personal: pess('Thiago Nakamura', 'Desenvolvedor Back-end', 'thiago.nakamura@email.com', '41988776655', 'Curitiba', 'PR', { site: 'github.com/tnakamura', site2: 'tnakamura.dev' }),
      objective: 'Desenvolvedor back-end com 5 anos em APIs e sistemas de pagamento. Gosto de código testado, bem documentado e de medir antes de otimizar.',
      skills: 'Linguagens: Python, Go, TypeScript, SQL\nFrameworks: Django, FastAPI, Node.js\nInfra e dados: PostgreSQL, Redis, Docker, AWS, GitHub Actions',
      projects: [{ name: 'fila-leve', link: 'github.com/tnakamura/fila-leve', tech: 'Python · Redis', description: 'Biblioteca de filas para Python com 1,2 mil estrelas no GitHub.' },
        { name: 'API de boletos', link: '', tech: 'Go · PostgreSQL', description: 'Emissão e baixa de boletos para 300 lojas, 2 milhões de requisições por dia.' }],
      experience: [
        { title: 'Desenvolvedor Back-end Pleno', company: 'PagaFácil', startDate: '2022-04', endDate: '', current: true, description: '- Reduzi a latência da API de pagamentos de 480 para 120 ms\n- Migrei 14 serviços para contêineres' },
        { title: 'Desenvolvedor Júnior', company: 'Sistemas Araucária', startDate: '2020-02', endDate: '2022-03', current: false, description: '- Sistema de agendamento usado por 40 clínicas' }],
      certifications: [{ name: 'AWS Certified Developer – Associate', issuer: 'Amazon Web Services', valid: '2024' }, { name: 'PCAP · Python', issuer: 'Python Institute', valid: '2021' }],
      education: [{ degree: 'Análise e Desenvolvimento de Sistemas', school: 'UTFPR', startYear: '2017-02', endYear: '2020-12', current: false }],
      languages: [{ name: 'Inglês', level: 'Avançado' }] },
    juliana: { ...base, cor: '#6B1E2E', personal: pess('Juliana Ribeiro Matos', 'Enfermeira', 'juliana.matos@email.com', '11976543210', 'Santo André', 'SP', { registro: 'COREN-SP 123.456' }),
      objective: 'Enfermeira com 7 anos em terapia intensiva adulta. Experiência em pacientes críticos, protocolos de sepse e preceptoria de estagiários.',
      experience: [
        { title: 'Enfermeira assistencial · UTI adulto', company: 'Hospital Estadual de Santo André', startDate: '2020-03', endDate: '', current: true, description: '- Cuidado de 2 a 3 pacientes críticos por plantão (escala 12 × 36)\n- Membro do time de resposta rápida\n- Preceptora de 6 estagiários por semestre' },
        { title: 'Enfermeira · Pronto-socorro', company: 'Hospital Municipal de Mauá', startDate: '2018-02', endDate: '2020-02', current: false, description: '- Classificação de risco (Manchester) em PS com 300 atendimentos por dia' }],
      education: [{ degree: 'Especialização em Terapia Intensiva', school: 'Faculdade Albert Einstein', startYear: '2020-03', endYear: '2021-12', current: false }, { degree: 'Bacharelado em Enfermagem', school: 'Universidade Federal de São Paulo', startYear: '2013-02', endYear: '2017-12', current: false }],
      certifications: [{ name: 'ACLS · Suporte avançado de vida', issuer: 'American Heart Association', valid: 'válido até 2026' }, { name: 'BLS · Suporte básico de vida', issuer: 'American Heart Association', valid: 'válido até 2026' }, { name: 'Cateter central de inserção periférica (PICC)', issuer: '', valid: '2022' }],
      skills: 'Ventilação mecânica, Drogas vasoativas, Prontuário eletrônico, Hemodiálise contínua', languages: [{ name: 'Inglês', level: 'Intermediário' }] },
    paulo: { ...base, cor: '#1E3A5F', personal: pess('Paulo Henrique Duarte', 'Mestre em Química', 'paulo.duarte@email.com', '16992345678', 'São Carlos', 'SP', { site: 'lattes.cnpq.br/1234567890', site2: '0000-0002-1234-5678' }),
      objective: 'Químico com mestrado em catálise. Pesquisa em materiais para tratamento de água, com experiência em docência no ensino superior.',
      education: [{ degree: 'Mestrado em Química', school: 'UFSCar · orientadora: Profa. Dra. Helena Campos', startYear: '2022-03', endYear: '2024-08', current: false }, { degree: 'Bacharelado e Licenciatura em Química', school: 'UNESP Araraquara', startYear: '2017-02', endYear: '2021-12', current: false }],
      publications: 'DUARTE, P. H.; CAMPOS, H. Óxidos de ferro suportados para degradação de corantes. Química Nova, v. 47, 2024.\nDUARTE, P. H. et al. Catalisadores de baixo custo para tratamento de efluentes têxteis. Journal of Environmental Chemical Engineering, v. 11, 2023.\nApresentação oral: Reunião Anual da Sociedade Brasileira de Química, 2023.',
      grants: [{ name: 'Bolsa de mestrado', issuer: 'CAPES', period: '2022 – 2024' }, { name: 'Iniciação científica', issuer: 'FAPESP', period: '2019 – 2021' }],
      experience: [
        { title: 'Professor substituto · Química Geral', company: 'UFSCar', startDate: '2024-09', endDate: '', current: true, description: '- 2 turmas de graduação por semestre (80 alunos)' },
        { title: 'Estágio docência', company: 'UFSCar', startDate: '2023-03', endDate: '2023-07', current: false, description: '- Aulas práticas de laboratório' }],
      skills: 'Espectroscopia UV-Vis e FTIR, Difração de raios X, Origin e Python para análise', languages: [{ name: 'Inglês', level: 'Avançado' }, { name: 'Francês', level: 'Básico' }] },
    bianca: { ...base, cor: '#B45309', personal: pess('Bianca Lopes', 'Designer gráfica', 'oi@bianca.design', '31987651122', 'Belo Horizonte', 'MG', { site: 'bianca.design', site2: 'behance.net/bialopes' }),
      objective: 'Designer com 6 anos em identidade visual e campanhas. Trabalho do conceito à arte final, com marcas regionais e agências.',
      projects: [{ name: 'Café Serra Azul', link: 'bianca.design/serra-azul', tech: 'Identidade · embalagem', description: 'Nova marca e embalagens; vendas no varejo subiram 30% no primeiro ano.' },
        { name: 'Festival Arte na Praça', link: 'bianca.design/arte-na-praca', tech: 'Campanha · redes', description: 'Campanha com 40 peças, do cartaz às redes sociais.' },
        { name: 'Clínica Viver', link: '', tech: 'Sinalização', description: 'Sinalização e materiais impressos de 3 unidades.' },
        { name: 'Feira do Livro BH', link: '', tech: 'Editorial', description: 'Catálogo de 64 páginas e peças para 12 editoras.' }],
      experience: [
        { title: 'Designer sênior', company: 'Agência Ponto Mineiro', startDate: '2021-05', endDate: '', current: true, description: '- Lidera a criação de 8 contas\n- Mentora de 2 designers júnior' },
        { title: 'Designer', company: 'Estúdio Lumen', startDate: '2019-02', endDate: '2021-04', current: false, description: '- Identidades para 20 pequenas empresas' }],
      skills: 'Illustrator, Photoshop, InDesign, Figma, After Effects, Tipografia', education: [{ degree: 'Design Gráfico', school: 'UEMG · Escola de Design', startYear: '2015-02', endYear: '2019-12', current: false }],
      languages: [{ name: 'Inglês', level: 'Avançado' }] },
  });

  Object.assign(EXEMPLOS, {
    edson: { ...base, cor: '#B45309', personal: pess('Edson Pereira da Silva', 'Operador de empilhadeira', 'edson.silva@email.com', '11954321098', 'Cajamar', 'SP', { availability: 'Turnos (inclusive 3º turno) e fins de semana · início imediato' }),
      objective: 'Operador de empilhadeira com 7 anos em centros de distribuição. Cuidadoso com carga e segurança, acostumado a metas de expedição.',
      certifications: [{ name: 'NR-11 · Operação de empilhadeira', issuer: 'Senai', valid: 'reciclagem em 2025' }, { name: 'NR-35 · Trabalho em altura', issuer: 'Senai', valid: '2024' }, { name: 'NR-12 · Segurança em máquinas', issuer: 'Mercado Rápido', valid: '2023' }],
      experience: [
        { title: 'Operador de empilhadeira', company: 'Mercado Rápido Distribuição', startDate: '2021-04', endDate: '', current: true, description: '- Carga e descarga de 25 carretas por turno\n- Endereçamento no WMS com coletor de dados\n- 3 anos sem avaria registrada' },
        { title: 'Auxiliar de logística', company: 'Transportadora Rota Sul', startDate: '2018-02', endDate: '2021-03', current: false, description: '- Separação e conferência de pedidos\n- Inventário mensal do estoque' }],
      skills: 'Empilhadeira elétrica e a combustão, Paleteira elétrica, Coletor de dados e WMS, Conferência de carga, CNH categoria B',
      education: [{ degree: 'Ensino médio completo', school: 'E.E. Benedito Ribeiro', startYear: '', endYear: '2014-12', current: false }] },
    patricia: { ...base, cor: '#BE123C', personal: pess('Patrícia Gomes Rocha', 'Consultora de vendas', 'patricia.rocha@email.com', '71988123456', 'Salvador', 'BA', { availability: 'Escala 6 × 1, fins de semana e feriados' }),
      objective: 'Vendedora com 6 anos em loja e supermercado. Gosto de atender bem, conhecer o cliente e bater meta sem empurrar produto.',
      results: [{ number: '112%', text: 'da meta, na média de 2025' }, { number: 'Top 3', text: 'entre 18 vendedores da rede' }, { number: '4,9', text: 'de nota no atendimento' }],
      experience: [
        { title: 'Consultora de vendas', company: 'Bela Moda · Shopping da Bahia', startDate: '2022-03', endDate: '', current: true, description: '- Atendimento, venda e pós-venda pelo WhatsApp da loja\n- Organização de vitrine e reposição\n- Treino as vendedoras novas' },
        { title: 'Operadora de caixa', company: 'Supermercado Bom Preço', startDate: '2019-05', endDate: '2022-02', current: false, description: '- Caixa e fechamento sem diferença\n- Atendimento no balcão de trocas' }],
      skills: 'Venda consultiva, Atendimento ao cliente, Caixa e PDV, Vitrine e reposição, Redes sociais da loja',
      courses: [{ name: 'Técnicas de vendas', school: 'Sebrae', hours: '16 h', year: '2023' }, { name: 'Atendimento ao cliente', school: 'Senac', hours: '20 h', year: '2021' }],
      education: [{ degree: 'Ensino médio completo', school: 'Colégio Estadual Severino Vieira', startYear: '', endYear: '2016-12', current: false }] },
    sandra: { ...base, cor: '#0F766E', personal: pess('Sandra Regina Oliveira', 'Auxiliar administrativa', 'sandra.oliveira@email.com', '16991234567', 'Ribeirão Preto', 'SP', {}),
      objective: 'Voltar à área administrativa, com 9 anos de experiência em rotinas de escritório, atendimento e controle de documentos.',
      careerBreak: { period: '2020 – 2024', text: 'Cuidei da minha família. Nesse tempo fiz o curso de Excel avançado e ajudei, como voluntária, na contabilidade da associação do bairro.' },
      courses: [{ name: 'Excel avançado', school: 'Senac', hours: '40 h', year: '2023' }, { name: 'Rotinas de RH e departamento pessoal', school: 'Curso on-line', hours: '20 h', year: '2024' }],
      experience: [
        { title: 'Auxiliar administrativa', company: 'Construtora Horizonte', startDate: '2013-03', endDate: '2020-02', current: false, description: '- Contas a pagar e emissão de notas\n- Controle de contratos e documentos de 12 obras\n- Atendimento a fornecedores' },
        { title: 'Recepcionista', company: 'Clínica Bem-Estar', startDate: '2011-01', endDate: '2013-02', current: false, description: '- Agenda de 6 médicos e atendimento' }],
      skills: 'Excel, Word, Emissão de notas fiscais, Arquivo e documentos, Atendimento',
      education: [{ degree: 'Técnico em Administração', school: 'Etec José Martimiano da Silva', startYear: '2008-02', endYear: '2009-12', current: false }] },
    rafael: { ...base, cor: '#1E3A8A', personal: pess('Rafael Monteiro', 'Analista de dados', 'rafael.monteiro@email.com', '81987654321', 'Recife', 'PE', { site: 'github.com/rafaelmonteiro' }),
      objective: 'Professor de Matemática há 9 anos, em transição para análise de dados. Levo estatística, o jeito de explicar números para quem não é da área e 2 anos usando Python e SQL em projetos próprios.',
      skills: 'Dados: Python (pandas), SQL, Power BI, Excel avançado\nDa sala de aula: Estatística, Apresentar resultados, Planejamento',
      projects: [{ name: 'Painel de evasão escolar', link: 'github.com/rafaelmonteiro/evasao', tech: 'Power BI · SQL', description: 'Cruza frequência e notas de 1.200 alunos; virou ferramenta da coordenação da escola.' },
        { name: 'Preços de imóveis do Recife', link: 'github.com/rafaelmonteiro/imoveis', tech: 'Python · pandas', description: 'Coleta e análise de 8 mil anúncios, com relatório por bairro.' }],
      courses: [{ name: 'Google Data Analytics', school: 'Coursera', year: '2024' }, { name: 'SQL para análise de dados', school: 'DIO', year: '2025' }],
      experience: [
        { title: 'Professor de Matemática', company: 'Escola Estadual Joaquim Nabuco', startDate: '2016-02', endDate: '', current: true, description: '- Turmas de ensino médio, 200 alunos por ano\n- Criei a planilha de notas usada por toda a escola' }],
      education: [{ degree: 'Licenciatura em Matemática', school: 'UFPE', startYear: '2011-02', endYear: '2015-12', current: false }],
      languages: [{ name: 'Inglês', level: 'Intermediário' }] },
    larissa: { ...base, cor: '#6D28D9', personal: pess('Larissa Mendes', 'Estudante de Administração', 'larissa.mendes@email.com', '51991234567', 'Porto Alegre', 'RS', { availability: '6 horas por dia, manhã ou tarde' }),
      objective: 'Estágio em administração ou finanças, para aplicar o que estudo em controle de custos e planilhas.',
      education: [{ degree: 'Administração', school: 'PUCRS', startYear: '2024-02', endYear: '', current: true, term: '5º semestre · formatura em dez/2027' },
        { degree: 'Ensino médio', school: 'Colégio Farroupilha', startYear: '2020-02', endYear: '2022-12', current: false }],
      experience: [
        { title: 'Diretora financeira', company: 'Empresa Júnior · PUCRS', startDate: '2025-03', endDate: '', current: true, description: '- Controle de caixa e orçamento de 6 projetos\n- Planilha de custos usada pela diretoria' },
        { title: 'Monitora de Matemática Financeira', company: 'PUCRS', startDate: '2024-08', endDate: '2025-02', current: false, description: '- Plantões de dúvidas para 2 turmas' }],
      projects: [{ name: 'Plano de negócios de uma cafeteria', link: '', tech: 'Disciplina de Empreendedorismo', description: '1º lugar na feira do curso, entre 14 grupos.' }],
      courses: [{ name: 'Excel intermediário', school: 'Fundação Bradesco', hours: '20 h', year: '2024' }],
      skills: 'Excel, Power BI básico, Apresentações, Organização, Trabalho em equipe',
      languages: [{ name: 'Inglês', level: 'Intermediário' }, { name: 'Espanhol', level: 'Básico' }] },
    marcia: { ...base, cor: '#B4413C', personal: pess('Márcia Helena Costa', 'Professora de Matemática', 'marcia.costa@email.com', '31991234567', 'Belo Horizonte', 'MG', {}),
      objective: 'Professora há 12 anos no Fundamental II e no Ensino Médio. Gosto de aula com problema do dia a dia e de acompanhar de perto quem tem mais dificuldade.',
      education: [{ degree: 'Especialização em Educação Matemática', school: 'PUC Minas', startYear: '2015-03', endYear: '2016-07', current: false },
        { degree: 'Licenciatura em Matemática', school: 'UFMG', startYear: '2008-03', endYear: '2012-12', current: false }],
      experience: [
        { title: 'Professora de Matemática', company: 'Escola Estadual Afonso Pena', startDate: '2014-02', endDate: '', current: true, description: '- 6 turmas do 8º ano ao 3º do Ensino Médio\n- Coordenação da olimpíada de Matemática da escola' },
        { title: 'Professora de Matemática e Física', company: 'Colégio Horizonte', startDate: '2012-02', endDate: '2013-12', current: false, description: '- Turmas do 9º ano e plantões de dúvidas' }],
      projects: [{ name: 'Matemática na feira', link: '', tech: '8º ano · 2024', description: 'Os alunos montaram o orçamento de uma barraca de verdade; 3 turmas, 90 alunos.' }],
      courses: [{ name: 'BNCC na prática', school: 'Secretaria de Educação de MG', hours: '40 h', year: '2023' }, { name: 'GeoGebra em sala de aula', school: 'Instituto Federal (on-line)', hours: '30 h', year: '2022' }],
      skills: 'Disciplinas: Matemática, Física\nNíveis: Fundamental II, Ensino Médio, EJA\nFerramentas: Google Sala de Aula, GeoGebra, Khan Academy',
      languages: [{ name: 'Espanhol', level: 'Intermediário' }] },
    andre: { ...base, cor: '#7A2E2E', personal: pess('André Luiz Figueiredo', 'Advogado trabalhista', 'andre.figueiredo@email.com', '11991234567', 'São Paulo', 'SP', { registro: 'OAB/SP 412.587' }),
      objective: 'Advogado trabalhista com 6 anos em contencioso empresarial e consultoria preventiva para indústria e varejo.',
      experience: [
        { title: 'Advogado associado', company: 'Figueiredo & Lima Advogados', startDate: '2019-02', endDate: '', current: true, description: '- Carteira de 180 processos ativos em 1ª e 2ª instância\n- Audiências, acordos e pareceres para 12 empresas clientes' },
        { title: 'Estagiário de Direito', company: 'Martins Advocacia', startDate: '2016-03', endDate: '2018-12', current: false, description: '- Pesquisa de jurisprudência e minutas de petições' }],
      education: [{ degree: 'Pós-graduação em Direito do Trabalho', school: 'PUC-SP', startYear: '2019-03', endYear: '2020-12', current: false },
        { degree: 'Direito', school: 'Universidade Presbiteriana Mackenzie', startYear: '2014-02', endYear: '2018-12', current: false }],
      publications: 'Teletrabalho depois da reforma: o que mudou na prática. Revista de Direito do Trabalho, 2023.',
      courses: [{ name: 'Compliance trabalhista', school: 'ESA OAB/SP', hours: '24 h', year: '2022' }],
      skills: 'Direito do Trabalho, Contencioso trabalhista, Consultoria preventiva, Negociação coletiva, Audiências',
      languages: [{ name: 'Inglês', level: 'Avançado' }] },
    claudio: { ...base, cor: '#9A3412', personal: pess('Cláudio Ferreira dos Anjos', 'Cozinheiro', 'claudio.anjos@email.com', '71991234567', 'Salvador', 'BA', { availability: 'Noites, fins de semana e feriados' }),
      objective: 'Cozinheiro de linha com 7 anos em restaurante e hotel. Ritmo de casa cheia, praça limpa e prato saindo no padrão.',
      skills: 'Cozinha baiana, Frutos do mar, Grelhados, Mise en place, Controle de estoque, Boas práticas de higiene',
      experience: [
        { title: 'Cozinheiro de linha', company: 'Restaurante Maré Alta', startDate: '2021-04', endDate: '', current: true, description: '- Praça de grelhados e frutos do mar, até 220 couverts por noite\n- Treino de 3 auxiliares novos' },
        { title: 'Auxiliar de cozinha', company: 'Hotel Sol da Bahia', startDate: '2018-02', endDate: '2021-03', current: false, description: '- Café da manhã e eventos para até 300 pessoas' }],
      courses: [{ name: 'Cozinheiro', school: 'SENAC Bahia', hours: '160 h', year: '2018' }, { name: 'Boas práticas na manipulação de alimentos', school: 'SENAC Bahia', hours: '16 h', year: '2023' }],
      education: [{ degree: 'Ensino médio', school: 'Colégio Estadual da Bahia', startYear: '2012-02', endYear: '2014-12', current: false }] },
    jose: { ...base, cor: '#CA8A04', personal: pess('José Carlos Pereira', 'Motorista de carreta', 'jose.pereira@email.com', '34991234567', 'Uberlândia', 'MG', { license: 'Categoria E · EAR · MOPP', availability: 'Viagens longas, inclusive com pernoite' }),
      objective: 'Motorista com 14 anos de estrada, carga seca e produtos perigosos, sem acidente com culpa.',
      experience: [
        { title: 'Motorista carreteiro', company: 'Transportes Cerrado', startDate: '2015-03', endDate: '', current: true, description: '- Rotas MG, SP e GO com carreta bitrem\n- Checklist, tacógrafo e entrega no prazo' },
        { title: 'Motorista de caminhão truck', company: 'Distribuidora Triângulo', startDate: '2010-05', endDate: '2015-02', current: false, description: '- Entregas para supermercados da região' }],
      courses: [{ name: 'MOPP (atualização)', school: 'SEST SENAT', hours: '16 h', year: '2024' }, { name: 'Direção defensiva', school: 'SEST SENAT', hours: '20 h', year: '2023' }, { name: 'Primeiros socorros', school: 'SEST SENAT', hours: '8 h', year: '2023' }],
      skills: 'Rastreador e telemetria, Amarração de carga, Manutenção básica, Rotas pelo celular',
      education: [{ degree: 'Ensino médio', school: 'Escola Estadual Bueno Brandão', startYear: '2003-02', endYear: '2005-12', current: false }] },
    helena: { ...base, cor: '#1D4ED8', personal: pess('Helena Batista Souza', 'Assistente administrativa', 'helena.souza@email.com', '41991234567', 'Curitiba', 'PR', {}),
      objective: 'Servidora pública há 8 anos, com prática em protocolo, licitações e atendimento ao cidadão.',
      education: [{ degree: 'Pós-graduação em Administração Pública', school: 'UFPR', startYear: '2018-03', endYear: '2019-12', current: false },
        { degree: 'Tecnologia em Gestão Pública', school: 'UTFPR', startYear: '2012-02', endYear: '2014-12', current: false }],
      experience: [
        { title: 'Assistente administrativa', company: 'Prefeitura Municipal de Curitiba', startDate: '2016-08', endDate: '', current: true, description: '- Protocolo e tramitação de processos no SEI\n- Apoio à comissão de licitação' },
        { title: 'Auxiliar de escritório', company: 'Contabilidade Paraná', startDate: '2011-03', endDate: '2016-07', current: false, description: '' }],
      courses: [{ name: 'Licitações e contratos (Lei 14.133)', school: 'ENAP', hours: '40 h', year: '2023' }, { name: 'Redação oficial', school: 'ENAP', hours: '30 h', year: '2022' }, { name: 'LGPD no setor público', school: 'ENAP', hours: '20 h', year: '2023' }, { name: 'Excel avançado', school: 'SENAC', hours: '24 h', year: '2021' }],
      skills: 'SEI, Protocolo, Redação oficial, Atendimento ao cidadão, Excel' },
    camila: { ...base, cor: '#0E7490', personal: pess('Camila Rodrigues Prado', 'Analista de Recursos Humanos', 'camila.prado@email.com', '61991234567', 'Brasília', 'DF', { linkedin: 'linkedin.com/in/camilaprado' }),
      objective: 'Analista de RH com 5 anos em recrutamento e treinamento, em empresas de 200 a 1.500 funcionários.',
      experience: [
        { title: 'Analista de RH pleno', company: 'Grupo Cerrado Alimentos', startDate: '2022-03', endDate: '', current: true, description: '- Recrutamento de 120 vagas por ano, do operacional à gerência\n- Programa de integração refeito com os gestores' },
        { title: 'Assistente de RH', company: 'Clínica Vida Plena', startDate: '2019-06', endDate: '2022-02', current: false, description: '- Folha de ponto, benefícios e treinamentos obrigatórios' }],
      education: [{ degree: 'Psicologia', school: 'UnB', startYear: '2014-03', endYear: '2018-12', current: false }],
      courses: [{ name: 'People Analytics', school: 'FGV (on-line)', hours: '30 h', year: '2024' }, { name: 'Entrevista por competências', school: 'ABRH-DF', hours: '16 h', year: '2022' }],
      skills: 'Recrutamento e seleção, Entrevista por competências, Treinamento, Gupy, Excel, Comunicação',
      languages: [{ name: 'Inglês', level: 'Intermediário' }, { name: 'Libras', level: 'Básico' }] },
    fernanda: { ...base, cor: '#BE185D', personal: pess('Fernanda Lima Rocha', 'Coordenadora de marketing', 'fernanda.rocha@email.com', '81991234567', 'Recife', 'PE', {}),
      objective: 'Comecei como estagiária e cheguei à coordenação de marketing em 9 anos, sempre perto de vendas e de dados.',
      experience: [
        { title: 'Coordenadora de marketing', company: 'Rede Boa Praça Supermercados', startDate: '2022-01', endDate: '', current: true, description: '- Equipe de 5 pessoas e verba anual de R$ 2 milhões\n- Programa de fidelidade com 180 mil clientes' },
        { title: 'Analista de marketing', company: 'Rede Boa Praça Supermercados', startDate: '2019-02', endDate: '2021-12', current: false, description: '- Campanhas de encarte, rádio e redes sociais' },
        { title: 'Assistente de marketing', company: 'Agência Mangue', startDate: '2017-03', endDate: '2019-01', current: false, description: '' },
        { title: 'Estagiária de comunicação', company: 'Agência Mangue', startDate: '2016-02', endDate: '2017-02', current: false, description: '' }],
      education: [{ degree: 'MBA em Marketing Digital', school: 'FGV', startYear: '2020-03', endYear: '2021-09', current: false },
        { degree: 'Publicidade e Propaganda', school: 'UFPE', startYear: '2013-03', endYear: '2017-07', current: false }],
      skills: 'Planejamento de campanhas, Google Ads, Meta Ads, CRM, Gestão de equipe, Excel',
      languages: [{ name: 'Inglês', level: 'Avançado' }] },
    roberto: { ...base, cor: '#14532D', personal: pess('Roberto Antunes Vieira', 'Diretor de operações', 'roberto.vieira@email.com', '11981234567', 'Campinas', 'SP', { linkedin: 'linkedin.com/in/robertoavieira' }),
      objective: 'Executivo de operações com 22 anos em indústria de bens de consumo. Liderei 3 fábricas, 1.400 pessoas e a implantação de manufatura enxuta em duas companhias.',
      results: [{ number: 'R$ 48 mi', text: 'de redução de custo em 3 anos' }, { number: '+31%', text: 'de produtividade por linha' }, { number: '0,8', text: 'taxa de acidentes (antes 3,2)' }],
      skills: 'Operações industriais, Manufatura enxuta, Gestão de P&L, Cadeia de suprimentos, Segurança do trabalho, Liderança de grandes equipes',
      experience: [
        { title: 'Diretor de operações', company: 'Alimentos Serra Verde S.A.', startDate: '2018-04', endDate: '', current: true, description: '- Responsável por 3 fábricas, 1.400 funcionários e orçamento de R$ 320 milhões\n- Programa de manufatura enxuta: R$ 48 milhões de economia em 3 anos\n- Reestruturação do planejamento de demanda com vendas e finanças' },
        { title: 'Gerente industrial', company: 'Bebidas Paulista Ltda.', startDate: '2012-01', endDate: '2018-03', current: false, description: '- Fábrica de 450 pessoas, 3 turnos\n- Nova linha de envase entregue 2 meses antes do prazo\n- Certificação ISO 9001 e FSSC 22000' },
        { title: 'Coordenador de produção', company: 'Bebidas Paulista Ltda.', startDate: '2008-02', endDate: '2011-12', current: false, description: '- Supervisão de 6 linhas e 120 operadores' },
        { title: 'Engenheiro de processos', company: 'Higiene Total Indústria', startDate: '2004-03', endDate: '2008-01', current: false, description: '- Projetos de melhoria contínua e redução de perdas' },
        { title: 'Trainee de engenharia', company: 'Higiene Total Indústria', startDate: '2002-07', endDate: '2004-02', current: false, description: '' }],
      education: [{ degree: 'MBA Executivo', school: 'Fundação Dom Cabral', startYear: '2014-03', endYear: '2015-12', current: false },
        { degree: 'Engenharia de Produção', school: 'Unicamp', startYear: '1997-03', endYear: '2001-12', current: false }],
      certifications: [{ name: 'Lean Six Sigma Black Belt', issuer: 'ASQ', valid: '' }],
      courses: [{ name: 'Programa de Desenvolvimento de Conselheiros', school: 'IBGC', hours: '48 h', year: '2023' }],
      languages: [{ name: 'Inglês', level: 'Fluente' }, { name: 'Espanhol', level: 'Avançado' }] },
  });

  // Qual pessoa de exemplo combina com cada modelo (modelo novo sem entrada aqui usa a Mariana).
  const EXEMPLO_DO_MODELO = { primeiro: 'lucas', direto: 'rosangela', lateral: 'rosangela', executivo: 'ricardo', tecnico: 'thiago', saude: 'juliana', academico: 'paulo', criativo: 'bianca', operacional: 'edson', comercio: 'patricia', retorno: 'sandra', transicao: 'rafael', estagio: 'larissa', educacao: 'marcia', juridico: 'andre', gastronomia: 'claudio', transporte: 'jose', publico: 'helena', moderno: 'camila', 'pagina-unica': 'roberto', minimalista: 'mariana', linha: 'fernanda', 'duas-paginas': 'roberto' };

  const fontesPedidas = new Set();
  function pedirFontes(d) {
    const url = JF.modelos.urlFontes(d);
    if (!url || fontesPedidas.has(url)) return;
    fontesPedidas.add(url);
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = url;
    document.head.appendChild(l);
  }
  function desenharCurriculo(caixa, modelo, exemplo) {
    const d = { ...EXEMPLOS[exemplo || EXEMPLO_DO_MODELO[modelo] || 'mariana'], modelo };
    pedirFontes(d);
    const { css } = JF.modelos.montar(d, { previa: false });
    // É só uma amostra: sem links (e-mail, LinkedIn) e fora do Tab e do leitor de tela.
    const html = JF.modelos.montar(d, { previa: false }).html.replace(/<a\b[^>]*>/g, '<span>').replace(/<\/a>/g, '</span>');
    caixa.inert = true;
    caixa.setAttribute('aria-hidden', 'true');
    const sombra = caixa.shadowRoot || caixa.attachShadow({ mode: 'open' });
    sombra.innerHTML = `<style>:host{display:block}${css}</style><div class="ini-render" style="width:794px;transform:scale(var(--esc));transform-origin:0 0;pointer-events:none">${html}</div>`;
  }
  function ajustarEscala(caixa) { caixa.style.setProperty('--esc', (caixa.clientWidth || 300) / 794); }

  function montarCarrossel() {
    const trilho = $('#ini-trilho');
    if (!trilho) return;
    const lista = JF.modelos.lista();
    trilho.innerHTML = '';
    // Cada modelo traz as próprias letras do Google Fonts: desenhar os 25 de uma vez passaria de 1 MB.
    const desenhar = (li) => { if (li.dataset.desenhado) return; li.dataset.desenhado = '1'; desenharCurriculo($('.ini-peca-cv', li), li.dataset.modelo); };
    const perto = 'IntersectionObserver' in window
      ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { desenhar(e.target); perto.unobserve(e.target); } }), { root: trilho, rootMargin: '0px 60% 0px 60%' })
      : null;
    lista.forEach((m, i) => {
      const li = document.createElement('li');
      li.className = 'ini-peca';
      li.innerHTML = `<div class="ini-peca-papel"><div class="ini-peca-cv"></div>
          <div class="ini-peca-usar"><button type="button" class="jf-botao jf-botao--claro jf-botao--pequeno" data-usar-modelo="${m.id}"></button></div></div>
        <div class="ini-peca-cab"><h3 class="ini-peca-nome"></h3><span class="ini-peca-num">Nº ${JF.romano(i + 1)}</span></div>
        <p class="ini-peca-para"></p><p class="ini-peca-desc"></p>`;
      $('.ini-peca-nome', li).textContent = m.nome;
      $('.ini-peca-para', li).textContent = m.paraQuem || '';
      $('.ini-peca-desc', li).textContent = m.descricao || '';
      const b = $('[data-usar-modelo]', li);
      b.textContent = 'Usar este modelo';
      b.setAttribute('aria-label', `Usar o modelo ${m.nome}`);
      li.dataset.modelo = m.id;
      trilho.appendChild(li);
      if (perto) perto.observe(li); else desenhar(li);
    });
    // --esc passa para dentro do Shadow DOM por herança: basta pôr no papel.
    const escalar = () => $$('.ini-peca-papel', trilho).forEach(ajustarEscala);
    escalar();
    window.addEventListener('resize', escalar);
    trilho.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); moverCarrossel(e.key === 'ArrowRight' ? 1 : -1); }
    });
    let toqueX = null;
    trilho.addEventListener('touchstart', (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
    trilho.addEventListener('touchend', (e) => {
      if (toqueX === null) return;
      const dx = e.changedTouches[0].clientX - toqueX;
      toqueX = null;
      // Só nas pontas: no meio, o próprio deslizar do dedo já rola a fila.
      if (dx < -40 && noFim(trilho)) darVolta(1);
      else if (dx > 40 && trilho.scrollLeft < 4) darVolta(-1);
    }, { passive: true });
    montarFiltrosDoCarrossel();
  }
  function montarFiltrosDoCarrossel() {
    const caixa = $('#ini-filtros');
    if (!caixa) return;
    const filtros = [['todos', 'Todos'], ...JF.modelos.filtros()];
    caixa.innerHTML = filtros.map(([id, nome]) => `<button type="button" class="ini-filtro" data-filtro="${id}" aria-pressed="${id === 'todos'}">${nome}</button>`).join('');
    deslizarComMouse(caixa);
    caixa.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filtro]');
      if (!b) return;
      const f = b.dataset.filtro;
      $$('[data-filtro]', caixa).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const trilho = $('#ini-trilho');
      $$('.ini-peca', trilho).forEach((li) => {
        const m = JF.modelos.obter($('[data-usar-modelo]', li).dataset.usarModelo);
        li.hidden = f !== 'todos' && !(m.filtros || []).includes(f);
      });
      trilho.scrollLeft = 0;
      $$('.ini-peca-papel', trilho).forEach(ajustarEscala);
      });
  }
  // Fila sem setas e sem barra: o dedo já rola sozinho; com mouse, arrasta. O esmaecido na ponta mostra que há mais.
  function deslizarComMouse(caixa) {
    let inicio = null;
    let arrastou = 0;
    const pontas = () => {
      caixa.toggleAttribute('data-antes', caixa.scrollLeft > 2);
      caixa.toggleAttribute('data-depois', caixa.scrollLeft + caixa.clientWidth < caixa.scrollWidth - 2);
    };
    caixa.addEventListener('scroll', pontas, { passive: true });
    window.addEventListener('resize', pontas);
    pontas();
    caixa.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || caixa.scrollWidth <= caixa.clientWidth) return;
      inicio = { x: e.clientX, rolagem: caixa.scrollLeft, mexeu: false };
    });
    window.addEventListener('pointermove', (e) => {
      if (!inicio) return;
      const dx = e.clientX - inicio.x;
      if (!inicio.mexeu && Math.abs(dx) < 6) return;
      inicio.mexeu = true;
      caixa.classList.add('ini-filtros--arrastando');
      caixa.scrollLeft = inicio.rolagem - dx;
    });
    window.addEventListener('pointerup', () => {
      if (inicio && inicio.mexeu) arrastou = performance.now();
      inicio = null;
      caixa.classList.remove('ini-filtros--arrastando');
    });
    // O clique que encerra um arraste não escolhe filtro.
    caixa.addEventListener('click', (e) => { if (performance.now() - arrastou < 80) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  function passoCarrossel() {
    const trilho = $('#ini-trilho');
    const item = $('.ini-peca', trilho);
    return item ? item.offsetWidth + parseFloat(getComputedStyle(trilho).columnGap || 0) : 300;
  }
  // Quantos cartões cabem inteiros na largura do trilho: é o tamanho de cada avanço.
  function visiveisCarrossel(trilho) {
    return Math.max(1, Math.floor((trilho.clientWidth + 8) / passoCarrossel()));
  }
  // Sem contador na tela: a posição vai só para o leitor de tela, e só depois de um avanço pelas setas ou pelo teclado.
  function anunciarCarrossel() {
    const trilho = $('#ini-trilho');
    const aviso = $('[data-carrossel-anuncio]');
    if (!trilho || !aviso) return;
    const total = $$('.ini-peca:not([hidden])', trilho).length;
    const primeiro = Math.min(total, Math.round(trilho.scrollLeft / passoCarrossel()) + 1);
    const ultimo = noFim(trilho) ? total : Math.min(total, primeiro + visiveisCarrossel(trilho) - 1);
    aviso.textContent = primeiro === ultimo ? `Modelo ${primeiro} de ${total}` : `Modelos ${primeiro} a ${ultimo} de ${total}`;
  }
  const noFim = (trilho) => trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4;
  function moverCarrossel(sentido) {
    const trilho = $('#ini-trilho');
    if ((sentido > 0 && noFim(trilho)) || (sentido < 0 && trilho.scrollLeft < 4)) return darVolta(sentido);
    const passo = passoCarrossel();
    const alvo = Math.round(trilho.scrollLeft / passo) * passo + sentido * visiveisCarrossel(trilho) * passo;
    trilho.scrollTo({ left: Math.max(0, alvo), behavior: poucoMovimento() ? 'auto' : 'smooth' });
    clearTimeout(moverCarrossel.t);
    moverCarrossel.t = setTimeout(anunciarCarrossel, poucoMovimento() ? 50 : 450);
  }
  // Depois do último vem o primeiro: a fila salta sem correr para trás, e os modelos entram pelo mesmo lado dos outros.
  function darVolta(sentido) {
    const trilho = $('#ini-trilho');
    trilho.scrollTo({ left: sentido > 0 ? 0 : trilho.scrollWidth, behavior: 'auto' });
    setTimeout(anunciarCarrossel, 50);
    if (poucoMovimento()) return;
    trilho.classList.remove('ini-volta-frente', 'ini-volta-tras');
    void trilho.offsetWidth;
    trilho.classList.add(sentido > 0 ? 'ini-volta-frente' : 'ini-volta-tras');
  }

  function usarModelo(id) {
    const e = JF.dados.atual();
    if (e && !JF.dados.estaVazio(e.dados)) {
      // Já há um currículo em andamento: só troca o modelo dele (nada se perde).
      JF.dados.salvar({ ...e.dados, modelo: id });
    } else {
      JF.dados.novo({ ...JF.dados.vazio(), modelo: id });
    }
    location.href = 'form.html';
  }

  function montarMesa() {
    $$('#ini-mesa .ini-folha').forEach((f) => {
      const cv = document.createElement('div');
      f.appendChild(cv);
      desenharCurriculo(cv, f.dataset.modelo, f.dataset.exemplo);
    });
    // No toque não há hover: tocar numa folha a traz para a frente e abre as outras; tocar de novo ou fora fecha.
    const mesa = $('#ini-mesa');
    const fechar = () => {
      mesa.classList.remove('ini-mesa--aberta');
      $$('.ini-folha--ativa', mesa).forEach((f) => f.classList.remove('ini-folha--ativa'));
    };
    mesa.addEventListener('click', (e) => {
      const folha = e.target.closest('.ini-folha');
      const ativa = folha && folha.classList.contains('ini-folha--ativa');
      fechar();
      if (folha && !ativa) {
        folha.classList.add('ini-folha--ativa');
        mesa.classList.add('ini-mesa--aberta');
      }
    });
    document.addEventListener('click', (e) => { if (!mesa.contains(e.target)) fechar(); });
    // A folha muda de tamanho com a altura da tela; o currículo dentro dela acompanha.
    const escalar = () => $$('#ini-mesa .ini-folha').forEach(ajustarEscala);
    escalar();
    window.addEventListener('resize', escalar);
  }

  const DESTINOS = {
    vagas: { formato: 'PDF', ext: 'PDF', porque: 'Os sites de vagas leem o texto do PDF e preenchem a sua ficha sozinhos. Imagem eles não conseguem ler.', como: 'Na etapa Baixar, “PDF”. Na janela que abrir, escolha “Salvar como PDF”.', cuidado: 'Prefira um modelo de uma coluna, como o Compacto ou o Carteira.' },
    email: { formato: 'PDF', ext: 'PDF', porque: 'Abre igual em qualquer computador ou celular, leve e com o visual do modelo.', como: 'Baixe em PDF e anexe ao e-mail. No assunto, a vaga e o seu nome.', cuidado: 'Dê ao arquivo um nome claro: o JobFrame já salva como “curriculo-seu-nome”.' },
    whatsapp: { formato: 'PNG', ext: 'PNG', porque: 'Aparece na conversa como foto, sem precisar abrir arquivo. Bom para recrutadores que usam o celular.', como: 'Baixe em PNG (nítido) ou JPG (mais leve) e envie como foto ou documento.', cuidado: 'Se a vaga pedir “currículo em anexo”, mande o PDF também.' },
    imprimir: { formato: 'PDF', ext: 'PDF', porque: 'Sai do tamanho certo da folha A4, com letras nítidas, em qualquer impressora.', como: 'Baixe em PDF e imprima em “tamanho real” (100%).', cuidado: 'O modelo Direto foi feito para impressoras simples e fotocópia.' },
    editar: { formato: 'Word', ext: 'DOCX', porque: 'Abre no Word, no Google Docs ou no LibreOffice para você mexer à vontade.', como: 'Na etapa Baixar, “Word (.docx)”.', cuidado: 'Sai num layout simples, de uma coluna, para não desmontar ao editar.' },
  };
  function mostrarDestino(id, focar) {
    const painel = $('#painel-formato');
    const abas = $$('.ini-destinos-lista [role="tab"]');
    const aba = abas.find((a) => a.dataset.destino === id);
    if (!aba || !painel) return;
    abas.forEach((a) => { const sim = a === aba; a.setAttribute('aria-selected', String(sim)); a.tabIndex = sim ? 0 : -1; });
    painel.setAttribute('aria-labelledby', aba.id);
    if (focar) aba.focus();
    const d = DESTINOS[id];
    const preencher = () => { $$('[data-f]', painel).forEach((el) => { el.textContent = d[el.dataset.f]; }); };
    if (poucoMovimento()) { preencher(); return; }
    painel.classList.add('ini-troca');
    setTimeout(() => { preencher(); painel.classList.remove('ini-troca'); }, 260);
  }
  function ligarAbas() {
    const lista = $('.ini-destinos-lista');
    if (!lista) return;
    $$('[data-f]', $('#painel-formato')).forEach((el) => { el.textContent = DESTINOS.vagas[el.dataset.f]; });
    lista.addEventListener('click', (e) => { const b = e.target.closest('[role="tab"]'); if (b) mostrarDestino(b.dataset.destino); });
    lista.addEventListener('keydown', (e) => {
      const abas = $$('[role="tab"]', lista);
      const i = abas.indexOf(document.activeElement);
      if (i < 0) return;
      const alvo = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (alvo === undefined) return;
      e.preventDefault();
      mostrarDestino(abas[(alvo + abas.length) % abas.length].dataset.destino, true);
    });
  }

  function ligarPerguntas() {
    $$('.ini-pergunta').forEach((det) => {
      const resumo = $('summary', det);
      const corpo = $('.ini-pergunta-r', det);
      resumo.addEventListener('click', (e) => {
        if (poucoMovimento() || !corpo.animate) return;
        e.preventDefault();
        if (det.open) {
          const a = corpo.animate([{ height: `${corpo.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
          a.onfinish = () => { det.open = false; };
        } else {
          det.open = true;
          const h = corpo.offsetHeight;
          corpo.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' });
        }
      });
    });
  }

  function ligarRevelar() {
    const alvos = $$('.ini-cab, .ini-passos, .ini-cartao, .ini-incluido, .ini-destinos, .ini-fichas, .ini-perguntas-lista, .ini-perguntas-lado');
    if (poucoMovimento() || !('IntersectionObserver' in window)) { document.body.classList.add('ini-sem-anima'); return; }
    document.body.classList.add('ini-anima');
    const obs = new IntersectionObserver((itens) => itens.forEach((it) => { if (it.isIntersecting) { it.target.classList.add('ini-visivel'); obs.unobserve(it.target); } }), { rootMargin: '0px 0px -10% 0px' });
    alvos.forEach((a) => { a.classList.add('ini-revela'); obs.observe(a); });
  }

  function quando(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const hoje = new Date();
    const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
    const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (d.toDateString() === hoje.toDateString()) return `hoje, ${hora}`;
    if (d.toDateString() === ontem.toDateString()) return `ontem, ${hora}`;
    return d.toLocaleDateString('pt-BR');
  }
  function mostrarContinuar() {
    const caixa = $('#jf-continuar');
    const e = JF.dados.atual();
    const comecar = $('.ini-capa [data-acao="comecar"] span');
    if (!caixa || !e || JF.dados.estaVazio(e.dados)) { if (caixa) caixa.hidden = true; if (comecar) comecar.textContent = 'Começar meu currículo'; return; }
    $('[data-continuar="titulo"]', caixa).textContent = JF.dados.tituloDe(e);
    const total = JF.dados.listar().length;
    $('[data-continuar="info"]', caixa).textContent =
      `Parou na etapa ${e.etapa + 1} de 9 (${ETAPAS[e.etapa] || 'Pessoal'}) · ${quando(e.atualizadoEm)}${total > 1 ? ` · ${total} currículos guardados` : ''}`;
    caixa.hidden = false;
    if (comecar) comecar.textContent = 'Começar outro currículo';
  }

  async function abrirCopia(arquivo) {
    try {
      const r = await JF.dados.importarArquivo(arquivo);
      if (r.tipo === 'varios') r.lista.forEach((c) => { JF.dados.novo(c.dados, c.titulo); if (c.carta) JF.dados.salvarCarta(c.carta); });
      else { JF.dados.novo(r.dados, r.titulo); if (r.carta) JF.dados.salvarCarta(r.carta); }
      location.href = r.tipo === 'varios' ? 'curriculos.html' : 'form.html';
    } catch (e) {
      JF.avisar(e.message, 'erro', 8000);
    }
  }

  function iniciar() {
    mostrarContinuar();
    montarMesa();
    montarCarrossel();
    ligarAbas();
    ligarPerguntas();
    ligarRevelar();
    const entrada = $('#jf-arquivo-copia');
    document.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-acao], [data-carrossel], [data-usar-modelo]');
      if (!b) return;
      if (b.dataset.carrossel) { moverCarrossel(Number(b.dataset.carrossel)); return; }
      if (b.dataset.usarModelo) { usarModelo(b.dataset.usarModelo); return; }
      if (b.dataset.acao === 'abrir-copia') entrada.click();
      if (b.dataset.acao === 'comecar' && JF.dados.atual() && !JF.dados.estaVazio(JF.dados.ler())) {
        e.preventDefault();
        JF.dados.novo();
        location.href = 'form.html';
      }
      if (b.dataset.acao === 'apagar-tudo') {
        const ok = await JF.confirmar({ titulo: 'Apagar os currículos deste aparelho?', texto: 'Tudo o que foi escrito no JobFrame neste navegador será apagado. Isso não pode ser desfeito.', ok: 'Apagar', perigo: true });
        if (ok) { JF.dados.apagar(); mostrarContinuar(); JF.avisar('Dados apagados deste aparelho.', 'sucesso'); }
      }
    });
    if (entrada) entrada.addEventListener('change', () => { if (entrada.files[0]) abrirCopia(entrada.files[0]); entrada.value = ''; });
  }

  JF.inicio = { EXEMPLOS, desenharCurriculo };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
