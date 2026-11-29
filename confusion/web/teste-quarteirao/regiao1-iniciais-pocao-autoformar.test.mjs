import test from 'node:test';
import assert from 'node:assert/strict';

import { INICIAIS, INICIAIS_ESCOLHA_IDS } from './regiao1-conta.js';
import { poolBanner, extrairElementosFase, pontuarOniricoParaFase, autoFormarParaFase } from './regiao1-exp-regras.js';
import { POCOES, POCOES_XP_CFG } from './regiao1-progressao.js';
import { darPocao, podeUsarPocao, usarPocao } from './regiao1-halloween-regras.js';

test('1. Escolhas iniciais: apenas Brasinha, Gotalume e Sementil (sem Penumbrio nem Solinho)', () => {
  assert.deepEqual(INICIAIS_ESCOLHA_IDS, ['ignavor', 'vaelith', 'brotavel']);
  assert.deepEqual(INICIAIS.map((i) => i.especie), ['Brasinha', 'Gotalume', 'Sementil']);
  assert.equal(INICIAIS.some((i) => i.especie === 'Penumbrio' || i.especie === 'Solinho'), false);

  const pool = poolBanner();
  const nomesPool = new Set(pool.map((p) => p.especie));
  assert.ok(nomesPool.has('Brasinha'));
  assert.ok(nomesPool.has('Gotalume'));
  assert.ok(nomesPool.has('Sementil'));
  assert.equal(nomesPool.has('Penumbrio'), false);
  assert.equal(nomesPool.has('Solinho'), false);
});

test('2. Poção de XP: valores, usos sem limite diário e qualquer Onírico (por índice ou uid) ou Domador', () => {
  assert.equal(POCOES.pocao_xp_p.xp, 1500);
  assert.equal(POCOES.pocao_xp_m.xp, 12000);
  assert.equal(POCOES.pocao_xp_g.xp, 90000);
  assert.equal(POCOES_XP_CFG.usosPorDia, null);
  assert.equal(POCOES_XP_CFG.alvosElegiveis, 'qualquer_onirico_ou_domador');

  const save = {
    idle: {
      jogador: { xp: 0 },
      equipe: [
        { uid: 'u_bra', especie: 'Brasinha', nivel: 5, xp: 220 },
      ],
      banco: [
        { uid: 'u_got', especie: 'Gotalume', nivel: 5, xp: 220 },
      ],
    },
  };
  darPocao(save, 'pocao_xp_p', 3);
  const chk = podeUsarPocao(save, 'u_got', 'pocao_xp_p', 2);
  assert.equal(chk.ok, true);
  assert.equal(chk.xpTotal, 3000);

  const res = usarPocao(save, 'u_got', 'pocao_xp_p', 2);
  assert.equal(res.ok, true);
  assert.equal(res.qtdUsada, 2);
  assert.equal(res.saldoRestante, 1);
  assert.ok(save.idle.banco[0].nivel > 5);
});

test('3. Auto formar para fase: lê elementos das ondas/inimigos e prioriza vantagem elemental + força/tier/estrelas', () => {
  const faseFogo = {
    ondas: [
      [['Brasinha', 10, 'fogo'], ['Ignavor', 12, 'fogo']],
      [['Ignaraz', 15, 'fogo']],
    ],
  };
  assert.deepEqual(extrairElementosFase(faseFogo), ['fogo']);

  const save = {
    idle: {
      equipe: [
        { uid: 'u_planta', especie: 'Brotavel', nivel: 15, tier: 4, estrelas: 2 }, // desvantagem contra fogo
        { uid: 'u_agua',   especie: 'Vaelith',  nivel: 15, tier: 4, estrelas: 2 }, // vantagem 2x contra fogo
        { uid: 'u_fogo',   especie: 'Ignavor',  nivel: 15, tier: 4, estrelas: 2 }, // neutro/resiste
        { uid: 'u_terra',  especie: 'Tatuveludo', nivel: 14, tier: 3, estrelas: 1 },
        { uid: 'u_fraco',  especie: 'Sementil', nivel: 5,  tier: 1, estrelas: 1 },
      ],
      formacao: ['u_fraco', null, null, null],
    },
  };

  const pAgua = pontuarOniricoParaFase(save.idle.equipe[1], ['fogo']);
  const pPlanta = pontuarOniricoParaFase(save.idle.equipe[0], ['fogo']);
  assert.ok(pAgua.score > pPlanta.score, 'Água deve pontuar acima de Planta contra fase de Fogo');

  const auto = autoFormarParaFase(save, faseFogo, { aplicar: true });
  assert.equal(auto.ok, true);
  assert.equal(auto.formacao[0], 'u_agua', 'Melhor Onírico contra Fogo deve ir na vaga 0');
  assert.equal(auto.formacao.includes('u_fraco'), false, 'Mais fraco fica fora das 4 vagas');
  assert.deepEqual(save.idle.formacao, auto.formacao);
});

test('4. Auto formar reserva os requisitos de classe e elemento da 3ª estrela', () => {
  const save = {
    idle: {
      equipe: [
        { uid: 'u_ignavor', especie: 'Ignavor', elemento: 'fogo', nivel: 70, tier: 5, estrelas: 3 },
        { uid: 'u_brotavel', especie: 'Brotavel', elemento: 'planta', nivel: 2, tier: 1, estrelas: 1 },
        { uid: 'u_noctarn', especie: 'Noctarn', elemento: 'trevas', nivel: 65, tier: 5, estrelas: 3 },
        { uid: 'u_sementil', especie: 'Sementil', elemento: 'planta', nivel: 1, tier: 1, estrelas: 1 },
        { uid: 'u_gotalume', especie: 'Gotalume', elemento: 'agua', nivel: 3, tier: 1, estrelas: 1 },
        { uid: 'u_solinho', especie: 'Solinho', elemento: 'luz', nivel: 60, tier: 5, estrelas: 3 },
      ],
      formacao: ['u_ignavor', 'u_noctarn', 'u_solinho', null],
    },
  };

  const faseMago = { condicaoEstrela3: { tipo: 'classe', valor: 'mago', minimo: 1 } };
  const mago = autoFormarParaFase(save, faseMago);
  assert.equal(mago.requisitoEstrela3.atendido, true);
  assert.equal(mago.requisitoEstrela3.selecionados, 1);
  assert.ok(mago.formacao.includes('u_gotalume'), 'o mago entra mesmo com nível/tier inferiores aos candidatos de força bruta');

  const fasePlanta = { condicaoEstrela3: { tipo: 'elemento', valor: 'planta', minimo: 2 } };
  const planta = autoFormarParaFase(save, fasePlanta);
  assert.equal(planta.requisitoEstrela3.atendido, true);
  assert.equal(planta.requisitoEstrela3.selecionados, 2);
  assert.ok(planta.formacao.includes('u_brotavel'));
  assert.ok(planta.formacao.includes('u_sementil'));
  assert.deepEqual(save.idle.formacao, planta.formacao, 'a fase seguinte recalcula a formação em vez de preservar o objetivo da fase anterior');
});

test('5. Auto formar informa quando o elenco não pode cumprir a composição da 3ª estrela', () => {
  const save = {
    idle: {
      equipe: [{ uid: 'u_ignavor', especie: 'Ignavor', elemento: 'fogo', nivel: 20, tier: 2, estrelas: 1 }],
      formacao: ['u_ignavor', null, null, null],
    },
  };
  const resultado = autoFormarParaFase(save, {
    condicaoEstrela3: { tipo: 'elemento', valor: 'planta', minimo: 2 },
  });
  assert.equal(resultado.ok, true);
  assert.equal(resultado.requisitoEstrela3.atendido, false);
  assert.equal(resultado.requisitoEstrela3.disponiveis, 0);
  assert.deepEqual(resultado.formacao, ['u_ignavor', null, null, null]);
});

test('6. Condição de suprema fica identificada como ação durante a luta', () => {
  const save = {
    idle: {
      equipe: [
        { uid: 'u_ignavor', especie: 'Ignavor', elemento: 'fogo', nivel: 20, tier: 2, estrelas: 1 },
      ],
      formacao: ['u_ignavor', null, null, null],
    },
  };
  const resultado = autoFormarParaFase(save, {
    condicaoEstrela3: { tipo: 'suprema', minimo: 1, texto: 'Usar uma suprema' },
  });
  assert.equal(resultado.requisitoEstrela3.atendido, null);
  assert.equal(resultado.requisitoEstrela3.acaoNecessaria, 'Usar uma suprema durante a batalha.');
});
