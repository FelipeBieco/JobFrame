(function () {
  // Para incluir um projeto, siga o NOVO-PROJETO.md do bloco do criador.
  var PROJETOS = [
    {
      id: "lions",
      nome: "Lions Clube de Tatuí",
      texto: "Site do clube de serviço voluntário: causas, como participar, doar e ir aos eventos, com recursos de acessibilidade.",
      endereco: "https://lionsclubedetatui.org.br/",
      cor: "#0b3f9b"
    },
    {
      id: "planeta",
      nome: "Grupo Planeta - Soluções Industriais",
      texto: "Site institucional da empresa, do levantamento dos requisitos à entrega final.",
      endereco: "https://gpplaneta.com.br/",
      cor: "#e87013"
    },
    {
      id: "lunna",
      nome: "Lunna Presentes",
      texto: "Loja de presentes personalizados, como canecas, quadros e moletons, e de brindes corporativos.",
      endereco: "https://felipebieco.github.io/Lunna-Presentes/",
      cor: "#db1784"
    },
    {
      id: "treineiros",
      nome: "Treineiros - Simulados e Provas",
      texto: "Simulados gratuitos com as provas oficiais da ETEC, da FATEC e do Enem, sem cadastro e com explicação em cada questão.",
      endereco: "https://felipebieco.github.io/Treineiros/",
      cor: "#09565d"
    },
    {
      id: "jobframe",
      nome: "JobFrame - Currículos e Cartas",
      texto: "Currículos e cartas gratuitos, sem cadastro, com 25 modelos e arquivo pronto em PDF, Word ou imagem.",
      endereco: "https://felipebieco.github.io/JobFrame/",
      cor: "#101a2f"
    }
  ];

  var FOTOS = new URL("../../src/criador/", document.currentScript.src).href;

  function icone(desenho) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + desenho + '"/></svg>';
  }

  function semPrefixo(endereco) {
    return endereco.replace(/^https?:\/\/(www\.)?/, "").toLowerCase();
  }

  function cartao(projeto) {
    var foto = FOTOS + "projeto-" + projeto.id;
    return '<li><a class="criador-projeto" style="--cor-do-site: ' + projeto.cor + '" href="' + projeto.endereco + '" target="_blank" rel="noopener">' +
      '<img class="criador-projeto__foto" loading="lazy" sizes="(min-width: 48rem) 33rem, 100vw" srcset="' + foto + "-540.webp 540w, " + foto + '-1080.webp 1080w" src="' + foto + '-540.webp" width="540" height="240" alt="">' +
      '<span class="criador-projeto__corpo">' +
        "<strong>" + projeto.nome + "</strong>" +
        '<span class="criador-projeto__texto">' + projeto.texto + "</span>" +
        '<span class="criador-botao criador-botao--cheio criador-projeto__ver">Acessar site<span class="criador-so-leitor"> (abre em nova aba)</span>' + icone("M7 17 17 7M8 7h9v9") + "</span>" +
      "</span></a></li>";
  }

  function secao(projetos) {
    return '<section class="criador" aria-labelledby="criador-outros" data-a11y-sem-gesto>' +
      '<div class="criador-titulo"><h2 id="criador-outros">Outros <em>projetos</em></h2></div>' +
      '<div class="criador-carrossel">' +
        '<button type="button" class="criador-seta criador-seta--anterior" data-anterior aria-label="Projeto anterior" hidden>' + icone("m15 5-7 7 7 7") + "</button>" +
        '<div class="criador-carrossel__janela"><ul class="criador-projetos">' + projetos.map(cartao).join("") + "</ul></div>" +
        '<button type="button" class="criador-seta criador-seta--proximo" data-proximo aria-label="Próximo projeto" hidden>' + icone("m9 5 7 7-7 7") + "</button>" +
        '<p class="criador-carrossel__posicao" data-posicao aria-hidden="true" hidden></p>' +
        '<p class="criador-so-leitor" role="status" data-aviso></p>' +
      "</div></section>";
  }

  function ligarCarrossel(carrossel, desligar) {
    var trilho = carrossel.querySelector("ul");
    var cartoes = Array.from(trilho.children);
    var posicao = carrossel.querySelector("[data-posicao]");
    var aviso = carrossel.querySelector("[data-aviso]");
    var setas = carrossel.querySelectorAll("[data-anterior], [data-proximo]");
    var semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
    var concluir = null;

    posicao.replaceChildren.apply(posicao, cartoes.map(function () { return document.createElement("span"); }));

    function visiveis() {
      return Number(getComputedStyle(trilho).getPropertyValue("--visiveis")) || 1;
    }

    function atualizar(avisar) {
      var quantos = visiveis();
      var gira = cartoes.length > quantos;
      var nomes = [];
      Array.from(trilho.children).forEach(function (cartao, i) {
        var aparece = i < quantos;
        cartao.inert = !aparece;
        posicao.children[cartoes.indexOf(cartao)].classList.toggle("atual", i === 0);
        if (aparece) nomes.push(cartao.querySelector("strong").textContent);
      });
      setas.forEach(function (seta) { seta.hidden = !gira; });
      posicao.hidden = !gira;
      if (avisar) aviso.textContent = "Mostrando " + nomes.join(" e ") + ", de " + cartoes.length + " projetos";
    }

    function girar(sentido) {
      if (concluir) concluir();
      if (cartoes.length <= visiveis()) return;

      var passo = trilho.children[1].offsetLeft - trilho.children[0].offsetLeft;
      // O cartão muda de ponta na lista: é isso que dá a volta sem fim e sem cópias.
      if (sentido < 0) trilho.prepend(trilho.lastElementChild);

      var quadros = [0, -passo].map(function (x) { return { transform: "translateX(" + x + "px)" }; });
      var animacao = trilho.animate(sentido < 0 ? quadros.reverse() : quadros, {
        duration: semMovimento.matches ? 0 : 350,
        easing: "ease-out",
        fill: "both"
      });
      concluir = function () {
        concluir = null;
        animacao.onfinish = null;
        if (sentido > 0) trilho.append(trilho.firstElementChild);
        animacao.cancel();
        atualizar(true);
      };
      animacao.onfinish = concluir;
    }

    carrossel.querySelector("[data-anterior]").addEventListener("click", function () { girar(-1); });
    carrossel.querySelector("[data-proximo]").addEventListener("click", function () { girar(1); });
    carrossel.addEventListener("keydown", function (evento) {
      if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
      evento.preventDefault();
      var foco = document.activeElement;
      girar(evento.key === "ArrowRight" ? 1 : -1);
      if (trilho.contains(foco)) carrossel.querySelector("[data-proximo]").focus();
    });

    var inicio = null;
    carrossel.addEventListener("touchstart", function (evento) { inicio = evento.touches[0]; }, { passive: true });
    carrossel.addEventListener("touchend", function (evento) {
      var fim = evento.changedTouches[0];
      var x = fim.clientX - inicio.clientX;
      if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(fim.clientY - inicio.clientY)) girar(x < 0 ? 1 : -1);
    });

    // Fora da janela, o navegador adiaria as fotos até o meio do giro.
    new IntersectionObserver(function (entradas, observador) {
      if (!entradas[0].isIntersecting) return;
      trilho.querySelectorAll("img").forEach(function (foto) { foto.loading = "eager"; });
      observador.disconnect();
    }, { rootMargin: "400px" }).observe(carrossel);

    carrossel.classList.add("criador-carrossel--pronto");
    addEventListener("resize", function () { atualizar(false); }, { signal: desligar });
    atualizar(false);
  }

  class CriadorProjetos extends HTMLElement {
    connectedCallback() {
      var atual = this.getAttribute("atual");
      var aqui = semPrefixo(location.href);
      var outros = PROJETOS.filter(function (projeto) {
        return projeto.id !== atual && !aqui.startsWith(semPrefixo(projeto.endereco));
      });
      this.innerHTML = secao(outros);
      this.controle = new AbortController();
      ligarCarrossel(this.querySelector(".criador-carrossel"), this.controle.signal);
    }

    disconnectedCallback() {
      this.controle.abort();
    }
  }

  CriadorProjetos.projetos = PROJETOS;
  CriadorProjetos.fotos = FOTOS;

  if (!customElements.get("criador-projetos")) customElements.define("criador-projetos", CriadorProjetos);
})();
