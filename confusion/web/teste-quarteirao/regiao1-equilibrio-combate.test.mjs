import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONJUNTOS_RELIQUIAS,
  perfilCombateEquipamento,
  simularTabelaEquilibrioReliquias,
} from './regiao1-reliquias-regras.js';
import { bonusPassivoDomadorAtivo } from './regiao1-domadores-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';

test('Contrato de equipamento: 14 conjuntos, métricas informativas e atributos integrais', () => {
  assert.equal(Object.keys(CONJUNTOS_RELIQUIAS).length, 14);

  const tabela = simularTabelaEquilibrioReliquias();
  assert.ok(tabela.length >= 14);

  const mapa = Object.fromEntries(tabela.map((x) => [x.build, x]));
  assert.equal(mapa.sem_equipamento.ganhoPoderFinal, 0);
  assert.ok(mapa.midgame_rara_9.ganhoPoderFinal > 0 && mapa.midgame_rara_9.ganhoPoderFinal < mapa.lendaria_15_furia_arma5.ganhoPoderFinal);

  // Caçador (farm) entrega significativamente menos poder de combate que conjuntos ofensivos
  assert.ok(mapa.lendaria_15_cacador_farm.ganhoPoderFinal < mapa.lendaria_15_furia_arma5.ganhoPoderFinal);

  // A métrica de poder nunca reduz os bônus da relíquia, arma ou conjunto.
  for (const row of tabela) {
    assert.equal(row.ganhoPoderFinal, row.ganhoPoderBruto);
    assert.equal(row.fatorTetoAplicado, false);
    assert.equal(row.perfil.fatorTeto, 1);
  }

  // Campos especiais esperados pelo motor
  assert.equal(mapa.epica_12_precisao_imunidade.perfil.imunidadeTurnos, 1);
  assert.ok(mapa.epica_12_precisao_imunidade.perfil.critico >= 0.12);
  assert.equal(mapa['lendaria_15_contra-ataque_arma5'].perfil.contraAtaque, 0.20);
  assert.equal(mapa.lendaria_15_eco_arma5.perfil.ecoRecarga, 0.20);
  assert.ok(mapa.lendaria_15_vinculo_arma5.perfil.bonusCuraEscudo >= 0.20);
  assert.equal(mapa['lendaria_15_panico-contido_arma5'].perfil.panicoContido.ataque_pct, 0.20);
  assert.equal(mapa.lendaria_15_destruicao_arma5.perfil.danoCritico > 0.35, true);

  // Passiva do domador combina sem quebrar perfilCombateEquipamento num save vazio
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 80_000_000);
  s.idle.equipe = [{ uid: 'u0', especie: 'Ignaraz', nivel: 100, xp: 0, tier: 5, estrelas: 6 }];
  const vazio = perfilCombateEquipamento(s, 'u0');
  const pass = bonusPassivoDomadorAtivo(s);
  assert.equal(vazio.ganhoPoderFinal, 0);
  assert.ok(pass.vidaPct >= 0.06 && pass.ataquePct >= 0.04);
});

test('Talismã de Florível +30→+40 nunca reduz atributos com Vigor 4/4, inclusive no Nv.300', async () => {
  const { concederReliquia, equiparReliquia, desequiparTodasReliquias } = await import('./regiao1-reliquias-regras.js');
  const { reforcarReliquiaLote } = await import('./regiao1-reforco-lote.js');
  const { statsDoNivel } = await import('./regiao1-estrategia-regras.js');
  const { previaEquipamentoMini } = await import('./regiao1-ficha-equip-mini.js');
  const { prepararEquipeDaMini } = await import('./regiao1-campanha-mini-equipe.js');
  const { prepararAliadoDaArena } = await import('./regiao1-batalha-tela.js');
  for (const nivel of [1, 300]) {
    let seed = 3;
    const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const m = { uid:'flo', especie:'Florivel', elemento:'planta', formaFase:3, tier:5, nivel, estrelas:6 };
    const save = { idle:{ equipe:[m] }, recompensas:{ gold:4000000 } };
    const ids = [];
    for (const parte of ['coroa','amuleto','anel','talisma']) {
      const rel = concederReliquia(save, { parte, raridade:'epica', elemento:'planta', conjunto:'vigor', rng }).reliquia;
      ids.push(rel.id);
      assert.equal(equiparReliquia(save, m.uid, rel.id).ok, true);
    }
    for (let j = 0; j < 3; j++) assert.equal(reforcarReliquiaLote(save, ids[3], 10).ok, true);
    const perfil = () => perfilCombateEquipamento(save, m, statsDoNivel(nivel));
    const arena = () => prepararAliadoDaArena(prepararEquipeDaMini(m), 0, { save, campanhaMini:true });
    const a = perfil(), hist = previaEquipamentoMini(save, m);
    const reforco = reforcarReliquiaLote(save, ids[3], 10);
    assert.equal(reforco.antes.nivel, 30);
    assert.equal(reforco.depois.nivel, 40);
    const b = perfil(), atual = previaEquipamentoMini(save, m), real = arena();
    const vigor = b.conjuntosAtivos.find(set => set.conjunto === 'vigor');
    assert.equal(vigor.pecas, 4);
    assert.equal(vigor.bonus.vida_pct, 0.35);
    assert.ok(b.vidaPct >= 0.35);
    for (const chave of ['vidaFlat','ataqueFlat','vidaPct','ataquePct','defesaPct','velocidadeFlat','velocidadePct','critico','danoCritico','rouboVida','precisaoEfeito','resistenciaEfeito','bonusCuraEscudo']) {
      assert.ok(b[chave] >= a[chave], `Nv.${nivel}: atributo ${chave} regrediu`);
    }
    assert.ok(b.ganhoPoderFinal > a.ganhoPoderFinal);
    assert.equal(b.ganhoPoderFinal, b.ganhoPoderBruto);
    assert.ok(b.ganhoPoderFinal > 0.7);
    assert.deepEqual([atual.hp.total,atual.atk.total,atual.def.total], [real.hpMax,real.atk,real.def]);
    for (const k of ['hp','atk','def']) assert.ok(atual[k].total >= hist[k].total);
    assert.equal(m.nivel, nivel);
    assert.equal(m.tier, 5);
    assert.equal(m.estrelas, 6);
    desequiparTodasReliquias(save, m.uid);
    assert.equal(perfil().ganhoPoderFinal, 0);
    assert.equal(perfil().conjuntosAtivos.length, 0);
    assert.deepEqual(save.idle.reliquias.bolsa.map(r => r.id), ids);
    for (const id of ids) assert.equal(equiparReliquia(save, m.uid, id).ok, true);
    assert.deepEqual(perfil(), b);
  }
});
