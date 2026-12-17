const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("script.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const match = source.match(/function escaparHTML\(valor\) \{[\s\S]*?\n\}/);
assert.ok(match, "A função escaparHTML deve existir no código principal.");

const contexto = vm.createContext({});
vm.runInContext(match[0], contexto);
const escaparHTML = vm.runInContext("escaparHTML", contexto);

test("escaparHTML neutraliza todos os caracteres especiais de HTML", () => {
  assert.equal(
    escaparHTML("<script>alert(\"x\")</script> & 'teste'"),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;teste&#39;",
  );
});

test("escaparHTML trata valores nulos e tipos não textuais", () => {
  assert.equal(escaparHTML(null), "");
  assert.equal(escaparHTML(undefined), "");
  assert.equal(escaparHTML(123), "123");
  assert.equal(escaparHTML(false), "false");
});

test("nenhum HTML do aplicativo usa handlers JavaScript inline", () => {
  assert.doesNotMatch(source, /onclick\s*=/i);
  assert.doesNotMatch(html, /onclick\s*=/i);
  assert.match(source, /data-dynamic-action=/);
});

test("a CSP não libera execução de handlers inline", () => {
  const headers = fs.readFileSync("_headers", "utf8");
  assert.ok(!headers.includes("script-src-attr 'unsafe-inline'"));
  assert.ok(headers.includes("script-src 'self' https://cdn.jsdelivr.net"));
});

test("somente a conta administradora recebe controles de edição", () => {
  const match = source.match(/function ehUsuarioAdministrador\(usuario\) \{[\s\S]*?\n\}/);
  assert.ok(match, "A verificação da conta administradora deve existir.");
  const contexto = vm.createContext({
    EMAIL_ADMINISTRADOR: "leandromassuquetto@gmail.com",
  });
  vm.runInContext(match[0], contexto);
  const verificar = vm.runInContext("ehUsuarioAdministrador", contexto);

  assert.equal(verificar({ email: "leandromassuquetto@gmail.com" }), true);
  assert.equal(verificar({ email: "LEANDROMASSUQUETTO@GMAIL.COM" }), true);
  assert.equal(verificar({ email: "outra-conta@example.com" }), false);
  assert.equal(verificar(null), false);
  assert.equal(verificar({}), false);
});

test("a sessão Supabase não é tratada como administradora sem validar a conta", () => {
  assert.match(source, /ehUsuarioAdministrador\(sessao\.data\?\.session\?\.user\)/);
  assert.match(source, /ehUsuarioAdministrador\(novaSessao\?\.user\)/);
  assert.match(source, /ehUsuarioAdministrador\(resp\.data\?\.user\)/);
});
