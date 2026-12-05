// Servidor do painel de produção (Google Apps Script) - versão 4
// 1) Troque a senha abaixo pela sua (pode ser a mesma de antes).
var SENHA = "TROQUE-ESTA-SENHA";
var PARTES = ["cfg", "skus", "rep"];
var TAM = 4000;

function saida_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Os dados ficam nas propriedades do script, que leem sempre o valor mais novo.
function ler_(P, parte) {
  var n = +P["n_" + parte] || 0, t = "";
  for (var i = 0; i < n; i++) t += P[parte + "_" + i] || "";
  return t;
}

function gravar_(parte, texto) {
  var S = PropertiesService.getScriptProperties();
  var velho = +S.getProperty("n_" + parte) || 0;
  var n = Math.ceil(texto.length / TAM);
  var o = {};
  for (var i = 0; i < n; i++) o[parte + "_" + i] = texto.substr(i * TAM, TAM);
  o["n_" + parte] = String(n);
  S.setProperties(o, false);
  for (var j = n; j < velho; j++) S.deleteProperty(parte + "_" + j);
}

// Quem abre o painel lê os dados aqui (sem senha)
function doGet(e) {
  var trava = LockService.getScriptLock();
  try { trava.waitLock(5000); } catch (err) {}
  var o = {};
  try {
    var P = PropertiesService.getScriptProperties().getProperties();
    PARTES.forEach(function (p) {
      try { var t = ler_(P, p); if (t) o[p] = JSON.parse(t); } catch (err) {}
    });
  } finally {
    try { trava.releaseLock(); } catch (err) {}
  }
  return saida_(o);
}

// Só quem sabe a senha grava. A trava evita duas gravações ao mesmo tempo.
function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return saida_({ ok: false, err: "formato" }); }
  if (b.key !== SENHA) return saida_({ ok: false, err: "senha" });
  if (b.part === "ping") return saida_({ ok: true });
  if (PARTES.indexOf(b.part) < 0) return saida_({ ok: false, err: "parte" });
  var trava = LockService.getScriptLock();
  trava.waitLock(20000);
  var extra = {};
  try {
    if (b.part === "rep") {
      var S = PropertiesService.getScriptProperties();
      var n = (+S.getProperty("seq_rep") || 0) + 1;
      S.setProperty("seq_rep", String(n));
      b.data.seq = n;
      b.data.srv = new Date().toISOString();
      extra = { seq: n, srv: b.data.srv };
    }
    gravar_(b.part, JSON.stringify(b.data));
  } finally {
    trava.releaseLock();
  }
  return saida_({ ok: true, seq: extra.seq, srv: extra.srv });
}
