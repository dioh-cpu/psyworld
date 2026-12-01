import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AREAS_FARM_CFG,
  AREAS_FARM,
  obterAreaFarm,
  areaFarmDesbloqueada,
  listarAreasFarm,
  sortearInimigoDaArea,
  gerarSpawnNaArea,
  montarPoolInicialArea,
  papelDaClasse,
  alcanceDoPapel,
} from './regiao1-tempo-real-areas.mjs';

function rngSeq(valores) {
  let i = 0;
  return () => valores[i++ % valores.length];
}

test('AREAS_FARM: 12 áreas grandes com pool de espécies, zonas de spawn e respawn 10 s', () => {
  assert.equal(AREAS_FARM.length, 12);
  for (let i = 0; i < AREAS_FARM.length; i++) {
    const a = AREAS_FARM[i];
    assert.equal(a.id, `farm-r${i + 1}`);
    assert.equal(a.capitulo, i + 1);
    assert.equal(a.larguraSqm, AREAS_FARM_CFG.larguraSqm);
    assert.equal(a.alturaSqm, AREAS_FARM_CFG.alturaSqm);
    assert.equal(a.respawnMs, AREAS_FARM_CFG.respawnMs);
    assert.ok(a.pool.length > 0, `${a.id} precisa ter espécies no pool`);
    assert.ok(a.zonasSpawn.length >= 4, `${a.id} precisa ter zonas de spawn`);
  }
});

test('obterAreaFarm: aceita id farm-rN, regiaoId rN ou número do capítulo', () => {
  const a1 = obterAreaFarm('farm-r1');
  assert.equal(a1, obterAreaFarm('r1'));
  assert.equal(a1, obterAreaFarm(1));
  assert.equal(obterAreaFarm('farm-r12')?.capitulo, 12);
  assert.equal(obterAreaFarm('inexistente'), null);
});

test('areaFarmDesbloqueada e listarAreasFarm: capítulo 1 livre, demais via campanhaMini.capitulosConcluidos', () => {
  const saveVazio = { campanhaMini: { capitulosConcluidos: {} } };
  assert.equal(areaFarmDesbloqueada(1, saveVazio), true);
  assert.equal(areaFarmDesbloqueada(2, saveVazio), false);

  const saveCap1 = { campanhaMini: { capitulosConcluidos: { 1: true } } };
  assert.equal(areaFarmDesbloqueada(2, saveCap1), true);
  assert.equal(areaFarmDesbloqueada(3, saveCap1), false);

  const lista = listarAreasFarm(saveCap1);
  assert.equal(lista[0].desbloqueada, true);
  assert.equal(lista[1].desbloqueada, true);
  assert.equal(lista[2].desbloqueada, false);
});

test('papelDaClasse e alcanceDoPapel seguem constantes do motor (melee 1, ranged 5, area 10, suporte 5)', () => {
  assert.equal(alcanceDoPapel(papelDaClasse('tanque')), AREAS_FARM_CFG.alcancePorPapelSqm.melee);
  assert.equal(alcanceDoPapel(papelDaClasse('atirador')), AREAS_FARM_CFG.alcancePorPapelSqm.ranged);
  assert.equal(alcanceDoPapel(papelDaClasse('mago')), AREAS_FARM_CFG.alcancePorPapelSqm.area);
  assert.equal(alcanceDoPapel(papelDaClasse('suporte')), AREAS_FARM_CFG.alcancePorPapelSqm.suporte);
});

test('sortearInimigoDaArea: determinístico, respeita pool e faixa de nível da espécie', () => {
  const area = obterAreaFarm(1);
  const ini = sortearInimigoDaArea(area, rngSeq([0.0, 0.5]));
  assert.ok(ini);
  assert.equal(ini.areaId, 'farm-r1');
  const entrada = area.pool.find((p) => p.especie === ini.especie);
  assert.ok(entrada, 'espécie sorteada deve existir no pool da área');
  assert.ok(ini.nivel >= entrada.nivelMin && ini.nivel <= entrada.nivelMax);
  assert.equal(ini.alcanceSqm, entrada.alcanceSqm);
});

test('gerarSpawnNaArea e montarPoolInicialArea: dentro dos limites e longe do ponto de entrada', () => {
  const area = obterAreaFarm(1);
  const lote = montarPoolInicialArea(area, AREAS_FARM_CFG.maxInimigosAtivos, rngSeq([0.13, 0.47, 0.79, 0.23, 0.61, 0.89]));
  assert.equal(lote.length, AREAS_FARM_CFG.maxInimigosAtivos);

  for (const ini of lote) {
    assert.ok(ini.x >= 1 && ini.x <= area.larguraSqm - 1);
    assert.ok(ini.y >= 1 && ini.y <= area.alturaSqm - 1);
    const dEntrada = Math.hypot(ini.x - area.pontoEntrada.x, ini.y - area.pontoEntrada.y);
    assert.ok(dEntrada >= AREAS_FARM_CFG.distanciaMinEntradaSqm, `spawn muito perto da entrada: ${dEntrada}`);
    assert.equal(ini.respawnMs, AREAS_FARM_CFG.respawnMs);
  }

  const extra = gerarSpawnNaArea(area, lote, rngSeq([0.33, 0.55, 0.11]));
  assert.ok(extra && extra.x >= 1 && extra.y >= 1);
});
