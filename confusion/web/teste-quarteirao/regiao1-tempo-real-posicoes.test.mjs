import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TELA, ALCANCE, SLOTS_ALIADOS, SLOTS_INIMIGOS, SLOTS_ATIVOS_INIMIGO, TOTAL_SLOTS_INIMIGO,
  LIMITE_ALIADOS_TEMPO_REAL, perseguicaoMaxima, posicaoDoSlot, posicoesDosAliados,
  posicoesDosInimigos, distancia, dentroDaVisao, dentroDoAlcanceAliado, dentroDoGatilhoAliado,
  dentroDoApoioDomador, dentroDaPerseguicao, escalaTela, u,
} from './regiao1-tempo-real-posicoes.mjs';

test('Tela de referência é 16:9 (1280x720) com margem de HUD de 16 px', () => {
  assert.equal(TELA.largura, 1280);
  assert.equal(TELA.altura, 720);
  assert.equal(TELA.aspecto, 16 / 9);
  assert.equal(TELA.margemHud, 16);
});
test('4 slots aliados relativos ao líder, um por vaga', () => {
  assert.equal(SLOTS_ALIADOS.length, 4);
  assert.equal(LIMITE_ALIADOS_TEMPO_REAL, 4);
  assert.deepEqual(SLOTS_ALIADOS.map((s) => s.vaga), [0, 1, 2, 3]);
  assert.equal(new Set(SLOTS_ALIADOS.map((s) => s.nome)).size, 4);
});

test('6 slots inimigos: 4 no campo e 2 reservas', () => {
  assert.equal(TOTAL_SLOTS_INIMIGO, 6);
  assert.equal(SLOTS_ATIVOS_INIMIGO, 4);
  assert.equal(SLOTS_INIMIGOS.filter((s) => s.reserva).length, 2);
  assert.equal(posicoesDosInimigos().length, 4);
  assert.equal(posicoesDosInimigos({ x: 0, z: 0 }, { incluirReservas: true }).length, 6);
});

test('Visão do inimigo cobre a tela inteira em 16:9', () => {
  // Limites derivados das constantes, nunca chutados: meia largura e meia altura na escala de referência.
  const meiaLargura = u(TELA.largura) / 2;
  const meiaAltura = u(TELA.altura) / 2;
  assert.equal(ALCANCE.visaoInimigo, u(TELA.largura));
  assert.equal(meiaLargura, 16);
  assert.equal(meiaAltura, 9);
  assert.equal(meiaLargura / meiaAltura, TELA.aspecto);

  // Eixo X: dentro, na borda, fora.
  assert.equal(dentroDaVisao({ x: 0, z: 0 }), true);
  assert.equal(dentroDaVisao({ x: meiaLargura - 0.01, z: 0 }), true);
  assert.equal(dentroDaVisao({ x: meiaLargura, z: 0 }), true);
  assert.equal(dentroDaVisao({ x: meiaLargura + 0.01, z: 0 }), false);
  assert.equal(dentroDaVisao({ x: -meiaLargura + 0.01, z: 0 }), true);
  assert.equal(dentroDaVisao({ x: -meiaLargura - 0.01, z: 0 }), false);

  // Eixo Z: dentro, na borda, fora.
  assert.equal(dentroDaVisao({ x: 0, z: meiaAltura - 0.01 }), true);
  assert.equal(dentroDaVisao({ x: 0, z: meiaAltura }), true);
  assert.equal(dentroDaVisao({ x: 0, z: meiaAltura + 0.01 }), false);
  assert.equal(dentroDaVisao({ x: 0, z: -meiaAltura }), true);
  assert.equal(dentroDaVisao({ x: 0, z: -meiaAltura - 0.01 }), false);

  // A visão é retangular (16:9), não circular: o canto do retângulo está dentro.
  assert.equal(dentroDaVisao({ x: meiaLargura - 0.01, z: meiaAltura - 0.01 }), true);
  assert.equal(distancia({ x: meiaLargura - 0.01, z: meiaAltura - 0.01 }, { x: 0, z: 0 }) > meiaLargura, true);

  // A visão acompanha a origem.
  assert.equal(dentroDaVisao({ x: 20, z: 0 }, { x: 20, z: 0 }), true);
  assert.equal(dentroDaVisao({ x: 20 + meiaLargura + 0.01, z: 0 }, { x: 20, z: 0 }), false);
});

test('Perseguição vai até 1,5x o alcance de visão', () => {
  assert.equal(ALCANCE.perseguicaoFator, 1.5);
  assert.equal(perseguicaoMaxima(), ALCANCE.visaoInimigo * 1.5);
  assert.equal(dentroDaPerseguicao({ x: 47, z: 0 }, { x: 0, z: 0 }), true);
  assert.equal(dentroDaPerseguicao({ x: 49, z: 0 }, { x: 0, z: 0 }), false);
  assert.equal(perseguicaoMaxima() > ALCANCE.visaoInimigo, true);
});

test('Gatilho do aliado é 50% do alcance dele', () => {
  assert.equal(ALCANCE.gatilhoAliado, 0.5);
  const aliado = { x: 0, z: 0 };
  const limite = ALCANCE.alcanceAtaqueAliado * 0.5;
  assert.equal(dentroDoGatilhoAliado({ x: limite - 0.01, z: 0 }, aliado), true);
  assert.equal(dentroDoGatilhoAliado({ x: limite + 0.01, z: 0 }, aliado), false);
  assert.equal(dentroDoGatilhoAliado({ x: ALCANCE.alcanceAtaqueAliado * 0.75, z: 0 }, aliado), false);
  assert.equal(dentroDoAlcanceAliado({ x: ALCANCE.alcanceAtaqueAliado - 0.01, z: 0 }, aliado), true);
});

test('Posições saem relativas ao líder (formação acompanha o líder)', () => {
  const base = posicoesDosAliados({ x: 0, z: 0 });
  const deslocado = posicoesDosAliados({ x: 10, z: -5 });
  assert.equal(base.length, 4);
  for (let i = 0; i < 4; i++) {
    assert.equal(deslocado[i].x - base[i].x, 10);
    assert.equal(deslocado[i].z - base[i].z, -5);
  }
  assert.deepEqual(posicaoDoSlot(SLOTS_ALIADOS[0], { x: 1, z: 2 }), { x: 1, z: 2 - 1.6 });
});

test('Apoio do Domador tem alcance próprio e o líder fica atrás da linha', () => {
  const alcance = ALCANCE.alcanceApoioDomador;
  assert.equal(alcance, u(200));
  assert.equal(dentroDoApoioDomador({ x: 0, z: 0 }, { x: 0, z: 0 }), true);
  assert.equal(dentroDoApoioDomador({ x: alcance - 0.01, z: 0 }, { x: 0, z: 0 }), true);
  assert.equal(dentroDoApoioDomador({ x: alcance + 0.01, z: 0 }, { x: 0, z: 0 }), false);
  assert.equal(dentroDoApoioDomador({ x: 6, z: 0 }, { x: 0, z: 0 }), false);
});

test('Distância euclidiana e caso nulo não quebram', () => {
  assert.equal(distancia({ x: 0, z: 0 }, { x: 3, z: 4 }), 5);
  assert.equal(distancia(null, undefined), 0);
  assert.equal(posicoesDosAliados(null).length, 4);
  assert.equal(dentroDaVisao(null), true);
});

test('Escala da tela trata a referência como unidade e detecta paisagem', () => {
  const ref = escalaTela(1280, 720);
  assert.equal(ref.escala, 1);
  assert.equal(ref.paisagem, true);
  const celular = escalaTela(844, 390);
  assert.equal(celular.escala, 844 / 1280);
  assert.equal(celular.paisagem, true);
  const retrato = escalaTela(390, 844);
  assert.equal(retrato.paisagem, false);
});
