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
