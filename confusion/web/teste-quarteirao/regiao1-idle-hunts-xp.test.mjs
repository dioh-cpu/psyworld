import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { FASES_CAMPANHA_POR_ID, concederDropsRepeticaoMini } from './regiao1-campanha-mini-regras.js';
import { concluirCicloHuntIdle, montarConfigBatalhaHuntIdle, obterHuntIdle } from './regiao1-idle-hunts-regras.js';

test('Hunt repete a fase desbloqueada com 70% do XP, sem reduzir ouro, Passe ou sorteio de poção', () => {
  const fase = FASES_CAMPANHA_POR_ID['1-1'], hunt = obterHuntIdle('hunt:1-1:fogo');
  const saveMini = criarEstadoInicial(), saveHunt = criarEstadoInicial();
  const resumo = { venceu: true, shiniesDerrotados: [] };
  const op = { rng: () => 0.02, agoraMs: 1800000000000, batalhaId: 'teste-xp-hunt' };
  const mini = concederDropsRepeticaoMini(saveMini, fase, resumo, op);
  const idle = concluirCicloHuntIdle(saveHunt, hunt, resumo, op);
  assert.equal(idle.ok, true);
  for (const k of ['xpFormacao', 'xpDomador']) assert.equal(idle.premios[k], Math.round(mini.premios[k] * .70), k);
  for (const k of ['ouro', 'xpPasse', 'pocoes', 'doces', 'ovos']) assert.deepEqual(idle.premios[k], mini.premios[k], k);
  const config = montarConfigBatalhaHuntIdle(hunt, { aliados: [], save: saveHunt });
  assert.equal(config.xpFuga, true);
  assert.equal(config.xpFugaMultiplicador, .70);
  const antes = JSON.stringify(saveHunt);
  assert.equal(concluirCicloHuntIdle(saveHunt, hunt, resumo, op).jaPago, true);
  assert.equal(JSON.stringify(saveHunt), antes);
});
