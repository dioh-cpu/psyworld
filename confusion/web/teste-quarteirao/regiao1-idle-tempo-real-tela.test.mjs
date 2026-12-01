import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZOOM_IDLE_MIN,
  ZOOM_IDLE_MAX,
  limitarZoomIdle,
  calcularQuadroIdle,
  projetarPosicaoIdle,
  percentualVidaIdle,
} from './regiao1-idle-tempo-real-tela.mjs';

test('zoom do campo respeita os limites e normaliza valores inválidos', () => {
  assert.equal(limitarZoomIdle(0.1), ZOOM_IDLE_MIN);
  assert.equal(limitarZoomIdle(8), ZOOM_IDLE_MAX);
  assert.equal(limitarZoomIdle(Number.NaN), 1);
});

test('campo mantém 16:9 e cabe nas telas landscape previstas', () => {
  for (const [largura, altura] of [[1280, 720], [844, 390], [740, 360], [1365, 945]]) {
    const quadro = calcularQuadroIdle(largura, altura);
    assert.ok(quadro.largura <= largura);
    assert.ok(quadro.altura <= altura);
    assert.ok(Math.abs(quadro.largura / quadro.altura - 16 / 9) < 1e-9);
    assert.ok(quadro.esquerda >= 0 && quadro.topo >= 0);
  }
});

test('posições do loop usam o centro e a unidade de escala como origem da câmera', () => {
  const centro = projetarPosicaoIdle({ x: 0, z: 0 }, { largura: 1280, altura: 720 });
  assert.deepEqual({ x: centro.x, y: centro.y }, { x: 640, y: 360 });
  const leste = projetarPosicaoIdle({ x: 1, z: -1 }, { largura: 1280, altura: 720 });
  assert.deepEqual({ x: leste.x, y: leste.y }, { x: 680, y: 320 });
  const zoom = projetarPosicaoIdle({ x: 1, z: 0 }, { largura: 1280, altura: 720, zoom: 1.5 });
  assert.equal(zoom.x, 700);
});

test('barras de vida são limitadas entre 0 e 100 sem alterar a unidade', () => {
  const unidade = { hp: 120, hpMax: 100 };
  assert.equal(percentualVidaIdle(unidade), 100);
  assert.equal(percentualVidaIdle({ hp: -2, hpMax: 100 }), 0);
  assert.equal(percentualVidaIdle({ hp: 25, hpMax: 100 }), 25);
  assert.deepEqual(unidade, { hp: 120, hpMax: 100 });
});
