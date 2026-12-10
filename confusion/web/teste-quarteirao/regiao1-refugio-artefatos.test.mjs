// Guardas estáticas contra regressões visuais do Refúgio, do card da Equipe e do Códex.
// A verificação no navegador, Onírico por Onírico, está em tools/e2e_refugio_oniricos.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const expansao = ler('./regiao1-expansao.js');
const codex = ler('./regiao1-codex-ui.js');
const enquadramento = ler('./regiao1-refugio-enquadramento.js');

test('Refúgio: mídias dos Oníricos sem drop-shadow (gera retângulo cinza em GPUs)', () => {
  const regras = expansao.split('\n').filter((l) => /\.ref-sprite|\.ref-anim/.test(l) && /filter\s*:/.test(l));
  assert.match(expansao, /\.ref-sprite-wrap img\.ref-sprite/, 'regra do frame estático');
  assert.doesNotMatch(expansao, /class="ref-anim"|refugio-respirar/);
  for (const r of regras) assert.doesNotMatch(r, /drop-shadow/, r.trim());
  assert.match(expansao, /\.ref-sprite-wrap::before \{[^}]*radial-gradient/, 'sombra de chão própria');
});

test('Refúgio: enquadramento deixa folga para respiração e pontas', () => {
  const m = /const margem = centrar \? [\d.]+ : ([\d.]+);/.exec(enquadramento);
  assert.ok(m && Number(m[1]) <= 0.96, 'margem de topo/laterais');
});

test('Card da Equipe: frame parado de lado, sem vídeo nem drop-shadow', () => {
  const card = expansao.split('\n').find((l) => l.includes('data-eq-enquadrar="1"'));
  assert.ok(card);
  assert.doesNotMatch(card, /<video/);
  assert.match(card, /data-eq-lado/);
  assert.match(expansao, /function arteLadoEquipe\(m\b/);
  const regra = expansao.split('\n').find((l) => l.includes('.eq-sheet-art img, #modal-exp .eq-sheet-art video'));
  assert.doesNotMatch(regra, /drop-shadow/);
});

test('Ficha & Evolução mostra o nível atual', () => {
  assert.match(expansao, /class="ficha-nivel"[^>]*><span data-cw-nivel-uid="[^"]+">Nv\.\$\{f\.nivel\}/);
});

test('Equipe: o tier contorna o card da lista, sem moldura sobre a arte', () => {
  assert.match(expansao, /class="mini eq-col[^>]+--eq-card-tier:/);
  assert.match(expansao, /\.eq-col \{[^}]*border-color:var\(--eq-card-tier\)/);
  assert.doesNotMatch(expansao, /eq-moldura-palco|<img data-moldura-tier/);
});

test('Códex: o contorno é parte do card e não sobrepõe arte, número ou a ficha', () => {
  assert.match(codex, /\.cx-card \{[^}]*border:1px solid var\(--cx-card-tier,#959fb580\)/);
  assert.match(codex, /\.cx-id \{[^}]*z-index:3/);
  assert.match(codex, /--cx-card-tier:\$\{corBorda\}/);
  assert.doesNotMatch(codex, /data-moldura-tier/);
});

test('Refúgio: só o popover Idle desce no modo paisagem estreito para não cobrir Atalhos', () => {
  assert.match(expansao, /\.ref-pop\.topo \{ bottom: auto; top: 54px; \}/);
  assert.match(expansao, /@media \(orientation: landscape\) and \(max-width: 576px\) \{\s*\/\*[^*]*\*\/\s*#modal-exp \.ref-pop\.topo:has\(\[data-desc-ir="idle"\]\) \{ top: 76px; \}\s*\}/);
});

test('Refúgio: modal de atalho foca o destino, navega apenas enquanto está no topo e restaura o atalho ao sair', () => {
  const inicio = expansao.indexOf('  function abrirModalPeloRefugio(');
  const fim = expansao.indexOf('  function sincronizarVideoRefugio()', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const helper = new Function('document', 'getComputedStyle', 'MutationObserver', 'modal', 'painel', 'refugioEmPrimeiroPlano',
    `${expansao.slice(inicio, fim)} return abrirModalPeloRefugio;`);
  const focos = [];
  let aberto = false, sobreposto = false, topoRefugio = true, dialogo = false, teclas, observarFechamento;
  const doc = {
    activeElement: null,
    querySelector: (sel) => sel === '#modal-campanha-mini' ? destino : dialogo,
    querySelectorAll: () => sobreposto ? [destino, { style: { zIndex: '48' } }] : [destino],
  };
  const botao = (nome) => ({
    tabIndex: 0, getClientRects: () => [{}], matches: () => false, closest: () => null,
    focus: () => { focos.push(nome); doc.activeElement = nome === 'voltar' ? voltar : outro; },
  });
  const voltar = botao('voltar'), outro = botao('outro'), atalho = botao('atalho');
  const destino = {
    style: { zIndex: '46' }, classList: { contains: () => aberto }, getClientRects: () => [{}],
    addEventListener: (_nome, cb) => { teclas = cb; },
    removeEventListener: () => { teclas = null; },
    querySelector: () => voltar, querySelectorAll: () => [voltar, outro],
  };
  const mockObserver = class {
    constructor(cb) { observarFechamento = cb; }
    observe() {}
    disconnect() {}
  };
  const ref = { classList: { contains: () => true }, querySelector: () => atalho };
  const abrir = helper(doc, () => ({ visibility: 'visible' }), mockObserver, ref, 'descanso', () => topoRefugio);
  const options = { seletor: '#modal-campanha-mini', abrirDestino: () => { aberto = true; } };
  abrir(options);
  assert.deepEqual(focos, ['voltar']);
  const tab = (shiftKey = false) => teclas({ key: 'Tab', shiftKey, preventDefault: () => focos.push('tab') });
  tab();
  assert.deepEqual(focos, ['voltar']);
  tab(true);
  assert.deepEqual(focos.slice(-2), ['tab', 'outro']);
  sobreposto = true; tab();
  assert.equal(focos.at(-1), 'outro');
  sobreposto = false; dialogo = true; tab();
  assert.equal(focos.at(-1), 'outro');
  dialogo = false; tab();
  assert.deepEqual(focos.slice(-2), ['tab', 'voltar']);
  observarFechamento();
  assert.equal(focos.at(-1), 'voltar');
  aberto = false; observarFechamento();
  assert.equal(focos.at(-1), 'atalho');
  assert.equal(teclas, null);
  abrir(options);
  topoRefugio = false; aberto = false; observarFechamento();
  assert.equal(focos.at(-1), 'voltar');
});

test('atalho de Loja só passa o foco especial para a Loja sazonal ou Vote & Ganhe abertos no Refúgio', () => {
  const inicio = expansao.indexOf("      if (dest === 'loja') {");
  const fim = expansao.indexOf("      if (dest === 'halloween')", inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const abrir = new Function('dest', 'painel', 't', 'window', 'document', 'abrirModalPeloRefugio', expansao.slice(inicio, fim));
  for (const sazonal of [true, false]) {
    for (const painel of ['descanso', 'equipe']) {
      const eventos = [];
      const hw = { liberado: () => sazonal, abrir: aba => eventos.push(['halloween', aba]) };
      const doc = { getElementById: id => ({ click: () => eventos.push(['voto', id]) }) };
      abrir('loja', painel, { closest: () => true }, { regiaoHW: hw }, doc, (op) => {
        eventos.push([op.seletor, op.focoInicial, op.retorno]);
        op.abrirDestino();
      });
      const destino = sazonal ? ['halloween', 3] : ['voto', 'm-voto'];
      const foco = sazonal ? ['#modal-hw', '#hw-fechar'] : ['#modal-voto', '[data-fechar="modal-voto"]'];
      assert.deepEqual(eventos, painel === 'descanso'
        ? [[...foco, '.ref-topo button[aria-label="Atalhos"]'], destino] : [destino]);
    }
  }
});
