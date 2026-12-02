import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { prepararContaNova, prepararInicialLocal } from './regiao1-conta.js';
import { hwDe, darPocao } from './regiao1-halloween-regras.js';
import { concluirFaseCampanhaMini } from './regiao1-campanha-mini-regras.js';

function novoSave() {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s);
  return s;
}
const qtd = (s) => hwDe(s).pocoes.pocao_xp_p || 0;
const roundtrip = (s) => desserializarEstado(serializarEstado(s));

test('convidado recebe dez pequenas, sem uso automático e sem repetir ao recarregar', () => {
  const s = novoSave();
  assert.equal(qtd(s), 0);
  prepararInicialLocal(s, 'Brasinha');
  assert.equal(qtd(s), 10);
  assert.equal(s.idle.equipe.find(u => u.inicial).nivel, 5);
  const rec = roundtrip(s);
  prepararInicialLocal(rec, 'Brasinha');
  assert.equal(qtd(rec), 10);
});

test('conta nova recebe o kit e a primeira vitória 1-1 continua dando mais uma poção', () => {
  const s = novoSave();
  prepararContaNova(s, { userId: 'qa-novo', inicial: 'Gotalume' });
  assert.equal(qtd(s), 10);
  const fim = { fim: 'vitoria', aliados: [{ hp: 10, classe: 'mago', elemento: 'agua' }] };
  assert.ok(concluirFaseCampanhaMini(s, '1-1', fim, { batalhaId: 'qa-11', rng: () => 0.99 }).venceu);
  assert.equal(qtd(s), 11);
  assert.ok(concluirFaseCampanhaMini(s, '1-1', fim, { batalhaId: 'qa-11', rng: () => 0.99 }).jaPago);
  assert.equal(qtd(s), 11);
});

test('vincular convidado, restaurar conta antiga ou reentrar não dá outro kit', () => {
  const convidado = novoSave();
  prepararInicialLocal(convidado, 'Sementil');
  hwDe(convidado).pocoes.pocao_xp_p = 7;
  prepararContaNova(convidado, { userId: 'qa-vinculado', inicial: 'Sementil' });
  assert.equal(qtd(convidado), 7);

  const antiga = novoSave();
  antiga.conta = { uid: 'qa-antiga' };
  darPocao(antiga, 'pocao_xp_p', 3);
  prepararContaNova(antiga, { userId: 'qa-antiga', inicial: 'Brasinha' });
  assert.equal(qtd(antiga), 3);
  const antigaSemId = novoSave();
  antigaSemId.recompensas.gold = 100;
  prepararContaNova(antigaSemId, { userId: 'qa-migrada', inicial: 'Gotalume' });
  assert.equal(qtd(antigaSemId), 0);
});
