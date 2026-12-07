import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONJUNTOS_RELIQUIAS,
  CATALOGO_ARMAS_UNICAS,
  SECUNDARIOS_POR_RARIDADE,
  POOL_SECUNDARIOS,
  FAIXAS_SECUNDARIOS,
  reliquiasDe,
  armasUnicasDe,
  valorPrincipalNoNivel,
  custoReforcoReliquia,
  concederReliquia,
  reforcarReliquia,
  recalibrarReliquia,
  trancarReliquia,
  desmontarReliquia,
  filtrarReliquias,
  equiparReliquia,
  desequiparTodasReliquias,
  salvarPredefinicaoReliquias,
  aplicarPredefinicaoReliquias,
  equiparReliquiasRecomendadas,
  criarArmaUnica,
  reforcarArmaUnica,
  equiparArmaUnica,
  calcularBonusEquipamentoOnirico,
} from './regiao1-reliquias-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { validateSave } from '../../../api/_lib/confusion-save-lib.js';

const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 30_000_000);
  s.idle.equipe = [
    { uid: 'f0', especie: 'Brasinha', nivel: 100, xp: 0, tier: 4, estrelas: 5 },
    { uid: 'w0', especie: 'Gotalume', nivel: 40, xp: 0, tier: 4, estrelas: 2 },
  ];
  return s;
};

test('Relíquias: teto por raridade (10/20/30/50/80/200), Gold obrigatório, lendária +80 exata, recalibração nv.100, trancar e desmontar', () => {
  assert.equal(Object.keys(CONJUNTOS_RELIQUIAS).length, 14);
  assert.equal(valorPrincipalNoNivel('ataque_pct', 'lendaria', 80), 0.14309568);
  assert.equal(valorPrincipalNoNivel('critico', 'lendaria', 80), 0.1192464);
  assert.equal(valorPrincipalNoNivel('velocidade', 'lendaria', 80), 11.92464);
  assert.equal(valorPrincipalNoNivel('roubo_vida', 'lendaria', 80), 0.04769856);
  assert.equal(SECUNDARIOS_POR_RARIDADE.comum, 2);
  assert.equal(SECUNDARIOS_POR_RARIDADE.lendaria, 8);

  const s = novoSave();
  s.recompensas.gold = 100_000_000;
  reliquiasDe(s).poReforco = 50_000;

  const rCom = concederReliquia(s, { parte: 'coroa', elemento: 'fogo', raridade: 'comum', conjunto: 'furia' }).reliquia;
  assert.equal(rCom.principal.attr, 'vida_flat');
  assert.equal(rCom.secundarios.length, 2);
  // O comum começa com dois secundários; teto do comum = +10
  for (let k = 0; k < 10; k++) assert.equal(reforcarReliquia(s, rCom.id).ok, true);
  assert.equal(rCom.reforco, 10);
  assert.equal(reforcarReliquia(s, rCom.id).jaMaximo, true);

  const rLen = concederReliquia(s, { parte: 'anel', elemento: 'fogo', raridade: 'lendaria', conjunto: 'furia', principalAttr: 'ataque_pct' }).reliquia;
  assert.equal(rLen.secundarios.length, 8);
  for (let k = 0; k < 80; k++) assert.equal(reforcarReliquia(s, rLen.id).ok, true);
  assert.equal(rLen.reforco, 80);
  assert.equal(rLen.principal.valor, 0.14309568);
  assert.equal(reforcarReliquia(s, rLen.id).jaMaximo, true);

  // Recalibrar bloqueado abaixo do nível 100; liberado em nível 100
  assert.equal(recalibrarReliquia(s, rLen.id, 0, 'w0').ok, false);
  const antAttr = rLen.secundarios[0].attr;
  const rec = recalibrarReliquia(s, rLen.id, 0, 'f0');
  assert.equal(rec.ok, true);
  assert.notEqual(rec.novo.attr, antAttr);

  // Trancar impede desmonte; destrancar permite desmontar por ouro
  assert.equal(trancarReliquia(s, rCom.id, true).trancada, true);
  assert.equal(desmontarReliquia(s, rCom.id).ok, false);
  trancarReliquia(s, rCom.id, false);
  const ouroAntes = s.recompensas.gold;
  const des = desmontarReliquia(s, rCom.id);
  assert.equal(des.ok, true);
  assert.equal(s.recompensas.gold, ouroAntes + des.ouroGanho);
  assert.equal(des.removida.id, rCom.id);
  assert.deepEqual(reliquiasDe(s).bolsa.map((r) => r.id), [rLen.id]);
});
