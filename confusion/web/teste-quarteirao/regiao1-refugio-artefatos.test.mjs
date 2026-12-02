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
  assert.ok(regras.length > 0);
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
  assert.match(expansao, /class="ficha-nivel"[^>]*>Nv\.\$\{f\.nivel\}/);
});

test('Códex: moldura do tier no contorno do card e número acima dela', () => {
  assert.match(codex, /\.cx-card > img\[data-moldura-tier\] \{[^}]*z-index:1/);
  assert.match(codex, /\.cx-id \{[^}]*z-index:3/);
  assert.doesNotMatch(codex, /\.cx-arte > img\[data-moldura-tier\]/);
});
