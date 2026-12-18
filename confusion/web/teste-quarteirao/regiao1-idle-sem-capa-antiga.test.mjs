// O Onírico novo só aparece já com o idle novo dele. Enquanto o vídeo não
// tem o primeiro quadro, fica no máximo o fundo/sombra (placeholder neutro):
// a arte parada da roupa é outra pose e parecia uma "animação antiga" que
// trocava pela nova. A arte parada só volta se o vídeo falhar de vez.
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarLoopAnimacao, PRAZO_LOOP_ANIMACAO_MS } from './regiao1-poses.js';
import { criarIdleCap1R2 } from './regiao1-idles-cap1-r2.js';
import { CSS_EQUIPE_PREVIA_MINI, renderEquipePreviaMini } from './regiao1-campanha-mini-equipe.js';

const ler = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const OVERLAY = '../../../ops/pages-release/overlays/lab-routine/confusion/web/teste-quarteirao/regiao1-poses.js';

class El {
  constructor(tag = 'div') {
    this.tag = tag; this.dataset = {}; this.attrs = {}; this.listeners = {}; this.loads = 0; this.filhos = [];
    const props = {};
    this.style = { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } };
    this.classList = { add() {}, remove() {} };
  }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  emit(t) { (this.listeners[t] || []).forEach((f) => f()); }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  toggleAttribute() {}
  load() { this.loads++; }
  pause() {}
  play() { return Promise.resolve(); }
  append(c) { this.filhos.push(c); this.child = c; }
  querySelectorAll(sel) { return sel.includes('img') ? this.filhos.filter((f) => f.tag === 'img') : []; }
  remove() {}
  get ownerDocument() { return { createElement: (t) => new El(t) }; }
}

function comDocumento(fn) {
  const anterior = globalThis.document;
  globalThis.document = { createElement: (t) => new El(t) };
  try { return fn(); } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
}

test('batalha/Arena: inicial com visual novo não mostra a arte parada enquanto o idle carrega', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  comDocumento(() => {
    const fig = new El(), base = new El('img');
    base.style.visibility = 'visible';
    const anim = criarLoopAnimacao({ fig, base, especie: 'Brasinha', lado: 'a', forma: 1, ocultarBaseAteIdle: true });
    assert.equal(base.style.visibility, 'hidden', 'antes do clipe: só a sombra');
    assert.equal(anim.definirAcao('idle'), true);
    const vid = fig.child;
    assert.match(vid.getAttribute('src'), /brasinha-f1\/idle-normal-lateral/);
    assert.equal(base.style.visibility, 'hidden', 'trocar o src não descobre a arte parada');
    // Rede lenta: o prazo não troca para a arte parada nem desiste do idle.
    t.mock.timers.tick(PRAZO_LOOP_ANIMACAO_MS * 3);
    assert.equal(base.style.visibility, 'hidden');
    assert.match(vid.getAttribute('src') || '', /idle-normal-lateral/, 'segue carregando o idle novo');
    // Falha de vez: aí sim a arte parada da própria roupa aparece.
    vid.emit('error');
    assert.equal(base.style.visibility, 'visible');
  });
});

test('batalha: sem a opção (demais Oníricos) a arte parada continua como antes', () => {
  comDocumento(() => {
    const fig = new El(), base = new El('img');
    base.style.visibility = 'visible';
    const anim = criarLoopAnimacao({ fig, base, especie: 'Brasinha', lado: 'a', forma: 1 });
    assert.equal(base.style.visibility, 'visible');
    anim.definirAcao('idle');
    fig.child.emit('error');
    assert.equal(base.style.visibility, 'visible');
  });
});

test('batalha: destruir o loop (movimento reduzido/ação sem clipe) devolve a arte parada', () => {
  comDocumento(() => {
    const fig = new El(), base = new El('img');
    const anim = criarLoopAnimacao({ fig, base, especie: 'Brasinha', lado: 'a', forma: 1, ocultarBaseAteIdle: true });
    assert.equal(base.style.visibility, 'hidden');
    anim.destruir();
    assert.equal(base.style.visibility, 'visible');
  });
});

test('a tela de batalha (e a Arena de Teste) liga a espera para os iniciais com visual novo', () => {
  const fonte = ler('./regiao1-batalha-tela.js');
  assert.match(fonte, /criarLoopAnimacao\(\{[^\n]*ocultarBaseAteIdle: esperaIdleNovo \}\)/);
  assert.match(fonte, /const esperaIdleNovo = ehInicialComVisualNovo\(u\.especie\) && sprite\.forma === 1 && !semIdleBrasinha/);
});

test('cópia publicada da lab (overlay) tem a mesma espera do idle novo', () => {
  const fonte = ler(OVERLAY);
  assert.match(fonte, /ocultarBaseAteIdle = false/);
  assert.match(fonte, /let mostrarBase = !ocultarBaseAteIdle;/);
  assert.match(fonte, /if \(base && mostrarBase && fig\?\.dataset\?\.poseAtiva !== '1'\) base\.style\.visibility = 'visible';/);
});

test('idles novos da Mini C1/Arena (R2): sombra até tocar, arte parada só se falhar', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fig = new El(), base = new El('img');
  base.style.visibility = 'visible';
  fig.append(base);
  const idle = criarIdleCap1R2({ fig, base, clip: { url: 'https://x.test/a.webm', espelhar: false }, validarAlfa: () => true, prazoMs: 3500 });
  idle.definirAcao('idle');
  assert.equal(base.style.visibility, 'hidden', 'enquanto o clipe carrega, sem arte parada');
  t.mock.timers.tick(3500);
  assert.equal(base.style.visibility, 'visible', 'prazo esgotado: volta a arte parada');
});

test('escolha do inicial: vídeo sem capa (poster) da arte; aparece só com o primeiro quadro', () => {
  const fonte = ler('./regiao1-conta.js');
  const ini = fonte.indexOf('  function cartoes() {');
  const fim = fonte.indexOf('  function mostrarPreviaHabilidade', ini);
  const trecho = fonte.slice(ini, fim);
  assert.ok(ini > 0 && fim > ini);
  for (const m of trecho.match(/<video class="sp"[^`]*?<\/video>/g) || []) {
    assert.doesNotMatch(m, /poster=/, 'a capa era a arte parada (outra pose)');
    assert.match(m, /data-espera-idle/);
    assert.match(m, /data-quadro=/);
  }
  assert.equal((trecho.match(/<video class="sp"/g) || []).length, 2);
  assert.match(fonte, /#conta-gate \.ini-palco video\[data-espera-idle\] \{ opacity:0; \}/);
});

test('escolha do inicial: ligarVideosIniciais revela o vídeo no loadeddata e não troca pela arte no prazo', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fonte = ler('./regiao1-conta.js');
  const a = fonte.indexOf('  function ligarVideosIniciais() {');
  const b = fonte.indexOf('\n  document.addEventListener(\'visibilitychange\'', a);
  const trecho = fonte.slice(a, b);
  const quadro = { hidden: true, src: '' };
  const v = new El('video');
  Object.assign(v, { isConnected: true, readyState: 0, error: null, hidden: false, nextElementSibling: quadro, poster: '' });
  v.toggleAttribute = (k, on) => { if (on === false) delete v.attrs[k]; else v.attrs[k] = ''; };
  v.hasAttribute = (k) => k in v.attrs;
  v.attrs['data-espera-idle'] = '';
  v.attrs['data-quadro'] = 'arte.webp';
  const gate = { querySelectorAll: () => [v] };
  new Function('gate', 'document', `${trecho}\nligarVideosIniciais();`)(gate, { hidden: false });
  t.mock.timers.tick(10000);
  assert.equal(quadro.hidden, true, 'rede lenta não mostra a arte parada');
  assert.ok(v.hasAttribute('data-espera-idle'), 'segue esperando, só o fundo');
  v.readyState = 2;
  v.emit('loadeddata');
  assert.ok(!v.hasAttribute('data-espera-idle'), 'primeiro quadro pronto: aparece já animado');
});

test('escolha do inicial: arte parada só entra quando o vídeo dá erro', () => {
  const fonte = ler('./regiao1-conta.js');
  const a = fonte.indexOf("  gate.addEventListener('error', (e) => {");
  const trecho = fonte.slice(a, fonte.indexOf('}, true);', a));
  assert.match(trecho, /video\.dataset\.quadro/);
  assert.doesNotMatch(trecho, /video\.poster/);
});

test('Equipe da Mini: prévia em vídeo sem capa da arte, revelada só com o primeiro quadro', () => {
  const anterior = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({ matches: false });
    const html = renderEquipePreviaMini([{ uid: 'b', especie: 'Brasinha', nivel: 5, formaFase: 1, shiny: true }, null, null, null]);
    assert.match(html, /<video /);
    assert.doesNotMatch(html, /poster=/);
    assert.match(html, /<video [^>]*data-espera-idle[^>]*onloadeddata="this\.removeAttribute\('data-espera-idle'\)"/);
    assert.match(CSS_EQUIPE_PREVIA_MINI, /\.cm-eq-retrato video\[data-espera-idle\]\{opacity:0\}/);
  } finally { globalThis.matchMedia = anterior; }
});

test('o load da arte (recorte) não reexibe a capa antiga enquanto o idle novo carrega', () => {
  const fig = new El('span'), base = new El('img');
  comDocumento(() => criarLoopAnimacao({ fig, base, especie: 'Brasinha', forma: 1, ocultarBaseAteIdle: true }));
  assert.equal(fig.dataset.esperaIdle, '1');
  const tela = ler('./regiao1-batalha-tela.js');
  assert.match(tela, /function recortar\(img\)[\s\S]{0,260}fig\.dataset\.esperaIdle !== '1'/);
  for (const fonte of [ler('./regiao1-poses.js'), ler(OVERLAY)]) {
    assert.match(fonte, /if \(base && fig\?\.dataset\?\.esperaIdle !== '1'\) base\.style\.visibility = 'visible';/);
  }
});
