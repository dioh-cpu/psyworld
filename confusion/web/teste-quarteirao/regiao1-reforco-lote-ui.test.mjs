import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIDEO_UPGRADE_FORJA, interpolarContagem } from './regiao1-reforco-lote-ui.js';

const aqui = dirname(fileURLToPath(import.meta.url));

test('contagem do popup da Forja interpola do valor antigo ao novo, com travas nos extremos', () => {
  assert.equal(interpolarContagem(100, 200, 0), 100);
  assert.equal(interpolarContagem(100, 200, 0.5), 150);
  assert.equal(interpolarContagem(100, 200, 1), 200);
  assert.equal(interpolarContagem(100, 200, 2), 200);
  assert.equal(interpolarContagem(100, 200, -1), 100);
  assert.equal(interpolarContagem(0.05, 0.075, 0.5), 0.0625);
});

test('popup da Forja: vídeo de upgrade referenciado no caminho do repo, com fallback sem o binário', () => {
  assert.match(VIDEO_UPGRADE_FORJA, /assets\/confusion\/interface\/forja\/upgrade-animacao\.mp4$/);
  const src = readFileSync(resolve(aqui, 'regiao1-reforco-lote-ui.js'), 'utf8');
  // Vídeo à esquerda (autoplay mudo em loop) + números à direita.
  assert.match(src, /class="rf-upgrade-video"/);
  assert.match(src, /<video src="\$\{VIDEO_UPGRADE_FORJA\}" autoplay muted loop playsinline/);
  assert.match(src, /rf-upgrade-numeros/);
  // Fallback: se o vídeo falhar (binário ainda por upload), some o vídeo e ficam só os números.
  assert.match(src, /video\.addEventListener\('error', \(\) => \{/);
  assert.match(src, /videoBox\.remove\(\)/);
  // A contagem usa interpolarContagem a cada frame, com reduzido respeitado.
  assert.match(src, /animarValor\(li, a\.attr, de, a\.valor\)/);
  assert.match(src, /prefers-reduced-motion/);
  // O binário final vem por upload via navegador, fora do git — o teste NÃO exige
  // o arquivo (e não deve falhar quando ele chegar): só o caminho e o fallback.
  assert.match(src, /o BINÁRIO entra por upload via navegador, fora do git/);
});
