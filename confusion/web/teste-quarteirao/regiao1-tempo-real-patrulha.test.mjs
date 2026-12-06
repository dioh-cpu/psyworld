import test from 'node:test';
import assert from 'node:assert/strict';
import { PASSO_MS } from './regiao1-tempo-real-ia.mjs';
import {
  PATRULHA_CFG, velocidadePatrulha, passoPatrulha,
  waypointsDaArea, criarEstadoPatrulha, avancarPatrulha,
} from './regiao1-tempo-real-patrulha.mjs';
import { criarEstadoLoop, executarPasso, simularLoop } from './regiao1-tempo-real-loop.mjs';

test('Patrulha passa pelas 6 zonas de spawn em ordem fixa e volta em laço', () => {
  const wps = waypointsDaArea('farm-r1');
  assert.equal(wps.length, 6);
  const esperado = wps.map((w) => w.id);

  const p = criarEstadoPatrulha({ area: 'farm-r1', montaria: false });
  let passos = 0;
  while (p.voltas < 1 && passos < 5000) {
    avancarPatrulha(p, { emAggro: false, passoMs: PASSO_MS });
    passos += 1;
  }
  assert.equal(p.voltas, 1);
  assert.deepEqual(p.visitados.slice(0, 6), esperado);
  assert.equal(p.indiceAlvo, 0);
});

test('Com montaria o líder chega antes do que sem montaria', () => {
  assert.equal(velocidadePatrulha(true) > velocidadePatrulha(false), true);
  assert.equal(passoPatrulha(true, PASSO_MS) > passoPatrulha(false, PASSO_MS), true);

  const contarPassosVolta = (montaria) => {
    const p = criarEstadoPatrulha({ area: 'farm-r1', montaria });
    let n = 0;
    while (p.voltas < 1 && n < 5000) {
      avancarPatrulha(p, { emAggro: false, passoMs: PASSO_MS });
      n += 1;
    }
    return n;
  };
  const semMontaria = contarPassosVolta(false);
  const comMontaria = contarPassosVolta(true);
  assert.equal(comMontaria < semMontaria, true);
});

test('Patrulha para no aggro e retoma exatamente do mesmo ponto depois', () => {
  const p = criarEstadoPatrulha({ area: 'farm-r1', montaria: false });
  // Sai da zona 0 em direção à zona 1
  for (let i = 0; i < 5; i += 1) avancarPatrulha(p, { emAggro: false });
  const posAntes = { x: p.x, z: p.z, indiceAlvo: p.indiceAlvo };

  // Durante o aggro, líder não se move
  for (let i = 0; i < 10; i += 1) avancarPatrulha(p, { emAggro: true });
  assert.equal(p.pausadaPorAggro, true);
  assert.equal(p.x, posAntes.x);
  assert.equal(p.z, posAntes.z);
  assert.equal(p.indiceAlvo, posAntes.indiceAlvo);

  // Ao sair do aggro, retoma exatamente do mesmo ponto rumo ao mesmo waypoint
  avancarPatrulha(p, { emAggro: false });
  assert.equal(p.pausadaPorAggro, false);
  assert.notEqual(p.x, posAntes.x);
  assert.equal(p.indiceAlvo, posAntes.indiceAlvo);
});

test('Determinismo da patrulha e integração no loop (para no aggro, retoma após abate)', () => {
  const r1 = simularLoop({ area: 'farm-r1', aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100 }] }, { maxPassos: 40 });
  const r2 = simularLoop({ area: 'farm-r1', aliados: [{ uid: 'a0', x: 0, z: 0, hp: 100, hpMax: 100 }] }, { maxPassos: 40 });
  assert.deepEqual(r1, r2);

  // No loop com inimigo dentro da visão do líder: pausa patrulha; após abater inimigo, retoma
  const st = criarEstadoLoop({
    area: 'farm-r1',
    aliados: [{ uid: 'a0', x: 8, z: 5, hp: 100, hpMax: 100, atk: 100 }],
    inimigos: [{ uid: 'i0', x: 8, z: 5, hp: 50, hpMax: 50, spawnX: 8, spawnZ: 5 }],
  });
  executarPasso(st);
  assert.equal(st.patrulha.pausadaPorAggro, true);
  assert.equal(st.abates, 1);

  // Inimigo morto -> sem aggro -> líder volta a patrulhar
  executarPasso(st);
  assert.equal(st.patrulha.pausadaPorAggro, false);
  assert.equal(PATRULHA_CFG.fatorMontaria > 1, true);
});

test('A patrulha mantém a rota e limita o histórico recente em sessões longas', () => {
  const p = criarEstadoPatrulha({ waypoints: [{ id: 'a', x: 0, z: 0 }, { id: 'b', x: 0, z: 0 }] });
  for (let i = 0; i < 600; i++) avancarPatrulha(p);
  assert.equal(p.voltas, 300);
  assert.equal(p.indiceAlvo, 0);
  assert.equal(p.visitados.length, PATRULHA_CFG.historicoMaximo);
  assert.deepEqual(p.visitados.slice(-4), ['a', 'b', 'a', 'b']);
});
