#!/usr/bin/env node
// Abas "Torre de Estrelas" e "Fusão" do painel de Torres no Chromium real (desktop, celular paisagem e retrato).
// Monta o painel com regiao1-torres-ui.js e um save de teste, sobe uma estrela, vence o andar 1 e faz uma fusão.
// Uso: node tools/e2e_torre_estrelas_fusao.mjs [--prints=pasta]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const RAIZ = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const SHELL = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;padding:8px;background:#0b0917;color:#fff;font:14px system-ui}button{font:inherit}*{box-sizing:border-box}
.tag{display:inline-block;border:1px solid rgba(243,194,122,.45);border-radius:999px;padding:1px 7px;font-size:11px}
.btn-pri{background:#f59e0b;color:#1b1027;border:0;border-radius:8px;padding:6px 10px}.btn-sec{background:#2b1d3d;color:#fff3e7;border:1px solid #5b456f;border-radius:8px;padding:6px 10px}
button[disabled]{opacity:.55}</style>
<main id="tor"></main><script type="module">
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { renderizarPainelTorres, tratarCliqueTorres } from './regiao1-torres-ui.js';
const painel = document.getElementById('tor');
const save = criarEstadoInicial(); garantirEstadoIdle(save);
save.recompensas = { gold: 60000, diamantes: 0, xp: 0 };
save.idle.formacao = [save.idle.equipe[0].uid, null, null, null];
for (let i = 0; i < 5; i++) save.idle.equipe.push({ especie: 'Mentinho', nivel: 1 + i, xp: 0, tier: 1, raridade: 1, estrelas: 1, forma: 'natural', origem: 'banner', uid: 'm' + i });
save.idle.equipe.push({ especie: 'Manguito', nivel: 12, tier: 3, raridade: 3, estrelas: 1, origem: 'banner', uid: 'g1', mutacao: 'bencao', shiny: true });
save.idle.fragmentosMiticos = { 1: 0, 2: 0, 3: 2, 4: 0, 5: 0 };
const st = {}; let aba = 2;
const toasts = [];
const tela = { abrir(o) { o.onFim(true, null, null, { venceu: true }); } };
const render = () => { painel.innerHTML = renderizarPainelTorres(save, aba, st); };
painel.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  tratarCliqueTorres(b.dataset, { save, st, render, salvar() {}, mostrarToast: (t) => toasts.push(t), tela, batalhaBloqueando: () => false, aliadosDoSave: () => [] });
});
window.qa = { save, st, toasts, render, aba: (n) => { aba = n; render(); } };
render();
</script>`;

const srv = createServer(async (req, res) => {
  const rota = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rota.endsWith('/regiao1-torres-qa.html')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(SHELL); }
  try {
    const caminho = normalize(join(RAIZ, rota));
    if (!caminho.startsWith(RAIZ) || rota.includes('/assets/')) throw new Error('fora');
    res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] || 'application/octet-stream' });
    res.end(await readFile(caminho));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${srv.address().port}`;
const prints = args.prints ? normalize(args.prints) : null;
if (prints) await mkdir(prints, { recursive: true });

const browser = await chromium.launch();
try {
  for (const [w, h] of [[1280, 720], [844, 390], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 });
    const erros = [];
    page.on('pageerror', (e) => erros.push(String(e)));
    await page.goto(`${base}/confusion/web/teste-quarteirao/regiao1-torres-qa.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.tes-painel');
    assert.equal(await page.locator('[data-tes-tier]').count(), 5);
    assert.match(await page.locator('[data-tes-tier="5"]').innerText(), /Cap\. 8/);
    assert.equal(await page.locator('[data-tes-andar]').count(), 20);
    await page.click('[data-tes-tier="3"]');
    assert.match(await page.locator('[data-mutacao="bencao"]').innerText(), /Bênção ✦ Shiny/);
    if (prints) await page.screenshot({ path: join(prints, `torre-estrelas-${w}x${h}.png`), fullPage: true });
    await page.click('[data-tes-estrela="g1"]');
    assert.equal(await page.evaluate("window.qa.save.idle.equipe.find(m => m.uid === 'g1').estrelas"), 2);
    await page.click('[data-tes-tier="1"]');
    await page.click('[data-tes-lutar="1:1"]');
    assert.equal(await page.evaluate('window.qa.save.idle.torreEstrelas.maiorAndar[1]'), 1);
    await page.evaluate("document.querySelectorAll('body > :not(main):not(script)').forEach((n) => n.remove())");
    await page.evaluate('window.qa.aba(3)');
    const card = page.locator('[data-fus-grupo="Mentinho|1"]');
    assert.match(await card.innerText(), /5 cópias livres/);
    if (prints) await page.screenshot({ path: join(prints, `fusao-${w}x${h}.png`), fullPage: true });
    const ouroAntes = await page.evaluate('window.qa.save.recompensas.gold');
    await card.locator('[data-fus-fundir]').click();
    assert.match(await card.innerText(), /Consome: Mentinho Nv\.1, Mentinho Nv\.2, Mentinho Nv\.3, Mentinho Nv\.4/);
    await card.locator('[data-fus-confirmar]').click();
    assert.match(await page.locator('[data-fus-resultado]').innerText(), /T1/);
    assert.equal(await page.evaluate('window.qa.save.recompensas.gold'), ouroAntes - 5000);
    assert.equal(await page.evaluate("window.qa.save.idle.equipe.filter(m => m.origem === 'fusao').length"), 1);
    if (prints) await page.screenshot({ path: join(prints, `fusao-resultado-${w}x${h}.png`), fullPage: true });
    assert.ok(await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), `${w}x${h} sem rolagem lateral`);
    assert.deepEqual(erros, []);
    await page.close();
    console.log(`ok ${w}x${h}`);
  }
} finally {
  await browser.close();
  srv.close();
}
