import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoIdle, resolverAbateAuto } from './regiao1-idle.js';
import { criarPonteTempoReal, avancarPonteTempoReal, simularPonteAteAbate } from './regiao1-tempo-real-ponte.mjs';
import { passosSpawn } from './regiao1-tempo-real-loop.mjs';

function criarRngFixo(seed = 12345) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function criarSaveBase(agoraMs) {
  const save = {
    recompensas: { gold: 0, xp: 0, diamantes: 0 },
    quests: {},
    idle: criarEstadoIdle(agoraMs),
  };
  save.idle.equipe = [
    { uid: 'u0', especie: 'Brasinha', nivel: 6, xp: 0, hp: 120, hpMax: 120, atk: 40, elemento: 'fogo' },
  ];
  save.idle.formacao = ['u0', null, null, null];
  return save;
}

test('3b lado a lado: XP, ouro e drops da ponte são idênticos ao resolverAbateAuto', () => {
  const agoraMs = 1_700_000_000_000;
  const monstro = { especie: 'Fanalino', nivel: 8, elemento: 'fogo', derrotaId: 'd1' };
  const saveDireto = criarSaveBase(agoraMs);
  const savePonte = criarSaveBase(agoraMs);

  const resDireto = resolverAbateAuto(saveDireto, monstro, criarRngFixo(42), agoraMs);
  const resPonte = simularPonteAteAbate(savePonte, monstro, {
    resolverAbate: resolverAbateAuto,
    rng: criarRngFixo(42),
    agoraMs,
  });

  assert.deepEqual(resPonte, resDireto);
  assert.equal(savePonte.recompensas.gold, saveDireto.recompensas.gold);
  assert.equal(savePonte.recompensas.xp, saveDireto.recompensas.xp);
  assert.equal(savePonte.idle.jogador.abatesTotais, saveDireto.idle.jogador.abatesTotais);
  assert.equal(savePonte.idle.equipe[0].xp, saveDireto.idle.equipe[0].xp);
  assert.equal(savePonte.idle.equipe[0].nivel, saveDireto.idle.equipe[0].nivel);
});

test('3b múltiplos abates com respawn equivalem exatamente a N chamadas de resolverAbateAuto', () => {
  const agoraMs = 1_700_000_000_000;
  const monstro = { especie: 'Fanalino', nivel: 6, elemento: 'fogo' };
  const saveDireto = criarSaveBase(agoraMs);
  const savePonte = criarSaveBase(agoraMs);
  const rngDireto = criarRngFixo(99);
  const rngPonte = criarRngFixo(99);

  const estado = criarPonteTempoReal(savePonte, { inimigos: [{ ...monstro, x: 0, z: 0, hp: 20, hpMax: 20 }] });
  let abates = 0;
  for (let i = 0; i < passosSpawn() + 5; i += 1) {
    const r = avancarPonteTempoReal(savePonte, estado, { resolverAbate: resolverAbateAuto, rng: rngPonte, agoraMs });
    abates += r.abatesNoPasso;
  }
  assert.equal(abates, 2);

  resolverAbateAuto(saveDireto, monstro, rngDireto, agoraMs);
  resolverAbateAuto(saveDireto, monstro, rngDireto, agoraMs);

  assert.equal(savePonte.recompensas.gold, saveDireto.recompensas.gold);
  assert.equal(savePonte.recompensas.xp, saveDireto.recompensas.xp);
  assert.equal(savePonte.idle.jogador.abatesTotais, saveDireto.idle.jogador.abatesTotais);
  assert.equal(savePonte.idle.equipe[0].xp, saveDireto.idle.equipe[0].xp);
});

test('Patrulha pós Mini 1-1: dá fibra e cristal a cada 2 e 4 abates visíveis, sem repagar se pausada', () => {
  const save = criarSaveBase(1700000000000);
  save.idle.campanhaMini = { fases: { '1-1': { vencida: true } } };
  const estado = criarPonteTempoReal(save, { inimigos: [], area: 'r1' });
  assert.ok(estado.patrulha);
  estado.inimigos = [{ uid: 'alvo', x: estado.lider.x, z: estado.lider.z, hp: 1, hpMax: 1 }];
  const resultados = [];
  const pago = { gold: 17 };
  for (let i = 0; i < passosSpawn() * 6; i++) {
    const r = avancarPonteTempoReal(save, estado, { resolverAbate: () => pago });
    resultados.push(...r.recompensas);
    if (resultados.length === 4) break;
  }
  assert.equal(resultados.length, 4);
  assert.deepEqual(resultados.map(r => r.materiaisPatrulha || {}), [{}, { fibra: 1 }, {}, { fibra: 1, cristal: 1 }]);
  estado.pausado = true;
  assert.equal(avancarPonteTempoReal(save, estado, { resolverAbate: () => pago }).abatesNoPasso, 0);
  assert.equal(save.idle.exp.fab.materiais.fibra, 2);
  assert.equal(save.idle.exp.fab.materiais.cristal, 1);
});

test('Patrulha fora da aba não avança a cadência de materiais', () => {
  const save = criarSaveBase(1700000000000);
  save.idle.campanhaMini = { fases: { '1-1': { vencida: true } } };
  const estado = criarPonteTempoReal(save, {
    area: 'r1', inimigos: [{ x: 0, z: 0, hp: 1, hpMax: 1 }],
  });
  let abates = 0;
  for (let i = 0; i < passosSpawn() * 4; i++) {
    const r = avancarPonteTempoReal(save, estado, { resolverAbate: () => ({ gold: 10 }), abaVisivel: false });
    abates += r.abatesNoPasso;
  }
  assert.ok(abates >= 2);
  assert.equal(save.idle.exp?.cadenciaPatrulhaMateriais, undefined);
});
