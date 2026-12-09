import test from 'node:test';
import assert from 'node:assert/strict';
import { bonusFarmReliquias, bonusDropRaroCacador } from './regiao1-reliquias-farm.js';
import { chanceFragmentoTorreEstrelas, concluirAndarTorreEstrelas } from './regiao1-torre-estrelas-regras.js';
import { renderTorreEstrelas } from './regiao1-torre-estrelas-ui.js';
import { calaboucosDe, concluirCalaboucoNivel, batalhaRapidaCalabouco, sortearRaridadeCalabouco, sortearRaridadeInvocacaoReliquia } from './regiao1-calaboucos-regras.js';
import { campanhaMiniDe, chancesPocaoVitoriaMini, concluirFaseCampanhaMini, sortearPocaoVitoriaMini } from './regiao1-campanha-mini-regras.js';

const agoraMs = Date.UTC(2026, 0, 10);
const vitoria = { venceu: true, todosVivos: true, classes: {}, elementos: {} };
function save(pecas = 0, membros = 1) {
  const bolsa = ['coroa', 'amuleto', 'anel', 'talisma'].slice(0, pecas).map(parte => ({ id: parte, parte, conjunto: 'cacador' }));
  const equipe = Array.from({length: membros}, (_, i) => ({ uid: 'a' + i, especie: 'Brasinha', xp: 0, nivel: 1, tier: 1 }));
  const formacao = [...equipe.map(m => m.uid), ...Array(4 - membros).fill(null)];
  return { recompensas: { gold: 0, diamantes: 0, xp: 0 }, idle: { equipe, formacao,
    reliquias: { bolsa, equipadas: { a0: Object.fromEntries(bolsa.map(p => [p.parte, p.id])) } },
  } };
}

test('Caçador: duas peças, média da formação, chance de drop geral independente', () => {
  assert.equal(bonusDropRaroCacador(save(1)), 0);
  assert.equal(bonusDropRaroCacador(save(2)), .1);
  assert.equal(bonusDropRaroCacador(save(4)), .1);
  assert.equal(bonusDropRaroCacador(save(4, 4)), .025);
  const fora = save(4, 2);
  fora.idle.formacao = ['a1', null, null, null];
  assert.equal(bonusDropRaroCacador(fora), 0);
  assert.equal(bonusFarmReliquias(save(4), { incluirCacador: true }).drop, 0);
});

test('Torre de Estrelas: bônus relativo aparece na interface e na vitória; ouro e XP não mudam', () => {
  const s = save(4);
  assert.ok(Math.abs(chanceFragmentoTorreEstrelas(s, 1) - .011) < 1e-9);
  assert.ok(Math.abs(chanceFragmentoTorreEstrelas(s, 20) - .055) < 1e-9);
  assert.match(renderTorreEstrelas(s, {}), /Fragmento Mítico T1: <b>1,1%<\/b>/);
  const opts = { agoraMs, batalhaId: 'estrela', rng: () => .0105 };
  const normal = concluirAndarTorreEstrelas(save(1), 1, 1, vitoria, opts).premios;
  const equipado = concluirAndarTorreEstrelas(s, 1, 1, vitoria, opts).premios;
  assert.equal(normal.fragmentosMiticos, 0);
  assert.equal(equipado.fragmentosMiticos, 1);
  assert.equal(equipado.ouro, normal.ouro);
  assert.equal(equipado.xpFormacao, normal.xpFormacao);
  assert.equal(concluirAndarTorreEstrelas(s, 1, 1, vitoria, opts).jaPago, true);
});

test('Calabouço: melhora raridade possível, sem abrir novo tier ou mudar a Mítica de 0,3%', () => {
  assert.equal(sortearRaridadeCalabouco(1, () => .947, false), 'incomum');
  assert.equal(sortearRaridadeCalabouco(1, () => .947, false, .1), 'rara');
  assert.equal(sortearRaridadeCalabouco(13, () => .44, false), 'rara');
  assert.equal(sortearRaridadeCalabouco(13, () => .44, false, .1), 'epica');
  assert.equal(sortearRaridadeCalabouco(13, () => .003, true, .1), 'rara');
  assert.equal(sortearRaridadeCalabouco(13, () => .00299, true, .1), 'mitica');
  assert.notEqual(sortearRaridadeCalabouco(13, () => .00299, false, .1), 'mitica');
  assert.equal(sortearRaridadeInvocacaoReliquia(() => .9971), 'mitica');
  const rng = () => .947;
  const cal = 'forja-rubra';
  const normal = concluirCalaboucoNivel(save(1), cal, 1, vitoria, { agoraMs, batalhaId: 'normal', rng }).premios;
  const s = save(4);
  const equipado = concluirCalaboucoNivel(s, cal, 1, vitoria, { agoraMs, batalhaId: 'equipado', rng }).premios;
  assert.deepEqual(equipado.reliquias.map(r => r.raridade), ['rara']);
  assert.equal(equipado.ouro, normal.ouro);
  assert.equal(equipado.moedas, normal.moedas);
  calaboucosDe(s).todosVivos[`${cal}:1`] = true;
  assert.equal(batalhaRapidaCalabouco(s, cal, 1, { agoraMs, rng }).premios.reliquias[0].raridade, 'rara');
});

test('Mini: bônus não antecipa desbloqueio, mas eleva Incomum e poções Média/Grande', () => {
  assert.deepEqual(chancesPocaoVitoriaMini({ capitulo: 3, tipo: 'normal' }, .1), { pocao_xp_p: 25, pocao_xp_m: 0, pocao_xp_g: 0 });
  assert.equal(sortearPocaoVitoriaMini({capitulo: 4, tipo: 'normal'}, () => .254, .1), 'pocao_xp_m');
  assert.equal(sortearPocaoVitoriaMini({capitulo: 8, tipo: 'normal'}, () => .256, .1), 'pocao_xp_g');
  const jogar = (id, pecas) => {
    const s = save(pecas);
    const fases = campanhaMiniDe(s).fases;
    fases['1-4'] = { vencida: true };
    campanhaMiniDe(s).primeiraVitoriaPagas[id] = true;
    const rolls = [.99, .71];
    return concluirFaseCampanhaMini(s, id, vitoria, { batalhaId: 'mini', agoraMs, rng: () => rolls.shift() ?? .99 })
      .premios.reliquias.filter(x => x.fonte.startsWith('cm:drop')).map(x => x.raridade);
  };
  assert.deepEqual(jogar('1-1', 4), []);
  assert.deepEqual(jogar('1-5', 1), []);
  assert.deepEqual(jogar('1-5', 4), ['incomum']);
});
