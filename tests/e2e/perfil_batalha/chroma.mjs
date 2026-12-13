// Execução opcional com ffmpeg. Não grava nem substitui mídia.
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { recortarChroma } from '../../../confusion/web/teste-quarteirao/regiao1-vfx.js';

function referencia(p) {
  for (let i = 0; i < p.length; i += 4) {
    const m = Math.max(p[i], p[i + 2]), k = p[i + 1] - m;
    if (k <= 0) continue;
    p[i + 3] = Math.round(255 * Math.max(0, Math.min(1, 1 - (k - 28) / 60)));
    p[i + 1] = m + Math.min(k, 12);
  }
}

for (const tipo of ['aco', 'pedra']) {
  const arquivo = 'assets/confusion/interface/vfx/flow-lote-5/' + tipo + '-verde.mp4';
  const { status, stdout, stderr } = spawnSync('ffmpeg', [
    '-loglevel', 'error', '-threads', '1', '-i', arquivo, '-threads', '1',
    '-pix_fmt', 'rgba', '-f', 'rawvideo', '-',
  ], { maxBuffer: 120 * 1024 * 1024 });
  assert.equal(status, 0, stderr?.toString());
  const dados = new Uint8ClampedArray(stdout.buffer, stdout.byteOffset, stdout.byteLength);
  const n = dados.length / (640 * 360 * 4);
  assert.ok(n > 0 && Number.isInteger(n));
  const antes = dados.slice(), depois = dados.slice();
  referencia(antes);
  recortarChroma(depois);
  assert.ok(Buffer.from(antes.buffer).equals(Buffer.from(depois.buffer)), 'diferença nos pixels de ' + tipo);

  const ms = [[], []];
  for (let vez = 0; vez < 9; vez++) {
    for (const i of vez % 2 ? [1, 0] : [0, 1]) {
      const fn = [referencia, recortarChroma][i];
      antes.set(dados);
      const inicio = performance.now();
      fn(antes);
      ms[i].push((performance.now() - inicio) / n);
    }
  }
  const [original, atual] = ms.map(tempos => tempos.sort((a, b) => a - b)[4].toFixed(3));
  console.log(tipo, n, 'quadros RGBA idênticos. Mediana em ms por quadro', original, '→', atual);
}
