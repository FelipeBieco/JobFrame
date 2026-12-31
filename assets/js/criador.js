(function () {
  var PIX = {
    chave: "fg.bieco@gmail.com",
    nome: "Felipe Gustavo Bieco",
    qr: new URL("../../src/criador/pix-qr.webp", document.currentScript.src).href
  };

  document.querySelectorAll("[data-criador-pix]").forEach(function (cartao) {
    if (!PIX.chave) return;

    var qr = cartao.querySelector("[data-qr]");
    var chave = cartao.querySelector("[data-chave]");
    var botao = cartao.querySelector("[data-copiar]");
    var aviso = cartao.querySelector("[data-aviso]");
    var rotulo = botao.textContent;

    cartao.querySelector("[data-nome]").textContent = PIX.nome;
    var partes = PIX.chave.split(/(?<=@)/);
    chave.replaceChildren(partes[0], document.createElement("wbr"), partes[1] || "");
    cartao.querySelectorAll("[hidden]").forEach(function (item) { item.hidden = false; });

    // O texto "Pix em breve" só sai quando a imagem carrega.
    var imagem = new Image();
    imagem.alt = "QR code do Pix em nome de " + PIX.nome;
    imagem.onload = function () { qr.replaceChildren(imagem); };
    imagem.onerror = function () { qr.textContent = "Use a chave abaixo"; };
    imagem.src = PIX.qr;

    function copiou() {
      botao.textContent = "Chave copiada";
      aviso.textContent = "Chave Pix copiada";
      setTimeout(function () {
        botao.textContent = rotulo;
        aviso.textContent = "";
      }, 2500);
    }

    function selecionar() {
      getSelection().selectAllChildren(chave);
      aviso.textContent = "Chave selecionada. Use o copiar do seu aparelho.";
    }

    botao.addEventListener("click", function () {
      // Fora do HTTPS o navegador não oferece a área de transferência.
      if (!navigator.clipboard) return selecionar();
      navigator.clipboard.writeText(PIX.chave).then(copiou, selecionar);
    });
  });
})();
