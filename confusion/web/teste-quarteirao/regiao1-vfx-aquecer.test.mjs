// Vídeos das habilidades do meio (H2/H3) não tocavam: a IA usa essas
// habilidades nos primeiros turnos, antes de a pré-carga chegar nelas; o clipe
// estourava o prazo de 2,5 s, caía no efeito de reserva e ficava bloqueado por
// 60 s. Agora o vídeo continua baixando e o próximo uso toca o clipe.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarAquecedorClipes } from './regiao1-vfx-aquecer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ler = (rel) => fs.readFileSync(path.join(__dirname, rel), 'utf8');

function videoFalso() {
  const ouvintes = {};
  return {
    soltou: false, currentTime: 3,
    addEventListener(tipo, fn) { (ouvintes[tipo] ||= []).push(fn); },
    disparar(tipo) { for (const fn of ouvintes[tipo] || []) fn(); ouvintes[tipo] = []; },
    removeAttribute() { this.soltou = true; }, load() {},
  };
}
function bloqueioFalso() { const s = new Set(); return { has: (x) => s.has(x), add: (x) => s.add(x), delete: (x) => s.delete(x) }; }

test('clipe que estourou o prazo termina de carregar, sai do bloqueio e é entregue no próximo uso', () => {
  const bloqueio = bloqueioFalso(), timers = [];
  const aq = criarAquecedorClipes({ bloqueio, agendar: (fn) => timers.push(fn) });
  const v = videoFalso();
  bloqueio.add('fenda.mp4');
  assert.equal(aq.aquecer(v, 'fenda.mp4'), true);
  assert.equal(aq.tomar('fenda.mp4'), null, 'ainda baixando');
  v.disparar('canplay');
  assert.equal(bloqueio.has('fenda.mp4'), false, 'pronto: sai do bloqueio');
  const pronto = aq.tomar('fenda.mp4');
  assert.equal(pronto, v);
  assert.equal(pronto.currentTime, 0);
  assert.equal(pronto.soltou, false);
  assert.equal(aq.tomar('fenda.mp4'), null, 'entregue uma vez só');
});

test('erro ou prazo longo mantém o bloqueio e solta o vídeo', () => {
  const bloqueio = bloqueioFalso(), timers = [];
  const aq = criarAquecedorClipes({ bloqueio, agendar: (fn) => timers.push(fn) });
  const a = videoFalso(), b = videoFalso();
  bloqueio.add('a.mp4'); bloqueio.add('b.mp4');
  aq.aquecer(a, 'a.mp4'); aq.aquecer(b, 'b.mp4');
  a.disparar('error'); timers[1]();
  assert.ok(bloqueio.has('a.mp4') && bloqueio.has('b.mp4'));
  assert.ok(a.soltou && b.soltou);
  b.disparar('canplay');
  assert.equal(aq.tomar('b.mp4'), null, 'depois do prazo não entrega');
});

test('não aquece o mesmo clipe duas vezes e respeita o máximo', () => {
  const aq = criarAquecedorClipes({ bloqueio: bloqueioFalso(), maximo: 1, agendar: () => {} });
  const a = videoFalso(), a2 = videoFalso(), c = videoFalso();
  assert.equal(aq.aquecer(a, 'a.mp4'), true);
  assert.equal(aq.aquecer(a2, 'a.mp4'), false);
  assert.equal(aq.aquecer(c, 'c.mp4'), false);
  assert.ok(a2.soltou && c.soltou);
});

for (const rel of ['regiao1-vfx.js', '../../../ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js']) {
  test(`o carregador de vídeo do VFX (${rel.includes('overlays') ? 'cópia publicada na lab' : 'fonte'}) aquece no estouro do prazo e usa o vídeo pronto`, () => {
    const f = ler(rel);
    assert.match(f, /import \{ criarAquecedorClipes \} from '\.\/regiao1-vfx-aquecer\.js';/);
    assert.match(f, /const aquecedorClipes = criarAquecedorClipes\(\{ bloqueio: clipesFalhos \}\);/);
    const a = f.indexOf('async function carregarVideo(');
    const trecho = f.slice(a, a + 900);
    assert.match(trecho, /if \(!inicio\) \{ const pronto = await aquecedorClipes\.esperar\(src, 2500\); if \(pronto\) return pronto; if \(pronto === null\) return null; \}/);
    assert.match(f, /setTimeout\(\(\) => fim\('tempo'\), 2500\)/);
    assert.match(f, /if \(ok === 'tempo' && !inicio\) aquecedorClipes\.aquecer\(v, src\)/);
  });
}

test('guardar põe o vídeo já baixado na fila de prontos e tira o bloqueio', () => {
  const bloqueio = bloqueioFalso(); bloqueio.add('d.mp4');
  const aq = criarAquecedorClipes({ bloqueio, maximo: 1, agendar: () => {} });
  const d = videoFalso(), e = videoFalso();
  aq.guardar('d.mp4', d);
  assert.equal(bloqueio.has('d.mp4'), false);
  aq.guardar('e.mp4', e);
  assert.ok(d.soltou, 'passa do máximo e solta o mais antigo');
  assert.equal(aq.tomar('e.mp4'), e);
});

for (const rel of ['regiao1-vfx.js', '../../../ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-vfx.js']) {
  test(`o VFX (${rel.includes('overlays') ? 'cópia publicada na lab' : 'fonte'}) baixa os clipes da luta antes de a habilidade rodar`, () => {
    const f = ler(rel);
    const a = f.indexOf('export function aquecerClipesVfx(');
    assert.ok(a > 0);
    const trecho = f.slice(a, a + 700);
    assert.match(trecho, /clipesFalhos\.has\(src\) \|\| !lancarAquecimento\(src\) \? null : aquecedorClipes\.aguardar\(src, 30000\)/);
    const l = f.indexOf('function lancarAquecimento(src)');
    assert.match(f.slice(l, l + 600), /aquecedorClipes\.aquecer\(v, src\); if \(ok\) v\.load\(\);/);
  });
}

test('a pré-carga publicada na lab entrega os clipes deslocados ao VFX no início da luta', () => {
  const f = ler('../../../ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-perf-mobile.js');
  assert.match(f, /clipeElemental, aquecerClipesVfx \} from '\.\/regiao1-vfx\.js';/);
  assert.match(f, /aquecerClipesVfx\(\[\.\.\.doMeio, \.\.\.todas\]\.filter\(url => midiaR2DeslocadaPreview\(url\)\), mobile \? 5 : 6\);/);
  assert.match(f, /kit: \[\.\.\.u\.kit\.slice\(1\), u\.kit\[0\]\]/);
  assert.match(f, /urls = todas\.filter\(url => !midiaR2DeslocadaPreview\(url\)\)/);
});

test('quem vai tocar espera o download que já está em andamento, sem baixar de novo', async () => {
  const timers = [];
  const aq = criarAquecedorClipes({ bloqueio: bloqueioFalso(), agendar: (fn) => timers.push(fn) });
  assert.equal(await aq.esperar('x.mp4', 2500), undefined, 'clipe que não está aqui');
  const v = videoFalso(); aq.aquecer(v, 'x.mp4');
  const quemAquece = aq.aguardar('x.mp4', 30000);
  const quemToca = aq.esperar('x.mp4', 2500);
  v.disparar('canplay');
  assert.equal(await quemAquece, true);
  assert.equal(await quemToca, v, 'o aquecimento não toma o vídeo de quem vai tocar');
  const w = videoFalso(); aq.aquecer(w, 'y.mp4');
  const atrasado = aq.esperar('y.mp4', 2500);
  timers[timers.length - 1]();
  assert.equal(await atrasado, null, 'prazo de quem toca acabou: efeito de reserva, download segue');
  w.disparar('canplay');
  assert.equal(aq.tomar('y.mp4'), w);
});

test('a pré-carga da fonte entrega ao VFX as habilidades do meio que ficaram fora do limite', () => {
  const f = ler('regiao1-perf-mobile.js');
  assert.match(f, /clipeElemental, aquecerClipesVfx \} from '\.\/regiao1-vfx\.js';/);
  assert.match(f, /aquecerClipesVfx\(doMeio\.filter\(url => !naFila\.has\(url\)\), mobile \? 3 : 4\);/);
});
