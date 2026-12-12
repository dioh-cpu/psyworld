import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPA } from './dados/mapa.js';
import { criarEstado, entrada, girar, passo, RAIO } from './logica.js';

function andar(e, x, y, passos) {
  for (let i = 0; i < passos; i++) passo(e, entrada(x, y));
}

function virar(e, sentido) {
  girar(e, sentido);
  andar(e, 0, 0, 17);
  assert.equal(e.giro, 0);
}

test('32 trajetos de seis segundos respeitam o raio, os limites e os desníveis', () => {
  for (const linha of MAPA.linhas) assert.equal(linha.length, MAPA.linhas[0].length);
  for (let vista = 0; vista < 4; vista++) {
    for (let i = 0; i < 8; i++) {
      const e = criarEstado(MAPA);
      for (let j = 0; j < vista; j++) virar(e, 1);
      const a = i * Math.PI / 4;
      const { jogador: p, grade } = e;
      for (let t = 0; t < 360; t++) {
        const antes = grade.celula(p.x, p.z);
        andar(e, Math.cos(a), Math.sin(a), 1);
        const apos = grade.celula(p.x, p.z);
        assert.ok(!apos.solida && Math.abs(antes.h - apos.h) <= 0.5);
        assert.ok(!grade.bloqueia(p.x, p.z, apos.h));
      }
    }
  }
});

test('sobe dois meios degraus seguidos, para na borda e volta', () => {
  const e = criarEstado({ linhas: ['012'], inicio: [0, 0] });
  andar(e, 1, -1, 90);
  assert.ok(e.jogador.x > 2.6 && e.jogador.x <= 3 - RAIO);
  assert.equal(e.jogador.y, 1);
  andar(e, -1, 1, 90);
  assert.equal(e.jogador.y, 0);
});

test('não atravessa parede, água ou desnível de um tile nos dois sentidos', () => {
  for (const linha of ['0#0', '0~0', '020', '200']) {
    const e = criarEstado({ linhas: [linha], inicio: [0, 0] });
    andar(e, 1, -1, 60);
    const x = e.jogador.x;
    assert.ok(x > 0.6 && x <= 1 - RAIO);
    andar(e, 1, -1, 240);
    assert.equal(e.jogador.x, x);
  }
});

test('giro de 17 passos é suave, não acumula e mantém o olhar no mundo', () => {
  const e = criarEstado(MAPA);
  girar(e, 1);
  for (let i = 0; i < 16; i++) {
    const antes = e.angulo;
    passo(e, null);
    assert.ok(e.angulo > antes && e.angulo < 135);
    girar(e, -1);
  }
  passo(e, null);
  assert.equal(e.angulo, 135);
  assert.equal(e.jogador.quadro, 2);
  for (const [angulo, quadro] of [[225, 3], [315, 1], [45, 0]]) {
    virar(e, 1);
    assert.equal(e.angulo, angulo);
    assert.equal(e.jogador.quadro, quadro);
  }
  virar(e, -1);
  assert.equal(e.angulo, 315);
});

test('as quatro diagonais e a histerese seguem a tela em todas as vistas', () => {
  const e = criarEstado(MAPA);
  for (let i = 0; i < 4; i++) {
    for (const [x, y, quadro] of [[-1,-1,0], [1,-1,1], [-1,1,2], [1,1,3], [0,-1,1], [-1,0,0]]) {
      const p = { ...e.jogador };
      andar(e, x, y, 1);
      const a = e.angulo * Math.PI / 180;
      const dx = e.jogador.x - p.x, dz = e.jogador.z - p.z;
      assert.ok(Math.abs(dx * Math.cos(a) - dz * Math.sin(a) - 3.2 / 60 * entrada(x,y).x) < 1e-9);
      assert.ok(Math.abs(-dx * Math.sin(a) - dz * Math.cos(a) - 3.2 / 60 * entrada(x,y).y) < 1e-9);
      assert.equal(e.jogador.quadro, quadro);
    }
    virar(e, 1);
  }
  assert.equal(entrada(0.1, 0.1), null);
  assert.equal(entrada(0, 0.6).y, 0.6);
});
