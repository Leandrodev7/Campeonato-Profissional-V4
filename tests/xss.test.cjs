const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("script.js", "utf8");
const match = source.match(/function escaparHTML\(valor\) \{[\s\S]*?\n\}/);
assert.ok(match, "A função escaparHTML deve existir no código principal.");

const contexto = vm.createContext({});
vm.runInContext(match[0], contexto);
const escaparHTML = vm.runInContext("escaparHTML", contexto);

test("escaparHTML neutraliza todos os caracteres especiais de HTML", () => {
  assert.equal(
    escaparHTML(`<script>alert("x")</script> & 'teste'`),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;teste&#39;",
  );
});

test("escaparHTML trata valores nulos e tipos não textuais", () => {
  assert.equal(escaparHTML(null), "");
  assert.equal(escaparHTML(undefined), "");
  assert.equal(escaparHTML(123), "123");
  assert.equal(escaparHTML(false), "false");
});
