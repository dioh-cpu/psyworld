#!/usr/bin/env node
// Compatibilidade de todos os Oníricos no Refúgio do Farol (Chromium real via Playwright).
//
// Para cada espécie do catálogo (e cada forma das linhagens com arte por forma), monta
// equipes de 4 no Refúgio, em desktop e celular paisagem, e verifica em 5 instantes
// do loop de animação:
//   - pés no chão: a silhueta (alfa >= 96) termina perto da base da vaga, sem flutuar;
//   - tamanho legível e sem corte no topo/laterais da vaga;
//   - sem véu/retângulo cinza: pouca área semitransparente (alfa 12..95) em volta;
//   - sem drop-shadow CSS na mídia (gera retângulo cinza em GPUs);
//   - vagas, etiquetas e controles sem sobreposição.
// Também confere o card da Equipe (frame parado, sem vídeo) e o número do Códex visível.
//
// Uso: node tools/e2e_refugio_oniricos.mjs [--so=Ignaraz,Latonhorn] [--prints=pasta]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const RAIZ = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const VIEWPORTS = [[1280, 720], [844, 390]];
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

function servidor() {
  const srv = createServer(async (req, res) => {
    try {
      const caminho = normalize(join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (!caminho.startsWith(RAIZ)) throw new Error('fora');
      const dados = await readFile(caminho);
      res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] || 'application/octet-stream' });
      res.end(dados);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

const MEDIR = `(() => {
  const rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const membros = [...document.querySelectorAll('.ref-onirico')].map((el) => {
    const ativo = el.dataset.animAtivo === '1';
    const media = el.querySelector(ativo ? 'video.ref-anim' : 'img.ref-sprite');
    const vaga = el.querySelector('.ref-sprite-wrap');
    const [vx, vy, vx1, vy1] = rect(vaga), [mx, my, mx1, my1] = rect(media);
    const L = Math.max(1, Math.round(vx1 - vx)), A = Math.max(1, Math.round(vy1 - vy));
    const c = document.createElement('canvas'); c.width = L; c.height = A;
    const g = c.getContext('2d', { willReadFrequently: true });
    const esp = media.dataset.refEspelhar === '1';
    g.save();
    if (esp) { g.translate(L, 0); g.scale(-1, 1); }
    const x = esp ? (vx1 - mx1) : (mx - vx);
    try { g.drawImage(media, x, my - vy, mx1 - mx, my1 - my); } catch (e) { return { nome: el.querySelector('b').textContent, erro: String(e) }; }
    g.restore();
    const px = g.getImageData(0, 0, L, A).data;
    let opaco = 0, veu = 0, x0 = L, x1 = -1, y0 = A, y1 = -1;
    const linhas = new Array(A).fill(0);
    for (let yy = 0; yy < A; yy++) for (let xx = 0; xx < L; xx++) {
      const a = px[(yy * L + xx) * 4 + 3];
      if (a >= 96) { opaco++; linhas[yy]++; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; }
      else if (a >= 12) veu++;
    }
    const maxL = Math.max(...linhas);
    for (let yy = A - 1; yy >= 0; yy--) if (linhas[yy] >= Math.max(2, maxL * 0.02)) { y1 = yy; break; }
    // Véu = alfa 12..95 fora da caixa opaca (asas translúcidas ficam dentro dela e não contam).
    let veuFora = 0;
    for (let yy = 0; yy < A; yy++) for (let xx = 0; xx < L; xx++) {
      if (xx >= x0 - 4 && xx <= x1 + 4 && yy >= y0 - 4 && yy <= y1 + 4) continue;
      const a = px[(yy * L + xx) * 4 + 3];
      if (a >= 12 && a < 96) veuFora++;
    }
    let colEsq = 0, colDir = 0;
    for (let yy = 0; yy < A; yy++) { if (px[(yy * L) * 4 + 3] >= 96) colEsq++; if (px[(yy * L + L - 1) * 4 + 3] >= 96) colDir++; }
    return {
      nome: el.querySelector('b').textContent, ativo, src: (media.currentSrc || media.src).split('/assets/')[1],
      filtro: getComputedStyle(media).filter, vaga: rect(vaga), tag: rect(el.querySelector('.ref-tag')),
      L, A, opaco, veu, veuFora, x0, x1, y0, y1, topo: linhas[0], colEsq, colDir,
    };
  });
  return { membros, controles: [...document.querySelectorAll('.ref-lado,.ref-passe,.ref-rodape,.ref-topo')].map(rect) };
})()`;

const colidem = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;

function avaliar(m, falhas, ctx) {
  const f = (msg) => falhas.push(`${ctx} ${m.nome} [${m.src}] ${msg}`);
  if (m.erro) return f(`não desenhou: ${m.erro}`);
  if (/drop-shadow/.test(m.filtro)) f(`mídia com drop-shadow CSS (${m.filtro})`);
  if (m.opaco < 30) return f('silhueta vazia/invisível');
  const altura = m.y1 - m.y0 + 1;
  if (m.A - 1 - m.y1 > m.A * 0.1) f(`flutuando: pés ${m.A - 1 - m.y1}px acima da base (vaga ${m.A}px)`);
  if (altura < m.A * 0.3 && (m.x1 - m.x0 + 1) < m.L * 0.6) f(`pequeno demais: ${altura}px de ${m.A}px`);
  if (m.topo > 2 || m.colEsq > 2 || m.colDir > 2) f(`cortado pela vaga (topo ${m.topo}, esq ${m.colEsq}, dir ${m.colDir})`);
  const area = Math.max(1, (m.x1 - m.x0 + 1) * altura);
  if (m.veuFora > Math.max(area * 0.03, m.opaco * 0.5)) f(`véu semitransparente ao redor (${m.veuFora}px de alfa 12..95 fora da silhueta; caixa ${area}px)`);
}

function catalogo(species, reinos) {
  const lista = new Map();
  // Tier pela fase da linha: a forma evolução (T5) é a que usa os loops f3 no Refúgio.
  const TIER_FASE = { inicial: 3, atual: 4, evolucao: 5 };
  for (const nome of Object.keys(species.ARTE_DA_ESPECIE)) lista.set(nome, { especie: nome, tier: TIER_FASE[species.faseDaEspecie(nome)] ?? 4 });
  for (const lin of Object.values(reinos.REINOS).flatMap((r) => r.linhagens || [])) {
    (lin.formas || []).forEach((_, i) => lista.set(`${lin.nome}#${i + 1}`, { especie: lin.nome, formaFase: i + 1, tier: [3, 4, 5][i] }));
  }
  let itens = [...lista.values()];
  if (args.so) { const so = new Set(args.so.split(',')); itens = itens.filter((x) => so.has(x.especie)); }
  return itens;
}

async function prepararConta(page, base) {
  await page.goto(`${base}/confusion/web/teste-quarteirao/regiao1.html`, { waitUntil: 'domcontentloaded' });
  await page.locator('#conta-gate.vis [data-acao="local"]').first().click();
  await page.locator('#conta-gate [data-ini="Brasinha"]').click();
  await page.locator('#conta-gate [data-acao="comecar-local"]').click();
  await page.locator('#modal-exp.aberto [data-refugio="1"]').waitFor();
}

async function abrirEquipe(page, grupo) {
  await page.evaluate((g) => {
    const s = window.regiao1.save(), base = s.idle.equipe[0];
    s.idle.exp.tut.trilha_interativa = 'concluido';
    s.idle.equipe = g.map((x, i) => ({ ...base, ...x, formaFase: x.formaFase, uid: `qa-${i}`, raridade: x.tier, nivel: 10, inicial: false, arte: undefined, arteForma: undefined }));
    s.conta.inicial = '';
    s.idle.formacao = s.idle.equipe.map((x) => x.uid);
    window.regiao1.salvar();
    window.regiaoExp.abrir('descanso');
  }, grupo);
  await page.waitForFunction(() => {
    const els = [...document.querySelectorAll('.ref-onirico')];
    return els.length && els.every((el) => {
      const img = el.querySelector('img.ref-sprite'), v = el.querySelector('video.ref-anim');
      const imgOk = img.complete && img.naturalWidth > 0;
      return imgOk && (!v || el.dataset.animAtivo === '1' || v.error || v.readyState >= 2 || !v.isConnected);
    });
  }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(700);
}

async function main() {
  const srv = await servidor();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const species = await import(join(RAIZ, 'confusion/web/species.js'));
  const reinos = await import(join(RAIZ, 'confusion/web/reinos.js'));
  const itens = catalogo(species, reinos);
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {});
  const falhas = [], erros = [];
  let verificados = 0, animados = 0;
  try {
    for (const [w, h] of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: w < 1000, hasTouch: w < 1000 });
      page.on('pageerror', (e) => erros.push(`${w}x${h} ${e.message}`));
      page.on('response', (r) => { if (r.status() >= 400 && /\/assets\//.test(r.url())) erros.push(`${w}x${h} HTTP ${r.status()} ${r.url().split('/assets/')[1]}`); });
      await prepararConta(page, base);
      for (let i = 0; i < itens.length; i += 4) {
        const grupo = itens.slice(i, i + 4);
        await abrirEquipe(page, grupo);
        for (const instante of [0, 1, 2, 3, 4]) {
          if (instante) await page.waitForTimeout(800);
          const { membros, controles } = await page.evaluate(MEDIR);
          const ctx = `${w}x${h} t${instante}`;
          membros.forEach((m, k) => {
            avaliar(m, falhas, ctx);
            if (instante) return;
            for (const box of controles) if (colidem(m.vaga, box) || colidem(m.tag, box)) falhas.push(`${ctx} ${m.nome} sobrepõe controle do Refúgio`);
            for (const outro of membros.slice(0, k)) if (colidem(m.vaga, outro.vaga) || colidem(m.tag, outro.tag)) falhas.push(`${ctx} ${m.nome} sobrepõe ${outro.nome}`);
          });
          if (!instante) { verificados += membros.length; animados += membros.filter((m) => m.ativo).length; }
        }
        if (args.prints) {
          await mkdir(args.prints, { recursive: true });
          await page.screenshot({ path: join(args.prints, `refugio-${w}x${h}-${String(i / 4).padStart(2, '0')}.png`) });
        }
      }
      // Card da Equipe: frame parado de lado, sem vídeo.
      await page.locator('[data-desc-ir="equipe"]').first().click();
      await page.locator('[data-eq-enquadrar]').waitFor();
      const eq = await page.evaluate(() => ({ video: !!document.querySelector('[data-eq-enquadrar] video'), filtro: getComputedStyle(document.querySelector('[data-eq-lado]')).filter }));
      if (eq.video) falhas.push(`${w}x${h} card da Equipe ainda tem vídeo`);
      if (/drop-shadow/.test(eq.filtro)) falhas.push(`${w}x${h} card da Equipe com drop-shadow`);
      // Códex: o número de cada card fica acima da moldura do tier.
      await page.evaluate(() => { window.regiaoExp.fechar?.(); window.regiao1?.idleUI?.abrirCodex?.(); });
      await page.locator('#modal-codex .cx-card').first().waitFor();
      const cobertos = await page.evaluate(() => [...document.querySelectorAll('#modal-codex .cx-card')].filter((c) => {
        const id = c.querySelector('.cx-id'); id.scrollIntoView({ block: 'center' });
        const r = id.getBoundingClientRect(); const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !(topo === id || id.contains(topo));
      }).map((c) => c.dataset.cxNome));
      if (cobertos.length) falhas.push(`${w}x${h} Códex: número coberto em ${cobertos.join(', ')}`);
      await page.close();
    }
  } finally {
    await browser.close();
    srv.close();
  }
  const unicas = [...new Set(falhas)];
  console.log(`${verificados} Oníricos verificados no Refúgio, ${animados} com vídeo de repouso (${itens.length} por tela, ${VIEWPORTS.map((v) => v.join('x')).join(' e ')}).`);
  if (erros.length) console.log(`Erros de página:\n  ${[...new Set(erros)].join('\n  ')}`);
  if (unicas.length) { console.log(`${unicas.length} falha(s):\n  ${unicas.join('\n  ')}`); process.exit(1); }
  if (erros.length) process.exit(1);
  console.log('OK: sem flutuar, sem corte, sem véu, sem sobreposição; Equipe parada e números do Códex visíveis.');
}

main().catch((e) => { console.error(e); process.exit(1); });
