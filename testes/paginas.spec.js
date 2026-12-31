import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lerDoZip } from "./arquivos.js";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Telas novas: Meus currículos, Carta, Dicas, Privacidade, 404, letra do currículo e conferência.

const pasta = mkdtempSync(join(tmpdir(), "jobframe-paginas-"));
const PAGINAS = ["index.html", "form.html", "curriculos.html", "carta.html", "dicas.html", "sobre.html", "apoie.html", "privacidade.html", "404.html"];

const DADOS = {
  versao: 2, modelo: "carteira", cor: "#0F766E", fonte: "padrao",
  personal: { fullName: "Mariana Alves Costa", email: "mariana@email.com", phone: "11987654321", linkedin: "", neighborhood: "", city: "São Paulo", state: "SP", photo: "" },
  objective: "Analista financeira com 4 anos de experiência.",
  experience: [{ title: "Analista Financeira", company: "Grupo Horizonte", startDate: "2023-06", endDate: "", current: true, description: "Conciliação bancária.\n- Reduziu o fechamento de 8 para 5 dias" }],
  education: [{ degree: "Ciências Contábeis", school: "Universidade Paulista", startYear: "2019-02", endYear: "2022-12", current: false }],
  courses: [], skills: "Excel, Power BI", languages: [],
};

async function preparar(page, { dados = DADOS } = {}) {
  const erros = [];
  page.on("pageerror", (e) => erros.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|fonts\.g/.test(m.text())) erros.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.addInitScript((d) => {
    if (sessionStorage.getItem("preparado")) return;
    sessionStorage.setItem("preparado", "1");
    localStorage.clear();
    if (d) localStorage.setItem("jobframe_curriculos", JSON.stringify({ versao: 1, atual: "a", lista: [{ id: "a", titulo: "", criadoEm: "2026-11-30T10:00:00.000Z", atualizadoEm: "2026-11-30T10:00:00.000Z", etapa: 3, dados: d, carta: null }] }));
  }, dados);
  return erros;
}

const banco = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("jobframe_curriculos") || "null"));

test.describe("meus currículos", () => {
  test("duplicar para outra vaga cria a família, mostra o que mudou e a lista acompanha", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("curriculos.html");
    await expect(page.locator("#jf-versoes tr")).toHaveCount(1);
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Currículo de Mariana");
    await expect(page.locator("#mc-dados")).toContainText("Formação");
    await expect(page.locator(".mc-familia-vazia")).toBeVisible();

    // Duplicar com vaga e nome; "Só criar" fica nesta página
    await page.getByRole("button", { name: "Duplicar para outra vaga: Currículo de Mariana" }).click();
    await page.getByLabel("Para qual vaga é a nova versão?").fill("Hotel Central · recepção");
    await page.getByLabel("Nome da nova versão (opcional)").fill("Recepção");
    await page.getByRole("dialog").getByRole("button", { name: "Só criar" }).click();
    await expect(page.locator("#jf-versoes tr")).toHaveCount(2);
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Recepção");
    await expect(page.locator("#mc-foco-vaga")).toHaveText("Hotel Central · recepção");
    await expect(page.locator("#mc-dados")).toContainText("Currículo de Mariana");
    await expect(page.locator(".mc-ramos .mc-no")).toHaveCount(1);
    await expect(page.locator(".mc-mudou")).toHaveText("mudou: igual ao original");
    await expect(page.locator(".mc-linha--foco .mc-origem")).toContainText("de Currículo de Mariana");
    const b = await banco(page);
    expect(b.lista.find((e) => e.titulo === "Recepção").origem).toBe("a");

    // Setas e lista mudam o currículo em foco
    await page.getByRole("button", { name: "Currículo anterior" }).click();
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Currículo de Mariana");
    await page.locator(".mc-nome-botao", { hasText: "Recepção" }).click();
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Recepção");
    await expect(page.locator("#mc-foco-titulo")).toBeFocused();

    // Renomear e mudar a vaga
    await page.getByRole("button", { name: "Renomear: Recepção" }).click();
    await page.getByLabel("Nome deste currículo").fill("Vaga de recepção");
    await page.getByRole("dialog").getByRole("button", { name: "Salvar nome" }).click();
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Vaga de recepção");
    await page.getByRole("button", { name: "Mudar a vaga: Vaga de recepção" }).click();
    await page.getByLabel("Para qual vaga é este currículo?").fill("Hotel Mar · recepcionista");
    await page.getByRole("dialog").getByRole("button", { name: "Salvar" }).click();
    await expect(page.locator("#mc-foco-vaga")).toHaveText("Hotel Mar · recepcionista");

    // Apagar o principal: a versão vira principal e continua na lista
    await page.locator(".mc-nome-botao", { hasText: "Currículo de Mariana" }).click();
    await page.getByRole("button", { name: "Apagar este: Currículo de Mariana" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Apagar", exact: true }).click();
    await expect(page.locator("#jf-versoes tr")).toHaveCount(1);
    await expect(page.locator("#mc-dados")).toContainText("é um principal");

    // Só a lista esconde a vitrine
    await page.getByRole("button", { name: "Só a lista" }).click();
    await expect(page.locator("#mc-vitrine")).toBeHidden();
    await page.getByRole("button", { name: "Vitrine" }).click();
    await expect(page.locator("#mc-vitrine")).toBeVisible();

    await page.locator("#mc-foco").getByRole("button", { name: "Abrir no editor: Vaga de recepção" }).click();
    await expect(page).toHaveURL(/form\.html/);
    await expect(page.locator("#fullName")).toHaveValue("Mariana Alves Costa");
    await expect(page.locator("#jf-titulo-cv")).toHaveText("Vaga de recepção");
    expect(erros).toEqual([]);
  });

  test("criar e abrir no editor leva à etapa Objetivo; conferir e baixar leva à etapa Baixar", async ({ page }) => {
    await preparar(page);
    await page.goto("curriculos.html");
    await page.getByRole("button", { name: "Duplicar para outra vaga: Currículo de Mariana" }).click();
    await page.getByLabel("Para qual vaga é a nova versão?").fill("Loja Sol · vendedora");
    await page.getByRole("dialog").getByRole("button", { name: "Criar e abrir no editor" }).click();
    await expect(page).toHaveURL(/form\.html/);
    await expect(page.locator("#titulo-etapa-1")).toBeVisible();
    await expect(page.locator("#jf-titulo-cv")).toHaveText("Currículo de Mariana — Loja Sol · vendedora");
    await page.goto("curriculos.html");
    await page.getByRole("button", { name: /^Conferir e baixar:/ }).click();
    await expect(page).toHaveURL(/form\.html/);
    await expect(page.locator("#titulo-etapa-8")).toBeVisible();
  });

  test("guardar cópia de todos e abrir de volta traz as versões e a família", async ({ page, browser }) => {
    await preparar(page);
    await page.goto("curriculos.html");
    await expect(page.locator("#mc-ultima-copia")).toHaveText("Você ainda não guardou uma cópia.");
    await page.getByRole("button", { name: "Duplicar para outra vaga: Currículo de Mariana" }).click();
    await page.getByLabel("Nome da nova versão (opcional)").fill("Versão B");
    await page.getByRole("dialog").getByRole("button", { name: "Só criar" }).click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Guardar cópia de todos" }).click()]);
    await expect(page.locator("#mc-ultima-copia")).toHaveText("Última cópia guardada: hoje.");
    const arquivo = join(pasta, `todos-${test.info().project.name}.json`);
    await download.saveAs(arquivo);

    const outro = await browser.newContext();
    const p2 = await outro.newPage();
    await preparar(p2, { dados: null });
    await p2.goto("curriculos.html");
    await expect(p2.locator("#jf-vazio")).toBeVisible();
    await p2.locator("#jf-arquivo-copia").setInputFiles(arquivo);
    await expect(p2.locator("#jf-versoes tr")).toHaveCount(2);
    await expect(p2.locator("#mc-foco-titulo")).toHaveText("Versão B");
    await expect(p2.locator("#mc-dados")).toContainText("Currículo de Mariana");
    await outro.close();
  });

  test("vitrine responde ao teclado e ao deslize", async ({ page, isMobile }) => {
    await preparar(page);
    await page.goto("curriculos.html");
    await page.getByRole("button", { name: "Duplicar para outra vaga: Currículo de Mariana" }).click();
    await page.getByLabel("Nome da nova versão (opcional)").fill("Versão B");
    await page.getByRole("dialog").getByRole("button", { name: "Só criar" }).click();
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Versão B");
    await page.locator("#mc-leque").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Currículo de Mariana");
    await page.keyboard.press("End");
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Versão B");
    await page.locator("#mc-leque").scrollIntoViewIfNeeded();
    const caixa = await page.locator("#mc-leque").boundingBox();
    const y = caixa.y + caixa.height / 2, x = caixa.x + caixa.width / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 160, y, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator("#mc-foco-titulo")).toHaveText("Currículo de Mariana");
  });
});

const irBloco = (page, id) => page.locator(`#ct-ordem [data-ir="${id}"]:visible, #ct-pilulas [data-ir="${id}"]:visible`).first().click();

test.describe("carta de apresentação", () => {
  test("monta a carta com os dados do currículo, troca o tom, aceita texto próprio e guarda tudo", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("carta.html");
    const papel = page.locator("#jf-carta-papel");
    await expect(papel).toContainText("Mariana Alves Costa");
    await expect(page.locator("#ct-parte-titulo")).toHaveText("Abertura");
    await page.getByLabel("Empresa").fill("Hotel Mar Azul");
    await page.getByLabel("Vaga", { exact: true }).fill("Recepcionista");
    await expect(papel).toContainText("Escrevo para me candidatar à vaga de Recepcionista, na empresa Hotel Mar Azul.");
    await page.getByLabel("Por que você quer essa vaga").fill("Gosto de atender o público e moro perto do hotel");
    await expect(papel).toContainText("Hotel Mar Azul. Gosto de atender o público e moro perto do hotel.");

    // Tom: Direto troca a frase pronta
    await page.getByRole("radio", { name: /Direto/ }).click();
    await expect(papel).toContainText("Quero a vaga de Recepcionista na empresa Hotel Mar Azul.");

    // Destaques
    await irBloco(page, "destaques");
    await expect(page.locator("#ct-parte-titulo")).toHaveText("Destaques");
    await expect(papel).toContainText("Hoje trabalho como Analista Financeira, na empresa Grupo Horizonte.");
    await page.getByLabel(/Ciências Contábeis · Universidade Paulista/).check();
    await expect(papel).toContainText("Tenho formação em Ciências Contábeis (Universidade Paulista).");

    // Saudação com nome: formal acerta "Prezada Sra."
    await irBloco(page, "saudacao");
    await page.getByLabel("Quem vai ler (opcional)").fill("Sra. Paula Moreira");
    await page.getByRole("radio", { name: /Formal/ }).click();
    await expect(papel).toContainText("Prezada Sra. Paula Moreira,");

    // Fechamento do meu jeito
    await irBloco(page, "fechamento");
    await page.getByText("Escrever este parágrafo do meu jeito").click();
    await page.getByLabel("Seu texto para “Fechamento”").fill("Posso começar na segunda-feira. Obrigada pela leitura.");
    await expect(papel).toContainText("Posso começar na segunda-feira.");
    await expect(page.locator("#ct-ordem")).toContainText("do seu jeito");

    // PS e ordem
    if (await page.locator("#ct-barra").isVisible()) await page.getByRole("button", { name: "Trocar" }).click();
    await page.getByRole("button", { name: "+ PS no fim" }).click();
    await page.getByLabel("O que vai no PS").fill("Tenho CNH B.");
    await expect(papel).toContainText("PS: Tenho CNH B.");
    await page.getByRole("button", { name: "Subir PS" }).click();
    const ordem = await page.locator("#ct-ordem .ct-item").evaluateAll((l) => l.map((x) => x.dataset.id));
    expect(ordem).toEqual(["saudacao", "abertura", "ps", "destaques", "fechamento"]);

    await page.reload();
    await expect(papel).toContainText("Prezada Sra. Paula Moreira,");
    await expect(papel).toContainText("PS: Tenho CNH B.");
    await expect(papel).toContainText("Posso começar na segunda-feira.");
    expect(erros).toEqual([]);
  });

  test("enviar: confere, monta o e-mail, marca como enviada e baixa em Word e PDF", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("carta.html");
    await page.getByLabel("Empresa").fill("Hotel Mar Azul");
    await page.getByLabel("Vaga", { exact: true }).fill("Recepcionista");
    if (await page.locator("#ct-barra").isVisible()) await page.locator("#ct-barra-aba").click();
    else await page.getByRole("tab", { name: "Enviar" }).click();
    await expect(page.locator("#ct-conf")).toContainText("Falta dizer por que você quer a vaga");
    await expect(page.locator("#ct-conf")).toContainText("Cita a vaga e a empresa");
    await expect(page.locator("#ct-assunto")).toHaveText("Candidatura – Recepcionista – Mariana Alves Costa");
    await page.getByRole("textbox", { name: "Para", exact: true }).fill("rh@hotelmar.com.br");
    await expect(page.locator("#ct-mailto")).toHaveAttribute("href", /^mailto:rh%40hotelmar\.com\.br\?subject=Candidatura/);

    await page.getByRole("button", { name: "marcar como enviada" }).click();
    await expect(page.locator("#ct-enviada")).toContainText("Marcada como enviada");
    await expect(page.locator(".ct-versao--atual .ct-st")).toContainText("carta enviada");

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Carta em Word" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^carta-.*\.docx$/);
    const docx = join(pasta, `carta-${test.info().project.name}.docx`);
    await download.saveAs(docx);
    const xml = lerDoZip(docx, "word/document.xml").toString("utf8");
    expect(xml).toContain("Hotel Mar Azul");
    expect(xml).not.toContain("Excel");

    await page.evaluate(() => { window.print = () => { window.__imprimiu = document.querySelector("#jf-impressao").textContent; }; });
    await page.getByRole("button", { name: "Carta em PDF" }).click();
    await page.waitForFunction(() => window.__imprimiu);
    const impresso = await page.evaluate(() => window.__imprimiu);
    expect(impresso).toContain("Recepcionista");
    expect(impresso).not.toMatch(/^\s*2\s/m);
    expect(erros).toEqual([]);
  });

  test("cada currículo tem a sua carta; a vaga do currículo preenche empresa e vaga", async ({ page }) => {
    await preparar(page);
    await page.goto("curriculos.html");
    await page.getByRole("button", { name: "Duplicar para outra vaga: Currículo de Mariana" }).click();
    await page.getByLabel("Para qual vaga é a nova versão?").fill("Banco Aurora · controller júnior");
    await page.getByRole("dialog").getByRole("button", { name: "Só criar" }).click();
    await page.goto("carta.html");
    await expect(page.getByLabel("Empresa")).toHaveValue("Banco Aurora");
    await expect(page.getByLabel("Vaga", { exact: true })).toHaveValue("controller júnior");
    if (await page.locator("#ct-barra").isVisible()) await page.getByRole("button", { name: "Trocar" }).click();
    await page.locator('[data-versao="a"]').click();
    await expect(page.getByLabel("Empresa")).toHaveValue("");
    await expect(page.locator("#ct-faixa-titulo")).toHaveText("Currículo de Mariana");
  });

  test("escrever a carta inteira à mão e voltar às frases", async ({ page }) => {
    await preparar(page);
    await page.goto("carta.html");
    await page.getByRole("button", { name: "Escrever a carta inteira à mão" }).click();
    await page.getByLabel("Texto da carta").fill("Carta escrita do zero.\n\nAtenciosamente,\nMariana");
    await expect(page.locator("#jf-carta-papel")).toContainText("Carta escrita do zero.");
    await page.getByRole("button", { name: "Voltar às frases" }).click();
    await expect(page.locator("#jf-carta-papel")).toContainText("Escrevo para me");
  });

  test("sem currículo, a página manda criar um primeiro", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.goto("carta.html");
    await expect(page.getByRole("link", { name: "Criar meu currículo primeiro" })).toBeVisible();
  });
});

test.describe("modelos novos e seções opcionais", () => {
  test("registro, links, resultados, projetos, certificações, publicações, bolsas e grupos aparecem no papel e no Word", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("form.html");
    const papel = page.frameLocator("#jf-previa-quadro");
    const ir = (n) => page.evaluate((k) => JF.formulario.irPara(k, { focar: false }), n);

    await ir(0);
    await page.getByLabel("Cargo ou profissão (opcional)").fill("Enfermeira");
    await page.getByText("Mais: site, CNH, disponibilidade e registro profissional").click();
    await page.getByLabel("Registro profissional").fill("COREN-SP 123.456");
    await page.getByLabel("Site, portfólio ou GitHub").fill("https://github.com/mariana");

    await ir(2);
    await page.getByText("Mais: resultados, pausa na carreira e projetos").click();
    await page.getByRole("button", { name: "+ Adicionar resultado" }).click();
    await page.getByLabel("Número").fill("R$ 3 mi");
    await page.getByLabel("O que ele mede").fill("de economia em 2 anos");
    await page.getByRole("button", { name: "+ Adicionar projeto" }).click();
    await page.getByLabel("Nome do projeto").fill("Painel de caixa");
    await page.getByLabel("Link (opcional)").fill("github.com/mariana/painel");

    await ir(3);
    await page.getByText("Mais: certificações, publicações e bolsas").click();
    await page.getByRole("button", { name: "+ Adicionar certificação" }).click();
    await page.getByLabel("Certificação", { exact: true }).fill("ACLS");
    await page.getByLabel("Uma por linha").fill("COSTA, M. Fechamento em 5 dias. Revista Contábil, 2024.");
    await page.getByRole("button", { name: "+ Adicionar bolsa" }).click();
    await page.getByLabel("Bolsa ou prêmio").fill("Bolsa de mestrado");

    await ir(4);
    await page.getByLabel("Suas habilidades, separadas por vírgula").fill("Finanças: Excel, Power BI\nGestão: Liderança");

    // O registro faz o editor recomendar o modelo de Saúde.
    await ir(7);
    await expect(page.locator('.jf-modelo[data-modelo="saude"] .jf-tag--reco')).toBeVisible();
    await page.locator('.jf-modelo[data-modelo="saude"]').click();
    await expect(papel.locator(".cv--saude .cv-registro")).toContainText("COREN-SP 123.456");
    await expect(papel.locator(".cv-cargo")).toHaveText("Enfermeira");
    for (const [modelo, sel, txt] of [["saude", ".cv-secao--certificacoes", "ACLS"], ["tecnico", ".cv-grupo-nome", "Finanças"], ["academico", ".cv-secao--publicacoes", "Revista Contábil"],
      ["executivo", ".cv-resultado-num", "R$ 3 mi"], ["criativo", ".cv-secao--projetos", "github.com/mariana/painel"], ["carteira", ".cv-secao--bolsas", "Bolsa de mestrado"]]) {
      await page.locator(`.jf-modelo[data-modelo="${modelo}"]`).click();
      await expect(papel.locator(sel).first(), modelo).toContainText(txt);
    }

    await ir(8);
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator('[data-baixar="word"]').click()]);
    const docx = join(pasta, `novos-${test.info().project.name}.docx`);
    await download.saveAs(docx);
    const xml = lerDoZip(docx, "word/document.xml").toString("utf8");
    for (const t of ["COREN-SP 123.456", "R$ 3 mi", "Painel de caixa", "ACLS", "Revista Contábil", "Bolsa de mestrado", "Finanças: ", "github.com/mariana"]) expect(xml, t).toContain(t);
    expect(erros).toEqual([]);
  });
});

test.describe("lote 2: filtros, disponibilidade, pausa e semestre", () => {
  test("filtros e busca de modelos no editor e na página inicial", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("form.html");
    await page.evaluate(() => JF.formulario.irPara(7, { focar: false }));
    const total = await page.locator(".jf-modelo").count();
    await page.locator('[data-filtro-modelo="voltando"]').click();
    await expect(page.locator('.jf-modelo[data-modelo="retorno"]')).toBeVisible();
    await expect(page.locator('.jf-modelo[data-modelo="saude"]')).toBeHidden();
    await page.locator('[data-filtro-modelo="todos"]').click();
    await page.getByLabel("Procurar modelo").fill("estagio");
    await expect(page.locator('.jf-modelo[data-modelo="estagio"]')).toBeVisible();
    await expect(page.locator('.jf-modelo[data-modelo="tecnico"]')).toBeHidden();
    await expect(page.locator("#jf-filtro-contagem")).toContainText(`de ${total} modelos`);

    await page.goto("index.html");
    await page.locator('.ini-filtro[data-filtro="industria"]').click();
    await expect(page.locator('.ini-peca:has([data-usar-modelo="operacional"])')).toBeVisible();
    await expect(page.locator('.ini-peca:has([data-usar-modelo="criativo"])')).toBeHidden();
    expect(erros).toEqual([]);
  });

  test("disponibilidade, pausa na carreira e semestre aparecem no papel e no Word", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("form.html");
    const papel = page.frameLocator("#jf-previa-quadro");
    const ir = (n) => page.evaluate((k) => JF.formulario.irPara(k, { focar: false }), n);
    await ir(0);
    await page.getByText("Mais: site, CNH, disponibilidade e registro profissional").click();
    await page.getByLabel("Disponibilidade").fill("Fins de semana e feriados");
    await ir(2);
    await page.getByText("Mais: resultados, pausa na carreira e projetos").click();
    await page.getByLabel("Período", { exact: true }).fill("2020 – 2023");
    await page.getByLabel("O que você fez nesse tempo").fill("Cuidei da família e fiz curso de Excel.");
    await ir(3);
    const item = page.locator('[data-lista="education"] > .jf-item').first();
    await item.getByLabel("Ainda estou cursando").check();
    await expect(item.getByLabel("Semestre e previsão (opcional)")).toBeVisible();
    await item.getByLabel("Semestre e previsão (opcional)").fill("3º semestre · formatura em 2028");

    await ir(7);
    await page.locator('.jf-modelo[data-modelo="retorno"]').click();
    await expect(papel.locator(".cv--retorno .cv-pausa")).toContainText("Cuidei da família");
    await page.locator('.jf-modelo[data-modelo="comercio"]').click();
    await expect(papel.locator(".cv--comercio .cv-selo")).toContainText("Fins de semana e feriados");
    await page.locator('.jf-modelo[data-modelo="estagio"]').click();
    await expect(papel.locator(".cv--estagio .cv-curso")).toContainText("3º semestre · formatura em 2028");
    await page.locator('.jf-modelo[data-modelo="carteira"]').click();
    await expect(papel.locator(".cv-secao--pausa")).toContainText("2020 – 2023");

    await ir(8);
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator('[data-baixar="word"]').click()]);
    const docx = join(pasta, `lote2-${test.info().project.name}.docx`);
    await download.saveAs(docx);
    const xml = lerDoZip(docx, "word/document.xml").toString("utf8");
    for (const t of ["Fins de semana e feriados", "Pausa na carreira", "Cuidei da família", "3º semestre"]) expect(xml, t).toContain(t);
    expect(erros).toEqual([]);
  });
});

test.describe("lote 3: CNH e carga horária", () => {
  test("CNH no topo do Rota, carga horária somada no Serviço público e os dois no Word", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("form.html");
    const papel = page.frameLocator("#jf-previa-quadro");
    const ir = (n) => page.evaluate((k) => JF.formulario.irPara(k, { focar: false }), n);
    await ir(0);
    await page.getByText("Mais: site, CNH, disponibilidade e registro profissional").click();
    await page.getByLabel("Carteira de motorista (CNH)").fill("Categoria D · EAR");
    await ir(3);
    const lista = page.locator('[data-lista="courses"]');
    for (const [nome, horas] of [["Direção defensiva", "20 h"], ["Primeiros socorros", "8 h"]]) {
      await page.locator('[data-adicionar="courses"]').click();
      const item = lista.locator(".jf-item").last();
      await item.getByLabel("Nome do curso").fill(nome);
      await item.getByLabel("Carga horária (opcional)").fill(horas);
    }
    await ir(7);
    await page.locator('.jf-modelo[data-modelo="transporte"]').click();
    await expect(papel.locator(".cv--transporte .cv-cnh-cat")).toHaveText("D");
    await expect(papel.locator(".cv--transporte .cv-cnh-extra")).toHaveText("EAR");
    await page.locator('.jf-modelo[data-modelo="publico"]').click();
    await expect(papel.locator(".cv--publico tfoot")).toContainText("28 h");
    await page.locator('.jf-modelo[data-modelo="carteira"]').click();
    await expect(papel.locator(".cv-contato--cnh")).toContainText("CNH Categoria D · EAR");
    await expect(papel.locator(".cv-secao--cursos")).toContainText("8 h");

    await ir(8);
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator('[data-baixar="word"]').click()]);
    const docx = join(pasta, `lote3-${test.info().project.name}.docx`);
    await download.saveAs(docx);
    const xml = lerDoZip(docx, "word/document.xml").toString("utf8");
    for (const t of ["Categoria D · EAR", "20 h", "8 h"]) expect(xml, t).toContain(t);
    expect(erros).toEqual([]);
  });
});

test.describe("revisão de 30/12: 404, contagem de modelos", () => {
  test("404: pular para o conteúdo não sai da página e mostra os currículos guardados", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("404.html");
    await expect(page.locator("#pv-404-total")).toHaveText("Seu currículo continua aqui.");
    const antes = page.url();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(antes);
    await expect(page.locator("#conteudo")).toBeFocused();
    expect(erros).toEqual([]);
  });

  test("o número de modelos da Sobre e da página inicial é o do motor", async ({ page }) => {
    await preparar(page);
    await page.goto("index.html");
    const total = await page.evaluate(() => JF.modelos.lista().length);
    await page.goto("sobre.html");
    await expect(page.locator(".criador-ficha__campos div").filter({ hasText: "Modelos de currículo" }).locator("dd")).toHaveText(String(total));
    await expect(page.locator(".sb-pontos")).toContainText(`${total} modelos`);
  });
});

test.describe("dicas: busca, antes e depois, guia", () => {
  test("procura sem acento, abre pelo endereço, troca exemplos e marca o guia", async ({ page }) => {
    const erros = await preparar(page);
    await page.goto("dicas.html");
    await page.getByLabel("Procurar nas dicas").fill("salario");
    await expect(page.locator("#dc-resultado")).toHaveText("1 pergunta encontrada");
    await expect(page.locator("#q-salario")).toHaveAttribute("open", "");
    await expect(page.locator("#q-foto")).toBeHidden();
    await page.getByLabel("Procurar nas dicas").fill("xyzw");
    await expect(page.locator("#dc-nada")).toBeVisible();
    await page.getByLabel("Procurar nas dicas").fill("");
    await expect(page.locator("#q-foto")).toBeVisible();

    await page.getByRole("link", { name: "Preciso de foto?" }).click();
    await expect(page.locator("#q-foto")).toHaveAttribute("open", "");

    await page.goto("dicas.html#experiencia");
    await expect(page.locator("#q-contar")).toHaveAttribute("open", "");
    const ad = page.locator("#q-contar [data-carrossel]");
    await expect(ad.locator(".dc-ad-atual")).toContainText("80 clientes por dia");
    await ad.getByRole("button", { name: "Próximo exemplo" }).click();
    await expect(ad.locator(".dc-ad-atual")).toContainText("30 fornecedores");
    await expect(ad).toContainText("Exemplo 2 de 3");
    await expect(page.locator('.dc-guia-lista a[data-parte="experiencia"]')).toContainText("lido");
    expect(erros).toEqual([]);
  });
});

test.describe("dicas", () => {
  test("“Usar no meu currículo” troca o objetivo depois de perguntar", async ({ page }) => {
    await preparar(page);
    await page.goto("dicas.html");
    await page.locator("#q-objetivo summary").click();
    await page.getByRole("button", { name: "Usar no meu currículo" }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Trocar" }).click();
    await expect(page.locator(".jf-aviso", { hasText: "virou o objetivo" })).toBeVisible();
    const b = await banco(page);
    expect(b.lista[0].dados.objective).toMatch(/^Atuar como atendente/);
  });
});

test.describe("letra e conferência", () => {
  test("a letra escolhida vai para a prévia e só ela é pedida", async ({ page }) => {
    await preparar(page);
    const pedidas = [];
    page.on("request", (r) => { if (/fonts\.googleapis\.com\/css2/.test(r.url())) pedidas.push(r.url()); });
    await page.goto("form.html");
    await page.evaluate(() => JF.formulario.irPara(7));
    await page.getByRole("tab", { name: "Letra" }).click();
    await page.locator("#jf-fonte").selectOption("lora");
    await expect(page.frameLocator("#jf-previa-quadro").locator(".cv.cv--fonte-livre")).toHaveCount(1);
    const daPrevia = pedidas.filter((u) => /Lora/.test(u));
    expect(daPrevia.length).toBeGreaterThan(0);
    expect(pedidas.some((u) => /Merriweather|Roboto/.test(u))).toBe(false);
  });

  test("a conferência avisa sobre CPF e leva até o campo", async ({ page }) => {
    await preparar(page, { dados: { ...DADOS, objective: "CPF 123.456.789-00. Analista financeira." } });
    await page.goto("form.html");
    await page.evaluate(() => JF.formulario.irPara(8));
    const item = page.locator(".jf-conf--sugestao", { hasText: "CPF" });
    await expect(item).toBeVisible();
    await item.locator("[data-ir]").click();
    await expect(page.locator("#titulo-etapa-1")).toBeVisible();
  });
});

test.describe("página inicial", () => {
  test("o carrossel mostra todos os modelos e “Usar este modelo” abre o editor com ele", async ({ page }) => {
    const erros = await preparar(page, { dados: null });
    await page.goto("index.html");
    const total = await page.evaluate(() => JF.modelos.lista().length);
    await expect(page.locator(".ini-peca")).toHaveCount(total);
    await expect(page.locator(".ini-contagem, [data-carrossel-total]")).toHaveCount(0);
    // Os cartões perto da tela têm um currículo de verdade (Shadow DOM), fora do Tab; os outros são desenhados ao chegar perto.
    const desenhados = page.locator(".ini-peca[data-desenhado]");
    expect(await desenhados.count()).toBeGreaterThan(0);
    expect(await desenhados.count()).toBeLessThan(total);
    const temCv = await desenhados.evaluateAll((lis) => lis.every((li) => { const c = li.querySelector(".ini-peca-cv"); return c.inert && c.shadowRoot && c.shadowRoot.querySelector(".cv"); }));
    expect(temCv).toBe(true);
    await page.locator('[data-carrossel="-1"]').click();
    await expect(page.locator(".ini-peca").last()).toHaveAttribute("data-desenhado", "1");
    await page.locator('[data-carrossel="1"]').click();
    await expect(page.locator('[data-carrossel="-1"]')).toBeEnabled();
    await page.getByRole("button", { name: "Usar o modelo Direto" }).click({ force: true });
    await expect(page).toHaveURL(/form\.html/);
    await expect(page.locator('.jf-modelo[data-modelo="direto"]')).toHaveAttribute("aria-checked", "true");
    expect(erros).toEqual([]);
  });

  test("“Qual formato enviar” troca pelas setas do teclado", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("index.html");
    await page.getByRole("tab", { name: /Site de vagas/ }).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("tab", { name: /WhatsApp/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /WhatsApp/ })).toBeFocused();
    await expect(page.locator('#painel-formato [data-f="formato"]')).toHaveText("PNG");
    await page.keyboard.press("End");
    await expect(page.locator('#painel-formato [data-f="formato"]')).toHaveText("Word");
  });

  test("pergunta abre e fecha; com currículo guardado aparece “Continuar”", async ({ page }) => {
    await preparar(page);
    await page.goto("index.html");
    await expect(page.locator("#jf-continuar")).toBeVisible();
    await expect(page.locator('#jf-continuar [data-continuar="titulo"]')).toHaveText("Currículo de Mariana");
    await expect(page.locator('.ini-capa [data-acao="comecar"]')).toContainText("Começar outro currículo");
    const p = page.locator(".ini-pergunta").first();
    await p.locator("summary").click();
    await expect(p).toHaveAttribute("open", "");
    await expect(p.locator(".ini-pergunta-r")).toBeVisible();
    await p.locator("summary").click();
    await expect(p).not.toHaveAttribute("open", "");
  });
});

test.describe("navegação inferior no celular", () => {
  test("aparece em todas as páginas (menos no editor), marca a atual e não fica sob o botão de acessibilidade", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só no celular");
    await preparar(page);
    for (const [pagina, atual] of [["index.html", "Início"], ["curriculos.html", "Currículos"], ["dicas.html", "Dicas"], ["sobre.html", null]]) {
      await page.goto(pagina);
      const nav = page.getByRole("navigation", { name: "Navegação do celular" });
      await expect(nav).toBeVisible();
      if (atual) await expect(nav.getByRole("link", { name: atual })).toHaveAttribute("aria-current", "page");
      else await expect(nav.locator(".jf-nav-inferior-menu")).toHaveClass(/jf-atual/);
      await expect(page.locator("#mobile-menu-toggle")).toBeHidden();
      const caixaNav = await nav.boundingBox();
      const gatilho = page.locator(".a11y-gatilho");
      if (await gatilho.count()) {
        const g = await gatilho.boundingBox();
        expect(g.y + g.height, pagina).toBeLessThanOrEqual(caixaNav.y);
      }
    }
    await page.goto("form.html");
    await expect(page.getByRole("navigation", { name: "Navegação do celular" })).toHaveCount(0);
    await expect(page.locator(".jf-barra-celular")).toBeVisible();
    await page.goto("index.html");
    await page.getByRole("navigation", { name: "Navegação do celular" }).getByRole("link", { name: "Dicas" }).click();
    await expect(page).toHaveURL(/dicas\.html/);
  });
});

test.describe("guia de trabalho: menu, links, carrossel, bloco do criador", () => {
  test("menu inferior: ação principal no centro e “Menu” com todas as páginas, que fecha com Esc", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só no celular");
    await preparar(page);
    await page.goto("sobre.html");
    const nav = page.getByRole("navigation", { name: "Navegação do celular" });
    const nomes = await nav.locator("li").allInnerTexts();
    expect(nomes.map((t) => t.trim())).toEqual(["Início", "Currículos", "Criar", "Dicas", "Menu"]);
    const tamanhos = await nav.locator("li span").evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    tamanhos.forEach((t) => expect(t).toBeGreaterThanOrEqual(12));
    const botao = nav.getByRole("button", { name: "Menu" });
    await botao.click();
    const painel = page.getByRole("dialog", { name: "Menu" });
    await expect(painel).toBeVisible();
    for (const nome of ["Início", "Criar currículo", "Meus currículos", "Carta de apresentação", "Dicas", "Sobre", "Apoie", "Privacidade"]) {
      await expect(painel.getByRole("link", { name: nome, exact: true })).toBeVisible();
    }
    await expect(painel.getByRole("link", { name: "Sobre", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(painel.getByRole("link", { name: "fg.bieco@gmail.com" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(painel).toBeHidden();
    await expect(botao).toBeFocused();
    await botao.click();
    await painel.getByRole("button", { name: "Acessibilidade" }).click();
    await expect(painel).toBeHidden();
    await expect(page.locator(".a11y-painel, [role='dialog'].a11y-janela, .a11y-janela").first()).toBeVisible();
  });

  test("nenhum link tem sublinhado, e o link no meio do texto tem fundo de marca-texto", async ({ page }) => {
    await preparar(page);
    for (const pagina of PAGINAS) {
      await page.goto(pagina);
      const comLinha = await page.evaluate(() => [...document.querySelectorAll("a")].filter((a) => getComputedStyle(a).textDecorationLine !== "none").map((a) => a.textContent.trim().slice(0, 30)));
      expect(comLinha, pagina).toEqual([]);
    }
    await page.goto("privacidade.html");
    const link = page.locator("main a:not([class])").first();
    expect(await link.evaluate((a) => getComputedStyle(a).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
    expect(await link.evaluate((a) => getComputedStyle(a).fontWeight)).toBe("600");
  });

  test("o carrossel de modelos dá a volta nas setas e no teclado", async ({ page }) => {
    await preparar(page);
    await page.goto("index.html");
    const trilho = page.locator("#ini-trilho");
    await expect(page.locator('[data-carrossel="-1"]')).toBeEnabled();
    await page.locator('[data-carrossel="-1"]').click();
    await expect.poll(() => trilho.evaluate((t) => t.scrollLeft + t.clientWidth >= t.scrollWidth - 4)).toBe(true);
    await expect(page.locator('[data-carrossel="1"]')).toBeEnabled();
    await page.locator('[data-carrossel="1"]').click();
    await expect.poll(() => trilho.evaluate((t) => t.scrollLeft)).toBeLessThan(4);
    await trilho.focus();
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => trilho.evaluate((t) => t.scrollLeft + t.clientWidth >= t.scrollWidth - 4)).toBe(true);
    await expect(page.locator("[data-carrossel-anuncio]")).toContainText(/Modelos \d+ a \d+ de \d+/);
  });

  test("a seta pula de tela em tela: tantos modelos quantos cabem", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const largura of [390, 820, 1440]) {
      await page.setViewportSize({ width: largura, height: 900 });
      await page.goto("index.html");
      const trilho = page.locator("#ini-trilho");
      const { passo, cabem } = await trilho.evaluate((t) => {
        const [a, b] = t.querySelectorAll(".ini-peca");
        const passo = b.getBoundingClientRect().left - a.getBoundingClientRect().left;
        return { passo, cabem: Math.max(1, Math.floor((t.clientWidth + 8) / passo)) };
      });
      await page.locator('[data-carrossel="1"]').click();
      await expect.poll(() => trilho.evaluate((t) => Math.round(t.scrollLeft)), `${largura}px`).toBe(Math.round(cabem * passo));
      if (largura >= 820) expect(cabem, `${largura}px`).toBeGreaterThan(1);
    }
  });

  test("os quatro cartões abaixo do hero aparecem antes dos modelos", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.goto("index.html");
    const cartoes = page.locator(".ini-garantias li");
    await expect(cartoes).toHaveCount(4);
    await expect(cartoes.locator("h2")).toHaveText(["Sem conta", "Sem anúncios", "Sem marca d’água", "No seu aparelho"]);
    const [fimCapa, inicioCartoes, inicioModelos] = await page.evaluate(() => [".ini-capa", ".ini-garantias", ".ini-modelos"].map((s, i) => { const r = document.querySelector(s).getBoundingClientRect(); return i === 0 ? r.bottom : r.top; }));
    expect(inicioCartoes).toBeGreaterThanOrEqual(fimCapa - 1);
    expect(inicioModelos).toBeGreaterThan(inicioCartoes);
  });

  test("bloco do criador: faixa só nas páginas certas, campos preenchidos e nada da cidade", async ({ page }) => {
    const erros = await preparar(page);
    for (const pagina of PAGINAS) {
      await page.goto(pagina);
      const html = await page.content();
      expect(html.includes("{{"), `${pagina} com campo vazio`).toBe(false);
      const comFaixa = ["curriculos.html", "dicas.html", "privacidade.html", "404.html"].includes(pagina);
      await expect(page.locator(".criador-faixa"), pagina).toHaveCount(comFaixa ? 1 : 0);
      await expect(page.locator(".criador-inicio"), pagina).toHaveCount(pagina === "index.html" ? 1 : 0);
    }
    await page.goto("sobre.html");
    await expect(page.locator(".criador-ficha__campos")).toContainText("Estado de São Paulo");
    await expect(page.locator(".criador-projetos .criador-projeto")).toHaveCount(4);
    await expect(page.locator(".criador-projetos")).not.toContainText("JobFrame");
    const texto = await page.locator("main").innerText();
    expect(texto).not.toMatch(/Tatuí, SP|\(\d{2}\)\s?9?\d{4}/);
    const exemplos = await (await page.request.get("assets/js/inicio.js")).text();
    expect(exemplos).not.toContain("city: 'Tatuí'");
    await page.goto("apoie.html");
    await expect(page.locator(".criador-pix__chave")).toHaveText("fg.bieco@gmail.com");
    await expect(page.locator(".criador-pix__qr img")).toBeVisible();
    expect(erros).toEqual([]);
  });

  test("o ano do rodapé vem do relógio do aparelho", async ({ page }) => {
    await preparar(page);
    await page.clock.setFixedTime(new Date("2027-03-10T12:00:00"));
    await page.goto("privacidade.html");
    await expect(page.locator("[data-ano-atual]")).toHaveText("2027");
  });

  test("cada página tem prévia de link com imagem própria; a 404 fica fora do Google", async ({ page, request }) => {
    await preparar(page);
    for (const pagina of PAGINAS.filter((p) => p !== "404.html")) {
      await page.goto(pagina);
      const imagem = await page.locator('meta[property="og:image"]').getAttribute("content");
      expect(imagem, pagina).toMatch(/^https:\/\/.+\/src\/previas\/.+\.png$/);
      const local = await request.get(imagem.replace(/^https:\/\/[^/]+\/[^/]+\//, ""));
      expect(local.ok(), imagem).toBe(true);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /JobFrame/);
    }
    await page.goto("404.html");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    const mapa = await (await request.get("sitemap.xml")).text();
    expect(mapa).toContain("apoie.html");
    expect(mapa).not.toContain("404.html");
  });
});

test.describe("todas as páginas", () => {
  {
    for (const pagina of PAGINAS) {
      test(`${pagina} sem violações do axe e sem erros`, async ({ page }) => {
        const erros = await preparar(page);
        await page.goto(pagina);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => { document.querySelectorAll('.ini-revela').forEach((e) => e.classList.add('ini-visivel')); document.querySelectorAll('.sb-revela').forEach((e) => e.classList.add('sb-visivel')); document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* animação sem fim (brilho do título) */ } }); });
        // A barra fixa do celular cobre o que estiver atrás dela na posição atual da rolagem; no fim da página nada fica coberto.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .exclude("#jf-previa-quadro").exclude(".jf-modelo-mini").exclude(".mc-papel").exclude("#jf-carta-papel").exclude(".ct-versao-mini")
          .analyze();
        const resumo = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
        expect(resumo, resumo.join("\n")).toEqual([]);
        expect(erros.filter((e) => !/404/.test(e))).toEqual([]);
      });
    }
  }

  for (const largura of [320, 390, 820, 1440]) {
    test(`nenhuma página rola para os lados em ${largura}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, "larguras fixas no computador");
      await page.setViewportSize({ width: largura, height: 800 });
      await preparar(page);
      for (const pagina of PAGINAS) {
        await page.goto(pagina);
        await page.waitForTimeout(300);
        const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(sobra, `${pagina} em ${largura}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe("revisões 15 e 16: menus, acessibilidade, bloco do criador e página inicial", () => {
  test("topo do computador: links no centro e traço dourado embaixo do link atual", async ({ page, isMobile }) => {
    test.skip(isMobile, "só no computador");
    await preparar(page, { dados: null });
    await page.goto("dicas.html");
    const nav = await page.locator(".jf-nav ul").boundingBox();
    const largura = page.viewportSize().width;
    expect(Math.abs(nav.x + nav.width / 2 - largura / 2)).toBeLessThan(3);
    const traco = await page.locator('.jf-nav a[aria-current="page"]').evaluate((a) => {
      const r = a.getBoundingClientRect();
      const c = getComputedStyle(a, "::before");
      return { meio: r.height / 2, cima: parseFloat(c.top), escala: c.transform };
    });
    expect(traco.cima).toBeGreaterThan(traco.meio);
  });

  test("logo e favicon com fundo claro", async ({ page }) => {
    await page.goto("index.html");
    const cor = await page.evaluate(async () => {
      const img = new Image();
      img.src = "src/logo-128.png";
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(64, 20, 1, 1).data];
    });
    expect(cor[0] + cor[1] + cor[2]).toBeGreaterThan(650);
  });

  test("hero: Nicolas à esquerda, Felipe no meio e Bruno à direita, sem contato pessoal", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.goto("index.html");
    const folhas = page.locator("#ini-mesa .ini-folha");
    await expect(folhas.nth(0)).toContainText("Nicolas Ferreira Candido");
    await expect(folhas.nth(1)).toContainText("Felipe Gustavo Bieco");
    await expect(folhas.nth(2)).toContainText("Bruno Moraes Moreira");
    const texto = await page.locator("#ini-mesa").innerText();
    expect(texto).not.toMatch(/@|\(\d{2}\)|Tatuí/);
  });

  test("filtros dos modelos: fila sem setas nem barra, que o mouse arrasta", async ({ page, isMobile }) => {
    test.skip(isMobile, "o arraste com mouse é do computador");
    await preparar(page, { dados: null });
    await page.setViewportSize({ width: 820, height: 900 });
    await page.goto("index.html");
    const fila = page.locator("#ini-filtros");
    await expect(fila.locator("button:not([data-filtro])")).toHaveCount(0);
    expect(await fila.evaluate((f) => [getComputedStyle(f).scrollbarWidth, f.offsetHeight - f.clientHeight])).toEqual(["none", 0]);
    expect(await fila.evaluate((f) => f.scrollWidth > f.clientWidth)).toBe(true);
    await fila.scrollIntoViewIfNeeded();
    const caixa = await fila.boundingBox();
    await page.mouse.move(caixa.x + caixa.width - 40, caixa.y + 20);
    await page.mouse.down();
    await page.mouse.move(caixa.x + 60, caixa.y + 20, { steps: 8 });
    await page.mouse.up();
    expect(await fila.evaluate((f) => f.scrollLeft)).toBeGreaterThan(100);
    await expect(fila.locator('[data-filtro="todos"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("botão de acessibilidade: flutua só na inicial e fica no topo nas outras, com o mesmo nome", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.goto("index.html");
    const flutuante = page.locator(".a11y-gatilho");
    await expect(flutuante).toBeVisible();
    await expect(flutuante).toHaveAccessibleName("Acessibilidade");
    await expect(page.locator(".jf-topo [data-abrir-acessibilidade]")).toHaveCount(0);
    // No começo do Tab: logo depois do "Pular para o conteúdo".
    await page.keyboard.press("Tab");
    await expect(page.locator(".jf-pular")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(flutuante).toBeFocused();
    for (const pagina of ["dicas.html", "sobre.html", "form.html", "404.html"]) {
      await page.goto(pagina);
      await expect(page.locator(".a11y-gatilho"), pagina).toHaveCount(0);
      const noTopo = page.locator(".jf-topo [data-abrir-acessibilidade]");
      await expect(noTopo, pagina).toBeVisible();
      await expect(noTopo, pagina).toHaveAccessibleName("Acessibilidade");
    }
    const noTopo = page.locator(".jf-topo [data-abrir-acessibilidade]");
    await noTopo.click();
    const painel = page.locator(".a11y-painel");
    await expect(painel).toHaveClass(/a11y-painel--aberto/);
    await expect(painel).not.toHaveClass(/a11y-painel--esquerda/);
    await expect(noTopo).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(painel).not.toHaveClass(/a11y-painel--aberto/);
    await expect(noTopo).toBeFocused();
  });

  test("menu de acessibilidade na cor do site e Guia de Comandos com o arraste", async ({ page }) => {
    await preparar(page, { dados: null });
    await page.goto("dicas.html");
    await page.locator(".jf-topo [data-abrir-acessibilidade]").click();
    expect(await page.locator(".a11y-painel__topo").evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(220, 198, 164)");
    await page.getByRole("button", { name: "Guia de Comandos" }).click();
    const janela = page.getByRole("dialog", { name: "Guia de Comandos" });
    await expect(janela).toContainText("Arraste da esquerda para a direita");
    await expect(janela).toContainText("Alt");
  });

  test("tema único: sem botão de troca, escuro sempre e sem a chave antiga", async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem("x")) { sessionStorage.setItem("x", "1"); localStorage.setItem("jobframe-tema", "claro"); } });
    await page.goto("dicas.html");
    await expect(page.locator("[data-trocar-tema], .jf-tema-botao")).toHaveCount(0);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#101A2F");
    expect(await page.locator(".jf-topo").evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(16, 26, 47)");
    expect(await page.evaluate(() => localStorage.getItem("jobframe-tema"))).toBeNull();
  });

  test("rodapé sem o link do código e logo sem girar no hover", async ({ page, isMobile }) => {
    await preparar(page, { dados: null });
    await page.goto("index.html");
    await expect(page.locator(".jf-rodape")).not.toContainText("GitHub");
    test.skip(isMobile, "hover só com mouse");
    for (const marca of [".jf-topo .jf-marca", ".jf-rodape .jf-marca"]) {
      await page.locator(marca).hover();
      await page.waitForTimeout(300);
      expect(await page.locator(`${marca} .jf-logo`).evaluate((e) => getComputedStyle(e).transform), marca).toBe("none");
    }
  });

  test("celular: arrastar da esquerda abre a acessibilidade; da direita, o menu lateral; carrossel e rolagem não abrem", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só em tela de toque");
    await preparar(page, { dados: null });
    await page.goto("index.html");
    const cdp = await page.context().newCDPSession(page);
    const arrastar = async (x0, y0, x1, y1) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 12; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / 12, y: y0 + ((y1 - y0) * i) / 12 }] });
        await page.waitForTimeout(16);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(450);
    };
    const largura = page.viewportSize().width;
    const painel = page.locator(".a11y-painel");
    const menu = page.locator("#jf-menu-completo");
    await arrastar(30, 300, largura - 60, 305);
    await expect(painel).toHaveClass(/a11y-painel--aberto/);
    await expect(painel).toHaveClass(/a11y-painel--esquerda/);
    await arrastar(largura - 40, 300, 40, 305);
    await expect(painel).not.toHaveClass(/a11y-painel--aberto/);
    await arrastar(largura - 30, 300, 60, 305);
    await expect(menu).toHaveAttribute("open", "");
    const caixa = await menu.boundingBox();
    expect(Math.round(caixa.x + caixa.width)).toBe(largura);
    await arrastar(caixa.x + 20, 300, largura - 10, 305);
    await expect(menu).not.toHaveAttribute("open", "");
    await arrastar(200, 250, 205, 650);
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(painel).not.toHaveClass(/a11y-painel--aberto/);
    const trilho = page.locator("#ini-trilho");
    await trilho.scrollIntoViewIfNeeded();
    const t = await trilho.boundingBox();
    await arrastar(largura - 30, t.y + 120, 40, t.y + 125);
    await arrastar(30, t.y + 120, largura - 40, t.y + 125);
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(painel).not.toHaveClass(/a11y-painel--aberto/);
  });

  test("menu lateral entra pela direita, encosta no topo e na base, e fecha tocando fora", async ({ page, isMobile }) => {
    test.skip(!isMobile, "o botão Menu é do celular");
    await preparar(page, { dados: null });
    await page.goto("dicas.html");
    await page.locator(".jf-nav-inferior-menu").click();
    const menu = page.locator("#jf-menu-completo");
    await expect(menu).toHaveClass(/jf-entrou/);
    await page.waitForTimeout(400);
    const caixa = await menu.boundingBox();
    const tela = page.viewportSize();
    expect(Math.round(caixa.x + caixa.width)).toBe(tela.width);
    expect(Math.round(caixa.y)).toBe(0);
    expect(Math.round(caixa.height)).toBe(tela.height);
    await page.mouse.click(10, tela.height / 2);
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(page.locator(".jf-nav-inferior-menu")).toBeFocused();
  });

  test("página inicial: ficha com o Pix à direita, outros projetos sem o JobFrame e uma bolinha por avanço", async ({ page, isMobile }) => {
    const erros = await preparar(page, { dados: null });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("index.html");
    const inicio = page.locator(".criador-inicio");
    await expect(inicio.locator(".criador-ficha__campos dt")).toHaveText(["Criador", "Profissão"]);
    await expect(inicio.locator(".criador-pix__chave")).toHaveText("fg.bieco@gmail.com");
    await inicio.locator(".criador-pix").scrollIntoViewIfNeeded();
    await expect(inicio.locator(".criador-pix__qr img")).toBeVisible();
    const [dados, pix] = [await inicio.locator(".criador-ficha__dados").boundingBox(), await inicio.locator(".criador-pix").boundingBox()];
    if (isMobile) expect(pix.y).toBeGreaterThanOrEqual(dados.y + dados.height);
    else expect(pix.x).toBeGreaterThanOrEqual(dados.x + dados.width);
    await expect(inicio.locator(".criador-projeto")).toHaveCount(4);
    await expect(inicio.locator("criador-projetos")).not.toContainText("JobFrame");
    const acesas = () => inicio.locator("[data-posicao] span").evaluateAll((s) => s.map((b, i) => (b.classList.contains("atual") ? i : -1)).filter((i) => i >= 0));
    for (const esperada of [0, 1, 2, 3, 0]) {
      await expect.poll(acesas).toEqual([esperada]);
      await inicio.locator("[data-proximo]").click();
    }
    expect(erros).toEqual([]);
  });

  test("celular: menu de acessibilidade ocupa 90% da largura e a faixa que sobra fecha", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só no celular");
    await preparar(page, { dados: null });
    await page.goto("index.html");
    const largura = page.viewportSize().width;
    await page.locator(".a11y-gatilho").click();
    const painel = page.locator(".a11y-painel");
    await expect.poll(() => painel.evaluate((e) => Math.round(e.getBoundingClientRect().left))).toBe(Math.round(largura * 0.1));
    await page.mouse.click(8, 400);
    await expect(painel).not.toHaveClass(/a11y-painel--aberto/);
  });

  test("editor no celular: botão de menu à direita, ao lado do de acessibilidade, sem encostar no nome", async ({ page, isMobile }) => {
    test.skip(!isMobile, "o botão de menu do topo é do celular e do tablet");
    await preparar(page);
    for (const pagina of ["form.html", "carta.html"]) {
      await page.goto(pagina);
      const marca = await page.locator(".jf-topo .jf-marca").boundingBox();
      const menu = await page.locator(".jf-menu-botao").boundingBox();
      const a11y = await page.locator(".jf-topo [data-abrir-acessibilidade]").boundingBox();
      expect(menu.x, pagina).toBeGreaterThan(marca.x + marca.width + 8);
      expect(a11y.x - (menu.x + menu.width), pagina).toBeGreaterThanOrEqual(0);
      expect(a11y.x - (menu.x + menu.width), pagina).toBeLessThan(16);
      expect(Math.abs(menu.y + menu.height / 2 - (a11y.y + a11y.height / 2)), pagina).toBeLessThan(2);
    }
  });

  test("celular: as três folhas do hero aparecem, e tocar numa a traz para a frente", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só no celular");
    await preparar(page, { dados: null });
    await page.goto("index.html");
    const largura = page.viewportSize().width;
    const folhas = page.locator("#ini-mesa .ini-folha");
    for (let i = 0; i < 3; i++) {
      await expect(folhas.nth(i)).toBeVisible();
      const caixa = await folhas.nth(i).boundingBox();
      expect(caixa.x, `folha ${i + 1}`).toBeGreaterThanOrEqual(0);
      expect(caixa.x + caixa.width, `folha ${i + 1}`).toBeLessThanOrEqual(largura);
    }
    const esquerda = await folhas.nth(0).boundingBox();
    await page.touchscreen.tap(esquerda.x + 12, esquerda.y + esquerda.height / 2);
    await expect(folhas.nth(0)).toHaveClass(/ini-folha--ativa/);
    await expect(page.locator("#ini-mesa")).toHaveClass(/ini-mesa--aberta/);
    expect(await folhas.nth(0).evaluate((e) => getComputedStyle(e).zIndex)).toBe("3");
    await page.touchscreen.tap(largura / 2, 60);
    await expect(page.locator("#ini-mesa")).not.toHaveClass(/ini-mesa--aberta/);
  });

  test("outros projetos: elemento pronto do bloco, com foto e a cor de cada site, que dá a volta", async ({ page, isMobile }) => {
    await preparar(page, { dados: null });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("sobre.html");
    const secao = page.locator("criador-projetos");
    const cartoes = secao.locator(".criador-projeto");
    await expect(cartoes).toHaveCount(4);
    await expect(secao).not.toContainText("JobFrame");
    const cores = { lions: "rgb(11, 63, 155)", planeta: "rgb(232, 112, 19)", lunna: "rgb(219, 23, 132)", treineiros: "rgb(9, 86, 93)" };
    for (let i = 0; i < 4; i++) {
      const c = cartoes.nth(i);
      const src = await c.locator(".criador-projeto__foto").getAttribute("src");
      const id = src.match(/projeto-(\w+)-540\.webp$/)[1];
      expect((await page.request.get(src)).ok(), src).toBe(true);
      const [borda, fundo, letra] = await c.evaluate((e) => { const b = e.querySelector(".criador-projeto__ver"); return [getComputedStyle(e).borderTopColor, getComputedStyle(b).backgroundColor, getComputedStyle(b).color]; });
      expect(borda, id).toBe(cores[id]);
      expect(fundo, id).toBe(cores[id]);
      expect(letra).toBe("rgb(255, 255, 255)");
    }
    const visiveis = () => cartoes.evaluateAll((els) => els.filter((e) => !e.closest("li").inert).length);
    expect(await visiveis()).toBe(isMobile ? 1 : 2);
    const primeiro = () => cartoes.first().locator("strong").textContent();
    const antes = await primeiro();
    // O cartão muda de ponta ao fim de cada giro: depois de 4 avanços, o primeiro volta a ser o mesmo.
    for (let i = 0; i < 4; i++) await secao.locator("[data-proximo]").click();
    await expect.poll(primeiro).toBe(antes);
    await secao.locator("[data-anterior]").click();
    await expect.poll(primeiro).not.toBe(antes);
  });
});
