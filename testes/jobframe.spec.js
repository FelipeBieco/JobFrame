import { expect, test } from "@playwright/test";
import { lerPdf, medirImagem, textoDoDocx } from "./arquivos.js";
import AxeBuilder from "@axe-core/playwright";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// ---------------------------------------------------------------- ajuda

const MODELOS = ["carteira", "primeiro", "direto", "compacto", "lateral", "executivo", "tecnico", "saude", "academico", "criativo", "operacional", "comercio", "retorno", "transicao", "estagio", "educacao", "juridico", "gastronomia", "transporte", "publico", "moderno", "pagina-unica", "minimalista", "linha", "duas-paginas"];
const pasta = mkdtempSync(join(tmpdir(), "jobframe-testes-"));

/** Abre a página sem dados salvos, sem depender das fontes do Google, e guarda os erros do console. */
async function abrir(page, caminho = "form.html") {
  const erros = [];
  page.on("pageerror", (e) => erros.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|fonts\.g/.test(m.text())) erros.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(caminho);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.JF && (!document.querySelector("#resume-form") || window.JF.formulario));
  return erros;
}

/** Vai para a etapa pela lista de etapas (no celular, a lista abre pelo botão "Etapas"). */
async function irEtapa(page, n) {
  const etapa = page.locator(`.jf-etapa[data-ir="${n}"]`);
  if (!(await etapa.isVisible())) await page.locator('[data-acao="mostrar-etapas"]').click();
  await etapa.click();
}
const textoPrevia = (page) => page.frameLocator("#jf-previa-quadro").locator(".cv").evaluate((el) => el.textContent);
const esperarSalvar = (page) => page.waitForTimeout(450);

async function preencherExemplo(page) {
  await page.fill("#fullName", "Mariana Alves Costa");
  await page.fill("#email", "mariana@email.com");
  await page.fill("#phone", "11987654321");
  await page.fill("#city", "São Paulo");
  await page.fill("#state", "SP");
  await irEtapa(page, 1);
  await page.fill("#objective", "Analista financeira com foco em planejamento.");
  await irEtapa(page, 2);
  // Experiência antiga (com data de fim) e atual (marcada), nessa ordem na tela.
  await page.locator('[data-adicionar="experience"]').click();
  const itens = page.locator('[data-lista="experience"] > .jf-item');
  const preencherMes = async (loc, valor) => {
    const tipo = await loc.getAttribute("type");
    await loc.fill(tipo === "month" ? valor : `${valor.slice(5)}/${valor.slice(0, 4)}`);
  };
  await itens.nth(0).locator('[data-campo="title"]').fill("Analista Financeira");
  await itens.nth(0).locator('[data-campo="company"]').fill("Grupo Horizonte");
  await preencherMes(itens.nth(0).locator('[data-campo="startDate"]'), "2023-06");
  await itens.nth(0).locator('[data-campo="current"]').check();
  await itens.nth(0).locator('[data-campo="description"]').fill("Conciliação bancária diária.\n- Relatórios mensais\n- Apoio à auditoria");
  await itens.nth(1).locator('[data-campo="title"]').fill("Assistente Administrativa");
  await itens.nth(1).locator('[data-campo="company"]').fill("Contábil Silva");
  await preencherMes(itens.nth(1).locator('[data-campo="startDate"]'), "2021-03");
  await preencherMes(itens.nth(1).locator('[data-campo="endDate"]'), "2023-05");
  await irEtapa(page, 3);
  const f = page.locator('[data-lista="education"] > .jf-item').first();
  await f.locator('[data-campo="degree"]').fill("Ciências Contábeis");
  await f.locator('[data-campo="school"]').fill("Universidade Paulista");
  await preencherMes(f.locator('[data-campo="startYear"]'), "2019-02");
  await preencherMes(f.locator('[data-campo="endYear"]'), "2022-12");
  await irEtapa(page, 4);
  await page.fill("#skills", "Excel avançado, Power BI, SQL, excel avançado, Comunicação");
  await irEtapa(page, 5);
  const l = page.locator('[data-lista="languages"] > .jf-item').first();
  await l.locator('[data-campo="name"]').fill("Inglês");
  await l.locator('[data-campo="level"]').selectOption("Intermediário");
  await esperarSalvar(page);
}

/** Currículo longo, para conferir a quebra em várias páginas. */
function dadosLongos() {
  const exp = Array.from({ length: 9 }, (_, i) => ({
    title: `Cargo número ${i + 1}`, company: `Empresa ${i + 1}`, startDate: `20${10 + i}-01`, endDate: `20${11 + i}-01`, current: false,
    description: "Responsável por conciliação bancária, relatórios mensais, controle de contas a pagar e receber e apoio à auditoria interna em todos os ciclos do ano.\n- Reduziu o tempo de fechamento\n- Treinou a equipe nova",
  }));
  return {
    versao: 2, modelo: "carteira", cor: "#0F766E",
    personal: { fullName: "Mariana Alves Costa", email: "mariana@email.com", phone: "11987654321", linkedin: "linkedin.com/in/mariana", neighborhood: "", city: "São Paulo", state: "SP", photo: "" },
    objective: "Analista financeira com 10 anos de experiência.", experience: exp,
    education: [{ degree: "Ciências Contábeis", school: "Universidade Paulista", startYear: "2005-02", endYear: "2009-12", current: false }],
    courses: [{ name: "Power BI", school: "Fundação Bradesco", year: "2024" }],
    skills: "Excel, Power BI, SQL, Comunicação, Liderança", languages: [{ name: "Inglês", level: "Avançado" }],
  };
}

async function carregarDados(page, dados) {
  await page.evaluate((d) => { localStorage.setItem("jobframe_resume_data", JSON.stringify(d)); }, dados);
  await page.reload();
  await page.waitForFunction(() => window.JF && window.JF.formulario);
}

// ---------------------------------------------------------------- dados certos no currículo

test.describe("dados do currículo", () => {
  test("cada experiência mantém as próprias datas e só a atual diz 'atual'", async ({ page }) => {
    const erros = await abrir(page);
    await preencherExemplo(page);
    const dados = await page.evaluate(() => window.JF.formulario.ler());
    expect(dados.experience.map((e) => [e.title, e.startDate, e.endDate, e.current])).toEqual([
      ["Analista Financeira", "2023-06", "", true],
      ["Assistente Administrativa", "2021-03", "2023-05", false],
    ]);
    for (const modelo of MODELOS) {
      const texto = await page.evaluate((m) => {
        const d = window.JF.formulario.ler();
        d.modelo = m;
        const div = document.createElement("div");
        div.innerHTML = window.JF.modelos.montar(d, {}).html;
        return div.textContent.replace(/\s+/g, " ");
      }, modelo);
      // As datas não podem voltar um mês (erro de fuso da versão de 2025).
      expect(texto, modelo).toContain("jun 2023 – atual");
      expect(texto, modelo).toContain("mar 2021 – mai 2023");
      expect(texto, modelo).not.toMatch(/fev 2021|abr 2023/);
      expect(texto.indexOf("Analista Financeira"), modelo).toBeLessThan(texto.indexOf("Assistente Administrativa"));
      expect(texto, modelo).toContain("Inglês");
    }
    expect(erros).toEqual([]);
  });

  test("habilidade repetida aparece uma vez e nada é inventado em campos vazios", async ({ page }) => {
    await abrir(page);
    await carregarDados(page, {
      versao: 2, modelo: "professional", cor: "#2563EB",
      personal: { fullName: "Teste", email: "", phone: "", linkedin: "", neighborhood: "", city: "", state: "", photo: "" },
      objective: "", experience: [{ title: "Vendedor", company: "Loja", startDate: "", endDate: "", current: false, description: "" }],
      education: [{ degree: "", school: "", startYear: "", endYear: "", current: false }], courses: [],
      skills: "Vendas, vendas, Atendimento", languages: [{ name: "", level: "" }],
    });
    for (const modelo of MODELOS) {
      const texto = await page.evaluate((m) => {
        const d = window.JF.formulario.ler(); d.modelo = m;
        const div = document.createElement("div"); div.innerHTML = window.JF.modelos.montar(d, {}).html;
        return div.textContent.replace(/\s+/g, " ");
      }, modelo);
      expect(texto, modelo).not.toMatch(/Desenvolvimento e implementação|Curso Instituição|NOME COMPLETO|Formação|Idiomas|Objetivo|Sobre mim|Resumo/);
      expect((texto.match(/Vendas/gi) || []).length, modelo).toBe(1);
    }
  });

  test("texto com símbolos aparece como texto (sem virar HTML)", async ({ page }) => {
    await abrir(page);
    await page.fill("#fullName", 'Ana <b>Souza</b> & "Cia"');
    await esperarSalvar(page);
    await expect(page.frameLocator("#jf-previa-quadro").locator(".cv-nome")).toHaveText('Ana <b>Souza</b> & "Cia"');
    await expect(page.frameLocator("#jf-previa-quadro").locator(".cv-nome b")).toHaveCount(0);
  });

  test("tudo continua igual depois de recarregar, inclusive descrições", async ({ page }) => {
    await abrir(page);
    await preencherExemplo(page);
    const antes = await page.evaluate(() => window.JF.formulario.ler());
    await page.reload();
    await page.waitForFunction(() => window.JF && window.JF.formulario);
    const depois = await page.evaluate(() => window.JF.formulario.ler());
    expect(depois).toEqual(antes);
    expect(depois.experience[0].description).toContain("Relatórios mensais");
  });

  test("dados salvos pela versão de 2025 são convertidos", async ({ page }) => {
    await abrir(page);
    await page.evaluate(() => {
      localStorage.setItem("jobframe_resume_data", JSON.stringify({
        personal: { fullName: "Carlos Lima", email: "c@l.com", phone: "", linkedin: "", neighborhood: "", city: "", state: "", photo: null },
        objective: "Objetivo antigo",
        experience: [{ title: "Motorista", company: "Transportes", startDate: "2020-01", endDate: "Atual", current: true, description: "" }],
        education: [{ degree: "Ensino médio", school: "E.E. Central", startYear: "2010-02", endYear: "Em Andamento", current: true }],
        skills: "Direção defensiva", languages: [],
      }));
      localStorage.setItem("resume-template", "creative");
      localStorage.setItem("resume-color", "#0F766E");
    });
    await page.reload();
    await page.waitForFunction(() => window.JF && window.JF.formulario);
    const d = await page.evaluate(() => window.JF.formulario.ler());
    // Os modelos de 2025 saíram: "creative" (lateral colorida) vira "lateral".
    expect(d.modelo).toBe("lateral");
    expect(d.cor).toBe("#0F766E");
    expect(d.experience[0]).toMatchObject({ title: "Motorista", endDate: "", current: true });
    await expect(page.frameLocator("#jf-previa-quadro").locator(".cv--lateral")).toHaveCount(1);
    expect(await page.evaluate(() => localStorage.getItem("resume-template"))).toBeNull();
  });
});

// ---------------------------------------------------------------- prévia e modelos

test.describe("prévia ao vivo", () => {
  test("a prévia muda enquanto a pessoa digita e o modelo pode ser trocado em qualquer etapa", async ({ page, isMobile }) => {
    await abrir(page);
    if (isMobile) {
      await expect(page.locator("#jf-previa")).toBeHidden();
      await page.locator(".jf-barra-ver").click();
      await expect(page.getByRole("dialog", { name: "Prévia" })).toBeVisible();
      await page.getByRole("button", { name: "Fechar prévia" }).click();
      await expect(page.locator("#jf-previa")).toBeHidden();
    }
    await page.fill("#fullName", "Joana Prado");
    await esperarSalvar(page);
    expect(await textoPrevia(page)).toContain("Joana Prado");
    // Trocar de modelo a partir de qualquer etapa: o "trocar" do recibo da prévia leva ao inspetor.
    if (isMobile) await page.locator(".jf-barra-ver").click();
    await page.locator('#jf-previa .jf-recibo [data-ir="7"]').click();
    await expect(page.locator("#titulo-etapa-7")).toBeVisible();
    await page.locator('.jf-modelo[data-modelo="compacto"]').click();
    await expect(page.frameLocator("#jf-previa-quadro").locator(".cv--compacto")).toHaveCount(1);
    await page.getByRole("tab", { name: "Cor" }).click();
    await page.locator('[data-cores] [data-cor="#6B1E2E"]').click();
    await esperarSalvar(page);
    const cor = await page.frameLocator("#jf-previa-quadro").locator(".cv").evaluate((el) => el.style.getPropertyValue("--cv-cor"));
    expect(cor).toBe("#6B1E2E");
    await expect(page.locator("#jf-contraste")).toContainText("Contraste");
    await irEtapa(page, 2);
    await irEtapa(page, 7);
    await expect(page.locator('.jf-modelo[data-modelo="compacto"]')).toHaveAttribute("aria-checked", "true");
    await expect(page.locator('[data-cores] [data-cor="#6B1E2E"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("currículo longo mostra a contagem de páginas", async ({ page, isMobile }) => {
    await abrir(page);
    await carregarDados(page, dadosLongos());
    if (isMobile) await page.locator(".jf-barra-ver").click();
    await expect(page.locator("#jf-previa-paginas")).toContainText(/Cerca de [2-9] páginas/);
  });
});

// ---------------------------------------------------------------- baixar

test.describe("baixar", () => {
  for (const modelo of MODELOS) {
    test(`PDF do modelo ${modelo}: texto de verdade, A4 e várias páginas`, async ({ page }) => {
      await abrir(page);
      await carregarDados(page, { ...dadosLongos(), modelo });
      // window.print abre uma janela do sistema; no teste, o PDF é gerado pelo próprio Chrome com o mesmo CSS.
      await page.evaluate(() => { window.print = () => { window.__imprimiu = true; }; });
      await irEtapa(page, 8);
      await page.locator('.jf-formatos-lista [data-baixar="pdf"]').click();
      await page.locator('[data-pdf="ok"]').click();
      await page.waitForFunction(() => window.__imprimiu === true);
      await page.emulateMedia({ media: "print" });
      const arquivo = join(pasta, `${modelo}-${test.info().project.name}.pdf`);
      writeFileSync(arquivo, await page.pdf({ preferCSSPageSize: true, printBackground: true }));
      const pdf = await lerPdf(arquivo);
      // A4: 595 × 842 pontos.
      expect(pdf.largura).toBeGreaterThan(594);
      expect(pdf.largura).toBeLessThan(596.5);
      expect(pdf.altura).toBeGreaterThan(841);
      expect(pdf.altura).toBeLessThan(843);
      const paginas = pdf.paginas;
      // O Uma página foi feito para caber o mesmo conteúdo numa folha; os outros passam de uma.
      expect(paginas).toBeGreaterThanOrEqual(modelo === "pagina-unica" ? 1 : 2);
      if (modelo === "pagina-unica") expect(paginas).toBe(1);
      expect(paginas).toBeLessThanOrEqual(4);
      const texto = pdf.texto;
      // Minúsculas porque alguns modelos mostram o nome em caixa alta; letras espaçadas ("M A R I A") falhariam aqui,
      // e é isso que se quer: sistemas de vagas leriam o nome errado.
      // Lido na ordem do arquivo (como um sistema de vagas lê): no Lateral, o nome quebra em duas linhas na faixa.
      const cru = pdf.texto.replace(/\s+/g, " ").toLowerCase();
      expect(cru).toContain("mariana alves costa");
      expect(texto).toContain("Cargo número 9");
      // O travessão vem da letra de reserva (o teste bloqueia o Google Fonts) e o pdf.js às vezes o lê como um caractere privado.
      expect(texto).toMatch(/jan 2018 \S jan 2019/);
      // O resto da página (formulário, cabeçalho) não vai para o papel.
      expect(texto).not.toContain("Criação de Currículo");
      expect(texto).not.toContain("Próximo");
      expect(readFileSync(arquivo).length).toBeLessThan(600 * 1024);
    });
  }

  test("a página volta ao normal depois da impressão", async ({ page }) => {
    await abrir(page);
    await carregarDados(page, dadosLongos());
    await page.evaluate(() => { window.print = () => {}; document.documentElement.setAttribute("data-a11y-contraste", ""); });
    const tituloAntes = await page.title();
    await irEtapa(page, 8);
    await page.locator('.jf-formatos-lista [data-baixar="pdf"]').click();
    await page.locator('[data-pdf="ok"]').click();
    await expect(page).toHaveTitle("Currículo - Mariana Alves Costa");
    await expect(page.locator("html")).not.toHaveAttribute("data-a11y-contraste");
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page).toHaveTitle(tituloAntes);
    await expect(page.locator("html")).toHaveAttribute("data-a11y-contraste", "");
    await expect(page.locator("#jf-impressao")).toHaveCount(0);
  });

  test("Word (.docx) abre e tem o conteúdo", async ({ page }) => {
    await abrir(page);
    await preencherExemplo(page);
    await irEtapa(page, 8);
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator('[data-baixar="word"]').click()]);
    expect(download.suggestedFilename()).toBe("curriculo-mariana-alves-costa.docx");
    const arquivo = join(pasta, `cv-${test.info().project.name}.docx`);
    await download.saveAs(arquivo);
    // Um parágrafo por linha, como os sistemas que leem .docx (python-docx e parecidos) entregam o texto.
    const texto = textoDoDocx(arquivo);
    for (const t of ["Mariana Alves Costa", "Experiência profissional", "Analista Financeira\tjun 2023 – atual", "Assistente Administrativa\tmar 2021 – mai 2023", "Relatórios mensais", "Inglês — Intermediário"]) {
      expect(texto).toContain(t);
    }
  });

  for (const formato of ["png", "jpg"]) {
    test(`imagem ${formato.toUpperCase()} sai inteira e com conteúdo`, async ({ page }) => {
      await abrir(page);
      await carregarDados(page, { ...dadosLongos(), modelo: "lateral" });
      await irEtapa(page, 8);
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.locator(`.jf-formatos-lista [data-baixar="${formato}"]`).click()]);
      expect(download.suggestedFilename()).toBe(`curriculo-mariana-alves-costa.${formato}`);
      const arquivo = join(pasta, `cv-${test.info().project.name}.${formato}`);
      await download.saveAs(arquivo);
      const medidas = await medirImagem(page, arquivo, formato);
      // A mesma folha que o site captura, medida aqui: a imagem tem de ter a altura dela inteira.
      // Comparar com um número fixo de páginas falhava no Windows, onde a letra de reserva ocupa menos linhas.
      const folha = await page.evaluate(async () => {
        const q = document.createElement("iframe");
        q.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;height:1123px;border:0;";
        document.body.appendChild(q);
        await new Promise((r) => { q.onload = r; q.srcdoc = JF.modelos.documento(JF.formulario.ler(), { previa: false, cssExtra: "body{background:#fff}" }); });
        if (q.contentDocument.fonts) await Promise.race([q.contentDocument.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
        const proporcao = q.contentDocument.querySelector(".cv").scrollHeight / 794;
        q.remove();
        return proporcao;
      });
      // Largura de A4 em 2x (ou um pouco menos em currículos muito longos), mais de uma página e sem corte.
      expect(medidas.w).toBeGreaterThan(1200);
      expect(medidas.h / medidas.w).toBeGreaterThan(1.42);
      expect(Math.abs(medidas.h / medidas.w - folha) / folha).toBeLessThan(0.02);
      expect(medidas.desvio).toBeGreaterThan(20); // não está em branco
      expect(medidas.lateral[1]).toBeGreaterThan(100); // coluna verde (#0F766E) do modelo Lateral
      expect(medidas.lateral[0]).toBeLessThan(60);
      // A página continua inteira e sem a área temporária.
      await expect(page.locator("#resume-form")).toBeVisible();
      expect(await page.locator("iframe").count()).toBe(1 + MODELOS.length); // prévia + uma miniatura por modelo
    });
  }
});

// ---------------------------------------------------------------- cópia e apagar

test.describe("cópia dos dados", () => {
  test("guardar cópia e abrir em outro aparelho traz tudo de volta", async ({ page, browser, isMobile }) => {
    await abrir(page);
    await preencherExemplo(page);
    const original = await page.evaluate(() => window.JF.formulario.ler());
    // No computador, o botão fica no topo do editor; no celular, na etapa "Baixar".
    if (isMobile) await irEtapa(page, 8);
    const botao = page.locator(isMobile ? '[data-step="8"] [data-acao="guardar-copia"]' : '.jf-secoes-acoes [data-acao="guardar-copia"]');
    const [download] = await Promise.all([page.waitForEvent("download"), botao.click()]);
    expect(download.suggestedFilename()).toBe("copia-mariana-alves-costa.jobframe.json");
    const arquivo = join(pasta, `copia-${test.info().project.name}.json`);
    await download.saveAs(arquivo);

    const outro = await browser.newContext({ timezoneId: "America/Sao_Paulo" });
    const p2 = await outro.newPage();
    await abrir(p2);
    await p2.locator("#jf-arquivo-copia").setInputFiles(arquivo);
    await expect(p2.locator(".jf-aviso", { hasText: "Cópia aberta" })).toBeVisible();
    expect(await p2.evaluate(() => window.JF.formulario.ler())).toEqual(original);
    await outro.close();
  });

  test("arquivo errado mostra uma explicação e não apaga nada", async ({ page }) => {
    await abrir(page);
    await page.fill("#fullName", "Pedro");
    await esperarSalvar(page);
    const ruim = join(pasta, "qualquer.json");
    writeFileSync(ruim, '{"outro": "app"}');
    await page.locator("#jf-arquivo-copia").setInputFiles(ruim);
    await expect(page.locator(".jf-aviso--erro")).toContainText("não é uma cópia do JobFrame");
    await expect(page.locator("#fullName")).toHaveValue("Pedro");
  });

  test("apagar limpa o formulário e o armazenamento", async ({ page }) => {
    await abrir(page);
    await preencherExemplo(page);
    await irEtapa(page, 8);
    await page.locator('[data-step="8"] [data-acao="apagar"]').click();
    await page.getByRole("dialog").getByRole("button", { name: "Apagar", exact: true }).click();
    await expect(page.locator("#fullName")).toHaveValue("");
    expect(await page.evaluate(() => localStorage.getItem("jobframe_curriculos"))).toBeNull();
  });
});

// ---------------------------------------------------------------- acessibilidade e layout

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
async function semViolacoes(page) {
  // A barra fixa do celular cobre o que estiver atrás dela na posição atual da rolagem; no fim da página nada fica coberto.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).exclude("#jf-previa-quadro").exclude(".jf-modelo-mini").analyze();
  const resumo = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n   ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join("\n   ")}`);
  expect(resumo, resumo.join("\n")).toEqual([]);
}

test.describe("acessibilidade e layout", () => {
  {
    test(`página inicial sem violações do axe`, async ({ page }) => {
            await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
      await page.goto("index.html");
      await page.evaluate(() => { document.querySelectorAll('.ini-revela').forEach((e) => e.classList.add('ini-visivel')); document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* animação sem fim (brilho do título) */ } }); });
      await semViolacoes(page);
    });

    test(`formulário sem violações do axe em todas as etapas`, async ({ page }) => {
      test.setTimeout(150000);
            const erros = await abrir(page);
      await preencherExemplo(page);
      for (let i = 0; i < 9; i++) {
        await irEtapa(page, i);
        await semViolacoes(page);
      }
      expect(erros).toEqual([]);
    });
  }

  test("etapas funcionam só com teclado e o foco vai para o título", async ({ page, isMobile }) => {
    test.skip(isMobile, "teclado físico");
    await abrir(page);
    await page.locator(".jf-etapa[data-ir='0']").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("#titulo-etapa-1")).toBeFocused();
    await page.locator('.jf-navegacao [data-acao="proximo"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#titulo-etapa-2")).toBeFocused();
    await expect(page.locator('.jf-etapa[data-ir="2"]')).toHaveAttribute("aria-current", "step");
  });

  test("menu de acessibilidade abre no site e as opções valem nas duas páginas", async ({ page }) => {
    await abrir(page, "index.html");
    await page.locator(".a11y-gatilho").click();
    await page.locator(".a11y-opcao", { hasText: "Fonte para dislexia" }).click();
    await page.locator(".a11y-opcao", { hasText: "A+" }).click();
    await page.keyboard.press("Escape");
    await page.goto("form.html");
    await expect(page.locator("html")).toHaveAttribute("data-a11y-fonte", "dislexia");
    expect(await page.evaluate(() => document.documentElement.style.fontSize)).toBe("18px");
    // Com fonte maior e espaçamento amplo, nada pode vazar para os lados.
    await page.locator(".jf-topo [data-abrir-acessibilidade]").click();
    await page.locator(".a11y-opcao", { hasText: "Amplo" }).click();
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  for (const largura of [320, 390, 820, 1280]) {
    test(`sem rolagem para os lados em ${largura}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, "larguras testadas no projeto computador");
      await page.setViewportSize({ width: largura, height: 800 });
      for (const pagina of ["index.html", "form.html"]) {
        await abrir(page, pagina);
        if (pagina === "form.html") await preencherExemplo(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), pagina).toBeLessThanOrEqual(0);
      }
    });
  }
});
