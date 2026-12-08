// Lote Missões R3–R12 (N142, N143, N479, N484).
// N142: a recompensa de 1ª vitória R3–R12 é a tabela detalhada da região,
// não a tabela base. N143/N479/N484: os accessors mortos foram removidos;
// aqui só se verifica que os dados do catálogo que eles liam continuam
// intactos (a remoção em si é verificada por grep + suíte verde).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOGO_REGIOES,
  REGIOES_POR_ID,
  registrarVitoriaChefeRegiao,
} from './regiao1-regioes-regras.js';
import {
  CATALOGO_REGIOES_3_12,
  REGIOES_3_12_POR_ID,
} from './regiao1-regioes-r3-r12-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';

test('N142: recompensa de 1ª vitória R3–R12 vale a tabela detalhada da região (gold/diamantes/xp)', () => {
  for (let n = 3; n <= 12; n++) {
    const det = REGIOES_3_12_POR_ID[`r${n}`].recompensaPrimeiraVitoria;
    const paga = REGIOES_POR_ID[`r${n}`].recompensaPrimeiraVitoria;
    assert.equal(paga.gold, det.gold, `R${n}: gold ${paga.gold} != detalhada ${det.gold}`);
    assert.equal(paga.diamantes, det.diamantes, `R${n}: diamantes ${paga.diamantes} != detalhada ${det.diamantes}`);
    assert.equal(paga.xp, det.xp, `R${n}: xp ${paga.xp} != detalhada ${det.xp}`);
    // Campos exclusivos da detalhada sobrevivem ao merge
    assert.equal(paga.ticketsPermanentes, det.ticketsPermanentes, `R${n}: tickets`);
    assert.deepEqual(paga.essencias, det.essencias, `R${n}: essencias`);
    assert.deepEqual(paga.reliquia, det.reliquia, `R${n}: reliquia`);
  }
  // R1/R2 não têm tabela detalhada: continuam com a base
  assert.deepEqual(REGIOES_POR_ID.r1.recompensaPrimeiraVitoria, { gold: 400, diamantes: 80, xp: 300 });
  assert.deepEqual(REGIOES_POR_ID.r2.recompensaPrimeiraVitoria, { gold: 900, diamantes: 150, xp: 800 });
  assert.equal(CATALOGO_REGIOES.length, 12);
});

test('N142: 1ª vitória do chefe da R3 paga 1450g/205💎/1450 XP (tabela detalhada)', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 70_000_000);
  s.regioes.chefesDerrotados.r1 = true;
  s.regioes.chefesDerrotados.r2 = true;
  const g0 = s.recompensas.gold;
  const d0 = s.recompensas.diamantes;
  const v = registrarVitoriaChefeRegiao(s, 'r3');
  assert.equal(v.ok, true);
  assert.equal(v.primeiraVez, true);
  assert.deepEqual(
    { gold: v.recompensaPaga.gold, diamantes: v.recompensaPaga.diamantes, xp: v.recompensaPaga.xp },
    { gold: 1450, diamantes: 205, xp: 1450 },
  );
  assert.equal(s.recompensas.gold - g0, 1450);
  assert.equal(s.recompensas.diamantes - d0, 205);
});

test('N143/N479/N484: dados do catálogo R3–R12 intactos após a remoção dos accessors mortos', () => {
  assert.equal(CATALOGO_REGIOES_3_12.length, 10);
  for (const reg of CATALOGO_REGIOES_3_12) {
    // encontros por área (antes lidos via encontrosDaAreaRegiao)
    for (const areaId of reg.ordemAreas.slice(1, 7)) {
      assert.equal(reg.encontrosPorArea[areaId].length, 4, `${reg.id} ${areaId}`);
    }
    // chefe (antes via encontroChefeRegiao): spec + 2 reforços
    assert.equal([reg.chefe.spec, ...reg.chefe.reforcos].length, 3, reg.id);
    // NPC da área segura (antes via npcDaRegiao)
    assert.ok(reg.npcAreaSegura && reg.npcAreaSegura.mapa === reg.mapaEntrada && reg.npcAreaSegura.dialogos.length >= 3, reg.id);
    // missões (N141, segue aberto — dados intactos)
    assert.equal(reg.missoes.length, 4, reg.id);
  }
});
