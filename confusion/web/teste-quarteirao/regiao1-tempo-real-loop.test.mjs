import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALCANCE, u, alcanceAtaqueDe,
} from './regiao1-tempo-real-posicoes.mjs';
import {
  PASSO_MS, COOLDOWNS, CURA, acaoBasicaSuporte,
} from './regiao1-tempo-real-ia.mjs';
import {
  SPAWN_MS, VELOCIDADE_PADRAO, passosSpawn, distanciaPorPasso,
  criarEstadoLoop, executarPasso, simularLoop,
} from './regiao1-tempo-real-loop.mjs';

test('Inimigo derrotado reaparece em SPAWN_MS (100 passos)', () => {
  assert.equal(passosSpawn(), SPAWN_MS / PASSO_MS);
  const st = criarEstadoLoop({
    aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100, atk: 100 }],
    inimigos: [{ uid: 'i0', x: 0, z: 0, hp: 0, hpMax: 80, spawnX: 50, spawnZ: 0 }],
  });
  for (let i = 0; i < passosSpawn() - 1; i += 1) executarPasso(st);
  assert.equal(st.inimigos[0].hp, 0);
  executarPasso(st);
  assert.equal(st.inimigos[0].hp, 80);
  assert.equal(st.inimigos[0].x, 50);
});

test('Cenário vazio não encerra nada (estado continuo)', () => {
  const st = simularLoop({ aliados: [], inimigos: [] }, { maxPassos: 10 });
  assert.equal(st.estado, 'continuo');
  assert.equal(st.pausado, false);
  assert.equal(st.passos, 10);
});

test('Os 4 caídos pausam o farm', () => {
  const aliados = [0, 1, 2, 3].map((i) => ({ uid: `a${i}`, x: 0, z: 0, hp: 0, hpMax: 100 }));
  const st = simularLoop({ aliados, inimigos: [{ uid: 'i0', x: 0, z: 0, hp: 100, hpMax: 100 }] }, { maxPassos: 20 });
  assert.equal(st.pausado, true);
  assert.equal(st.motivoPausa, 'todos-aliados-caidos');
  assert.equal(st.passos, 0);
});

test('Pausado de verdade: nada anda enquanto pausado', () => {
  const st = criarEstadoLoop({
    aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100 }],
    inimigos: [{ uid: 'i0', x: ALCANCE.alcanceAtaqueAliado + u(40), z: 0, hp: 100, hpMax: 100 }],
    cooldowns: { a0: { hab1: COOLDOWNS.hab1 } },
    pausado: true,
  });
  executarPasso(st);
  assert.equal(st.tempoMs, 0);
  assert.equal(st.passos, 0);
  assert.equal(st.cooldowns.a0.hab1, COOLDOWNS.hab1);
  assert.equal(st.aliados[0].x, 0);
});

test('Cada combatente libera o hab1 independentemente (cooldowns[uid][habilidade])', () => {
  const passosHab1 = COOLDOWNS.hab1 / PASSO_MS;
  const st = criarEstadoLoop({
    aliados: [
      { uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100 },
      { uid: 'a1', x: 0, z: 0, hp: 100, hpMax: 100 },
    ],
    cooldowns: {
      a0: { hab1: PASSO_MS },
      a1: { hab1: COOLDOWNS.hab1 },
    },
  });
  executarPasso(st);
  assert.equal(st.cooldowns.a0.hab1, 0);
  assert.equal(st.cooldowns.a1.hab1, COOLDOWNS.hab1 - PASSO_MS);
  for (let i = 1; i < passosHab1; i += 1) executarPasso(st);
  assert.equal(st.cooldowns.a1.hab1, 0);
});

test('Determinismo com respawn: duas execuções idênticas produzem o mesmo estado', () => {
  const cfg = {
    aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100, atk: 50 }],
    inimigos: [{ uid: 'i0', x: 0, z: 0, hp: 50, hpMax: 50, spawnX: 0, spawnZ: 0 }],
  };
  const r1 = simularLoop(cfg, { maxPassos: passosSpawn() + 10 });
  const r2 = simularLoop(cfg, { maxPassos: passosSpawn() + 10 });
  assert.deepEqual(r1, r2);
  assert.equal(r1.abates >= 2, true);
});

test('Distância por passo derivada de velocidade e PASSO_MS', () => {
  const distAlvo = ALCANCE.alcanceAtaqueAliado + u(80);
  const st = criarEstadoLoop({
    aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100, velocidade: VELOCIDADE_PADRAO }],
    inimigos: [{ uid: 'i0', x: distAlvo, z: 0, hp: 100, hpMax: 100 }],
  });
  executarPasso(st);
  assert.equal(st.aliados[0].x, distanciaPorPasso(VELOCIDADE_PADRAO, PASSO_MS));
});

test('maxPassos é limite de teste e mantém estado continuo', () => {
  const st = simularLoop({
    aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100 }],
    inimigos: [{ uid: 'i0', x: 0, z: 0, hp: 9999, hpMax: 9999 }],
  }, { maxPassos: 15 });
  assert.equal(st.passos, 15);
  assert.equal(st.estado, 'continuo');
});

test('Ataque básico: cooldown de 1s, melee 1 sqm, ranged 5 sqm, área 10 sqm e suporte 10% hpMax', () => {
  assert.equal(COOLDOWNS.basico, 1_000);
  assert.equal(alcanceAtaqueDe({ alcanceTipo: 'melee' }), u(40));
  assert.equal(alcanceAtaqueDe({ alcanceTipo: 'ranged' }), u(200));
  assert.equal(alcanceAtaqueDe({ alcanceTipo: 'melee' }, { area: true }), u(400));
  assert.equal(alcanceAtaqueDe({ alcanceTipo: 'ranged' }, { area: true }), u(400));

  const alvoFerido = { uid: 'a1', hp: 50, hpMax: 200 };
  const cura = acaoBasicaSuporte({ uid: 'sup', elemento: 'agua' }, alvoFerido);
  assert.equal(cura.acao, 'curar');
  assert.equal(cura.valor, alvoFerido.hpMax * CURA.suporteBasicoPct);
  assert.equal(cura.cooldownMs, COOLDOWNS.basico);

  const escudo = acaoBasicaSuporte({ uid: 'sup', elemento: 'luz' }, { uid: 'a2', hp: 200, hpMax: 200 });
  assert.equal(escudo.acao, 'escudo');
  assert.equal(escudo.valor, 200 * CURA.suporteBasicoPct * 1.5);
});

test('Patrulha acompanha o líder até inimigos fora do alcance inicial da equipe', () => {
  const config = {
    aliados: [{ uid: 'a0', atk: 100, x: -24, z: -24 }],
    inimigos: [{ uid: 'i0', hp: 35, x: 32, z: 5 }, { uid: 'i1', hp: 40, x: 10, z: 19 }],
  };
  const semPatrulha = simularLoop(config, { maxPassos: 300 });
  assert.equal(semPatrulha.abates, 0);
  const comPatrulha = simularLoop({ ...config, area: 'farm-r1' }, { maxPassos: 300 });
  assert.ok(comPatrulha.abates >= 2);
});
