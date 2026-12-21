const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = process.cwd();
const maliciousId = 't1" onmouseover="window.__xss=99';
const attack = '<img src=x onerror="window.__xss=1"><svg onload="window.__xss=2"></svg>';
const archived = {
  times: [
    { id: maliciousId, nome: attack, pts: 3, j: 1, v: 1, e: 0, d: 0, gp: 2, gc: 0, sg: 2 },
    { id: "t2", nome: "Equipe visitante", pts: 0, j: 1, v: 0, e: 0, d: 1, gp: 0, gc: 2, sg: -2 },
  ],
  fases: [{
    nome: attack,
    tipo: "PONTOS_CORRIDOS",
    rodadas: [{ numero: 1, grupo: attack, jogos: [{ casa: maliciousId, fora: "t2", golsCasa: 2, golsFora: 0 }] }],
  }],
  jogadores: [{ id: 2, nome: attack, gols: 2, timeId: maliciousId }],
};
const dados = {
  temporadaAtual: attack,
  times: [
    { ...archived.times[0], cidade: attack },
    { ...archived.times[1], cidade: "" },
  ],
  jogadores: archived.jogadores,
  historico: [{
    temporada: attack,
    campeao: { nome: attack },
    vice: { nome: "Equipe visitante" },
    artilheiro: { nome: attack, gols: 2 },
    melhorAtaque: { nome: attack },
    melhorDefesa: { nome: "Equipe visitante" },
    dataFim: "2026-12-04",
    arquivo: archived,
  }],
  campeonato: {
    formato: "PONTOS_CORRIDOS",
    faseAtualIndex: 0,
    fases: [{
      nome: attack,
      tipo: "PONTOS_CORRIDOS",
      grupos: null,
      rodadas: [{ numero: 1, grupo: attack, jogos: [{ casa: maliciousId, fora: "t2", golsCasa: 2, golsFora: 0 }] }],
    }],
  },
};

const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".xml": "application/xml" };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const requested = pathname === "/" ? "index.html" : pathname.slice(1);
  const file = path.resolve(root, requested);
  if (!file.startsWith(root + path.sep) || !["index.html", "script.js", "style.css", "sitemap.xml"].includes(requested)) {
    res.writeHead(404).end("Not found");
    return;
  }
  try {
    const body = fs.readFileSync(file);
    res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
    if (requested === "index.html") {
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
      res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://yiprhfetaimulzqvoukq.supabase.co wss://yiprhfetaimulzqvoukq.supabase.co; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests");
    }
    res.writeHead(200).end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
});

(async () => {
  let browser;
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const mock = "window.__xss = 0; const dados = " + JSON.stringify(dados) + "; window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { dados, updated_at: '2026-12-04T00:00:00Z' }, error: null }) }) }) }) }) };";
    await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: mock }));
    await page.goto("http://127.0.0.1:" + server.address().port + "/", { waitUntil: "domcontentloaded" });

    const source = fs.readFileSync(path.join(root, "script.js"), "utf8");
    assert.match(source, /supabase-js@2\\.120\\.1\\/dist\\/umd\\/supabase\\.js/);
    assert.doesNotMatch(source, /console\\.error\\s*\\(/);
    assert.match(source, /function validarDadosImportados\\(/);

    const importValidation = await page.evaluate(() => {
      let rejectedMalformed = false;
      try {
        validarDadosImportados({ times: "não é uma lista" });
      } catch {
        rejectedMalformed = true;
      }

      const valid = validarDadosImportados({
        temporadaAtual: "2026",
        times: [],
        jogadores: [],
        historico: [],
        campeonato: { fases: [] },
      });

      return {
        rejectedMalformed,
        acceptedValid: Array.isArray(valid.times),
      };
    });
    assert.equal(importValidation.rejectedMalformed, true);
    assert.equal(importValidation.acceptedValid, true);

    const privacyNotice = await page.locator(".privacy-note").textContent();
    assert.match(privacyNotice, /armazenamento local/i);
    assert.match(privacyNotice, /publicamente/i);
    assert.match(privacyNotice, /Supabase/i);

    // Os cartões ficam em abas inicialmente ocultas. Abra cada aba antes
    // de aguardar seus elementos visíveis, como um usuário faria na interface.
    await page.locator('.tab-btn[data-tab-target="times"]').click();
    await page.locator("#timesGrid .time-card").first().waitFor({ state: "visible" });

    const initial = await page.evaluate(() => ({
      injected: document.querySelectorAll("#timesGrid img, #timesGrid svg, #rankingArtilheiros img, #listaHistorico img, #listaHistorico svg").length,
      inlineHandlers: document.querySelectorAll("[onclick]").length,
      renderedText: document.querySelector("#timesGrid .nome")?.textContent || "",
      action: document.querySelector("#timesGrid .time-card")?.dataset.dynamicAction || "",
    }));
    assert.equal(initial.injected, 0, "Dados não confiáveis não podem criar elementos HTML.");
    assert.equal(initial.inlineHandlers, 0, "A interface não pode gerar handlers inline.");
    assert.equal(initial.action, "open-team", "A ação do cartão deve usar delegação de eventos.");
    assert.ok(initial.renderedText.includes("<img"), "O conteúdo hostil deve aparecer como texto escapado.");

    await page.locator("#timesGrid .time-card").first().click();
    await page.waitForFunction(() => document.getElementById("perfilTime")?.classList.contains("active"));
    assert.equal(await page.locator("#conteudoPerfil img, #conteudoPerfil svg").count(), 0);

    await page.locator('.tab-btn[data-tab-target="temporadas"]').click();
    await page.locator("#listaHistorico [data-dynamic-action='view-season']").first().waitFor({ state: "visible" });
    await page.locator("#listaHistorico [data-dynamic-action='view-season']").first().click();
    await page.waitForSelector("#detalheTemporada");
    assert.equal(await page.locator("#detalheTemporada img, #detalheTemporada svg").count(), 0);
    await page.locator("#detalheTemporada [data-dynamic-action='close-season']").click();
    assert.equal(await page.locator("#detalheTemporada").textContent(), "");

    await page.evaluate(() => {
      window.__inline = 0;
      const button = document.createElement("button");
      button.setAttribute("onclick", "window.__inline = 1");
      document.body.appendChild(button);
      button.click();
    });
    assert.equal(await page.evaluate(() => window.__inline), 0, "A CSP deve bloquear handlers inline.");
    assert.equal(await page.evaluate(() => window.__xss), 0, "Nenhum payload de XSS pode executar.");

    console.log("Browser security tests: PASS");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})();
