import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZOOM_IDLE_MIN,
  ZOOM_IDLE_MAX,
  limitarZoomIdle,
  calcularQuadroIdle,
  projetarPosicaoIdle,
  percentualVidaIdle,
  caminhoFundoAreaFarm,
  normalizarLiderParaTela,
  escalaCameraAreaFarm,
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

test('resolve fundos PNG apenas para as 12 áreas de farm', () => {
  assert.equal(caminhoFundoAreaFarm('farm-r1'), '../../../assets/confusion/interface/idle/farm/farm-r1.png');
  assert.equal(caminhoFundoAreaFarm('farm-r12'), '../../../assets/confusion/interface/idle/farm/farm-r12.png');
  assert.equal(caminhoFundoAreaFarm('farm-r13'), null);
  assert.equal(caminhoFundoAreaFarm('../farm-r1'), null);
});

test('normaliza posição recebida do líder para desenho sem modificar a entrada', () => {
  const origem = { uid: 'jogador', posicao: { x: 12, y: 7 }, hp: 80, hpMax: 100 };
  const lider = normalizarLiderParaTela(origem);
  assert.deepEqual({ uid: lider.uid, nome: lider.nome, x: lider.x, z: lider.z }, {
    uid: 'jogador', nome: 'Líder', x: 12, z: 7,
  });
  assert.deepEqual(origem, { uid: 'jogador', posicao: { x: 12, y: 7 }, hp: 80, hpMax: 100 });
  assert.equal(normalizarLiderParaTela({ x: 'inválido', z: 7 }), null);
});

test('enquadra as coordenadas 40×24 sqm da área no campo 16:9', () => {
  assert.deepEqual(escalaCameraAreaFarm({ larguraSqm: 40, alturaSqm: 24, pontoEntrada: { x: 20, y: 12 } }), {
    x: 20, z: 12, pixelsPorUnidade: 30, larguraSqm: 40, alturaSqm: 24,
  });
  assert.equal(escalaCameraAreaFarm({ larguraSqm: 0, alturaSqm: 24 }), null);
});
