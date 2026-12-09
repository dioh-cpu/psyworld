import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { invocarMultiplo, invocarPremioTutorial11, expDe } from './regiao1-exp-regras.js';
import { iniciarTutorialInterativo, definirVitoriaTutorial11 } from './regiao1-tutorial-interativo.js';
import { membroResultadoPermanente, renderResultadoPermanente, totalDiamantesCodex } from './regiao1-invocacao-resultado-ui.js';

test('Permanente ×10: cada resultado aponta para o seu UID, mesmo nas duplicatas', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const antes = expDe(save).pulls;
  const r = invocarMultiplo(save, 10, () => .01);
  assert.equal(r.resultados.length, 10);
  assert.equal(expDe(save).pulls, antes + 10);
  assert.equal(new Set(r.resultados.map(x => x.uid)).size, 10);
  assert.ok(new Set(r.resultados.map(x => x.especie)).size < 10, 'o teste tem espécies duplicadas');
  assert.deepEqual(r.resultados.map(x => membroResultadoPermanente(save, x.uid).especie), r.resultados.map(x => x.especie));
  const renderer = (ativo = null) => renderResultadoPermanente({ save, lote:r.resultados, ativo, arteCarta: () => '', arteIndividuo: () => '' });
  assert.equal((renderer().match(/data-inv-resultado-uid="/g) || []).length, 10);
  const a = r.resultados[0];
  const b = r.resultados.slice(1).find(x => x.especie === a.especie);
  const unidade = membroResultadoPermanente(save, b.uid);
  unidade.nivel = 19;
  const previo = JSON.stringify(save);
  assert.match(renderer(a.uid), new RegExp(`data-inv-ficha-uid="${a.uid}"`));
  assert.match(renderer(a.uid), /Nível 1 ·/);
  const fichaB = renderer(b.uid);
  assert.match(fichaB, new RegExp(`data-inv-ficha-uid="${b.uid}"`));
  assert.match(fichaB, /Nível 19 ·/);
  for (const stat of ['HP','ATQ','DEF','VEL','Habilidades']) assert.ok(fichaB.includes(stat));
  assert.equal(JSON.stringify(save), previo);
  assert.match(renderer(), /Resultado \(10\)/);
  assert.match(renderer(), /molduras-tier\/t1\.svg/);
  assert.match(renderer(), /molduras-tier\/t3\.svg/);
});

test('Lote do tutorial usa o mesmo vínculo de UID sem gastar os tickets', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const tickets = expDe(save).tickets;
  iniciarTutorialInterativo(save);
  save.idle.campanhaMini.fases['1-1'] = { vencida: true };
  definirVitoriaTutorial11(save, '1-1');
  const r = invocarPremioTutorial11(save, () => .02);
  assert.equal(r.resultados.length, 10);
  assert.ok(r.resultados.every(x => membroResultadoPermanente(save,x.uid)));
  assert.equal(expDe(save).tickets, tickets);
});

test('N244: recibo do Permanente mostra apenas os diamantes creditados pelo Códex', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const antes = save.recompensas.diamantes;
  const { resultados: lote } = invocarMultiplo(save, 10, () => .01);
  const valor = totalDiamantesCodex(lote);
  assert.equal(valor, save.recompensas.diamantes - antes);
  assert.ok(valor > 0);
  const render = lote => renderResultadoPermanente({ save, lote, arteCarta: () => '' });
  assert.ok(render(lote).includes('+' + valor.toLocaleString('pt-BR') + ' diamantes do Códex'));
  assert.doesNotMatch(render(lote.map(item => ({ ...item, codexDiamantes: 0 }))), /diamantes do Códex/);
});
