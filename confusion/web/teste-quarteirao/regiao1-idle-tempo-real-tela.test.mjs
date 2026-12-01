import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZOOM_IDLE_MIN,
  ZOOM_IDLE_MAX,
  limitarZoomIdle,
  calcularQuadroIdle,
  projetarPosicaoIdle,
  percentualVidaIdle,
  normalizarLiderParaTela,
  escalaCameraAreaFarm,
  caminhoFragmentoIdle,
  slugElementoIdle,
  calcularFragmentosVisiveisIdle,
  FRAGMENTO_IDLE_LARGURA,
  FRAGMENTO_IDLE_ALTURA,
} from './regiao1-idle-tempo-real-tela.mjs';

test('zoom do campo respeita os limites e normaliza valores inválidos', () => {
  assert.equal(limitarZoomIdle(0.1), ZOOM_IDLE_MIN);
  assert.equal(ZOOM_IDLE_MAX, 2);
  assert.equal(limitarZoomIdle(8), 2);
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
    x: 20, z: 12, larguraSqm: 40, alturaSqm: 24, pixelsPorUnidade: 30,
  });
  assert.equal(escalaCameraAreaFarm({ larguraSqm: 0, alturaSqm: 24 }), null);
});

test('nomes dos fragmentos são seguros e seguem elemento-linha-coluna.webp', () => {
  assert.equal(slugElementoIdle('Água'), 'agua');
  assert.equal(caminhoFragmentoIdle('Fogo', 1, 2), '../../../assets/confusion/interface/idle-areas/fogo-12.webp');
  assert.equal(caminhoFragmentoIdle('fogo', 4, 1), null);
  assert.equal(caminhoFragmentoIdle('../fogo', 1, 1), '../../../assets/confusion/interface/idle-areas/fogo-11.webp');
});

test('o padrão de caminho cobre 19 elementos × 9 fragmentos com nomes únicos', () => {
  const elementos = ['fogo', 'agua', 'planta', 'terra', 'luz', 'trevas', 'neutro', 'lutador', 'voador', 'veneno', 'psiquico', 'inseto', 'pedra', 'fantasma', 'eletrico', 'gelo', 'dragao', 'aco', 'fada'];
  const arquivos = elementos.flatMap((elemento) => [1, 2, 3].flatMap((linha) => [1, 2, 3].map((coluna) => caminhoFragmentoIdle(elemento, linha, coluna))));
  assert.equal(arquivos.length, 171);
  assert.ok(arquivos.every(Boolean));
  assert.equal(new Set(arquivos).size, 171);
});

test('carrega só fragmentos que cruzam a janela; zoom maior reduz a área visível', () => {
  assert.equal(FRAGMENTO_IDLE_LARGURA, 1600);
  assert.equal(FRAGMENTO_IDLE_ALTURA, 900);
  const area = { larguraSqm: 40, alturaSqm: 24 };
  const camera = { x: 17, z: 10.5 };
  const normal = calcularFragmentosVisiveisIdle({ area, camera, largura: 1280, altura: 720, zoom: 1 });
  const zoom = calcularFragmentosVisiveisIdle({ area, camera, largura: 1280, altura: 720, zoom: 2 });
  assert.equal(normal.length, 4);
  assert.deepEqual(zoom, [{ linha: 2, coluna: 2 }]);
  assert.deepEqual(calcularFragmentosVisiveisIdle({ area, camera: { x: 13.33, z: 8 }, largura: 1280, altura: 720 }), [
    { linha: 1, coluna: 1 }, { linha: 1, coluna: 2 },
    { linha: 2, coluna: 1 }, { linha: 2, coluna: 2 },
  ]);
});
