import { ARTE_VEU_ESTELAR, ID_VEU_ESTELAR } from './regiao1-nebulimperatriz-arena.js';
import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESPECIES, ELEMENTO_DA_ESPECIE } from '../species.js';
import * as M from './regiao1-estrategia-regras.js';
import { configurarSupremaMini, INDICE_SUPREMA_MINI } from './regiao1-mini-suprema.js';
import { SUPREMAS_POR_ELEMENTO, ARTES_SUPREMA, arteSupremaElemental, configArteSuprema, TIER_MAX_SUPREMA_ELEMENTAL } from './regiao1-supremas-elementais.js';
import { CAIXAS_CLIPES } from './regiao1-vfx-caixas.js';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const especies = Object.keys(ESPECIES);
const unidade = (especie, tier) => M.criarUnidade({ id: 'a0', especie, nivel: 30, lado: 'a', papeis: {}, tier });
const suprema = (u) => { configurarSupremaMini(u); return u.kit[INDICE_SUPREMA_MINI]; };

test('supremas por elemento: todo elemento das 199 espécies tem arte, e as 40 artes do usuário estão em uso', () => {
  const elementos = new Set(especies.map((e) => ELEMENTO_DA_ESPECIE[e] || 'neutro'));
  for (const el of elementos) assert.ok(SUPREMAS_POR_ELEMENTO[el]?.dano, `elemento sem arte de suprema: ${el}`);
  const usadas = new Set(Object.values(SUPREMAS_POR_ELEMENTO).flatMap((t) => Object.values(t)));
  assert.equal(ARTES_SUPREMA.length, 40);
  assert.deepEqual([...usadas].sort(), [...ARTES_SUPREMA].sort());
});

test('supremas por elemento: cada arte tem vídeo, ícone e caixa medida publicados', () => {
  for (const arte of ARTES_SUPREMA) {
    const cfg = configArteSuprema(arte);
    assert.ok(cfg && cfg.clip.endsWith(`flow-lote-10/${arte}.mp4`) && cfg.icone.endsWith(`flow-lote-10/${arte}.webp`));
    for (const ext of ['mp4', 'webp']) {
      const p = `${REPO}assets/confusion/interface/vfx/flow-lote-10/${arte}.${ext}`;
      assert.ok(existsSync(p) && statSync(p).size > 1000, `falta ${arte}.${ext}`);
    }
    assert.ok(CAIXAS_CLIPES[`flow-lote-10/${arte}.mp4`], `falta caixa de ${arte}`);
  }
});

test('supremas por elemento: T1 a T4 sem Suprema exclusiva ganham a arte do próprio elemento, com cut-in', () => {
  let ligadas = 0;
  for (const especie of especies) {
    if (['Abyssar', 'Nebulimperatriz'].includes(especie)) continue;
    for (let tier = 1; tier <= TIER_MAX_SUPREMA_ELEMENTAL; tier++) {
      const u = unidade(especie, tier), h = suprema(u);
      assert.ok(h.supremaMini && h.arteSuprema, `${especie} T${tier} sem arte`);
      const tabela = SUPREMAS_POR_ELEMENTO[u.elemento] || SUPREMAS_POR_ELEMENTO.neutro;
      assert.ok(Object.values(tabela).includes(h.arteSuprema.arte), `${especie} (${u.elemento}) com arte de outro elemento: ${h.arteSuprema.arte}`);
      assert.equal(h.arteSuprema.ult, true);
      assert.equal(h.elemento, u.elemento);
      ligadas += 1;
    }
  }
  assert.equal(ligadas, (especies.length - 2) * 4);
});

test('supremas por elemento: Nebulimperatriz T6 usa o Véu Estelar, não a cinemática genérica de Fada', () => {
  const h = suprema(unidade('Nebulimperatriz', 6));
  assert.equal(h.id, ID_VEU_ESTELAR);
  assert.deepEqual(h.arteSuprema, ARTE_VEU_ESTELAR);
});

test('supremas por elemento: T5 segue como estava (sem arte) e a mecânica da classe não muda', () => {
  const t4 = suprema(unidade('Noctarn', 4)), t5 = suprema(unidade('Noctarn', 5));
  assert.equal(t5.arteSuprema, undefined);
  const { arteSuprema, ...mecanica } = t4;
  assert.ok(arteSuprema);
  assert.deepEqual(mecanica, t5);
});

test('supremas por elemento: o Abyssar não ganha nem perde nada (Hora do Terror continua exclusiva)', () => {
  for (const tier of [1, 4, 5]) {
    const u = unidade('Abyssar', tier), kitAntes = structuredClone(u.kit), h = suprema(u);
    assert.equal(h.arteSuprema, undefined);
    assert.deepEqual(u.kit.slice(0, INDICE_SUPREMA_MINI), kitAntes.slice(0, INDICE_SUPREMA_MINI));
    assert.ok(u.kit.some((x) => x.id === 'hora_terror'));
  }
  for (const especie of especies) {
    if (especie === 'Abyssar') continue;
    const u = unidade(especie, 4); suprema(u);
    assert.ok(!u.kit.some((x) => x.id === 'hora_terror'), `${especie} ganhou a Hora do Terror`);
    assert.ok(!/abyssar/.test(u.kit[INDICE_SUPREMA_MINI].arteSuprema.clip));
  }
});

test('supremas por elemento: cor segue o elemento (ex.: fogo, água, planta, trevas, luz)', () => {
  const arte = (elemento, classe) => arteSupremaElemental({ especie: 'X', elemento, classe, tier: 2 }).arte;
  assert.equal(arte('fogo', 'guerreiro'), 'fogo-plasma');
  assert.equal(arte('agua', 'suporte'), 'agua-calice');
  assert.equal(arte('planta', 'tanque'), 'planta-lotus-esmeralda');
  assert.equal(arte('trevas', 'assassino'), 'trevas-materia-escura');
  assert.equal(arte('luz', 'mago'), 'luz-caduceu');
  assert.equal(arte('elemento-novo', 'guerreiro'), 'neutro-espiral');
  assert.equal(arteSupremaElemental({ especie: 'X', elemento: 'fogo', classe: 'guerreiro', tier: 5 }), null);
});

test('Hora do Terror: toca o original, mantém a aura no campo e respeita a velocidade', async () => {
  const { CLIPE_ABYSSAR_FINAL, duracaoEstimada } = await import('./regiao1-vfx.js');
  const cfg = CLIPE_ABYSSAR_FINAL.hora_terror;
  assert.match(cfg.clip, /1000359486\.mp4$/);
  assert.equal(cfg.cinema, true);
  assert.equal(cfg.auraDepoisMs, 2700);
  assert.equal(cfg.ocultarAtor, undefined);
  assert.equal(CLIPE_ABYSSAR_FINAL.facada.auraFinalEmMs, undefined);
  const arteAtor = '/assets/confusion/interface/eventos/halloween/oniricos/abyssar/03.png';
  const ev = { arteAtor, hab: { id: 'hora_terror', tipo: 'apoio' }, alvos: [] };
  assert.equal(duracaoEstimada(ev, false, 1), 12700);
  assert.equal(duracaoEstimada(ev, false, 2), 6350);
});
