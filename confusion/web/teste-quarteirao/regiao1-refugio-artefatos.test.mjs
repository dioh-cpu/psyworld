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
