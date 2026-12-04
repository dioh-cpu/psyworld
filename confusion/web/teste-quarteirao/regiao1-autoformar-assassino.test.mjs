import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFormarParaFase } from './regiao1-exp-regras.js';
import { avaliarEstrelasFase, FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';
import { atributosPreviaMini, avisoComposicaoPreviaMini, equipeDaPreviaMini } from './regiao1-campanha-mini-equipe.js';

const fase = FASES_CAMPANHA_POR_ID['1-5'];
const base = ['Brasinha','Gotalume','Sementil','Penacrista'].map((especie,i) => ({ uid:`a${i}`, especie,nivel:15,tier:4 }));
const criarSave = (...extras) => ({idle:{equipe:[...base,...extras],formacao:base.map(m=>m.uid)}});
const aviso = (s) => avisoComposicaoPreviaMini(fase, equipeDaPreviaMini(s), s.idle.equipe);

test('Mini 1-5 inclui um Assassino da reserva e a própria arena reconhece a classe', () => {
  assert.deepEqual([fase.condicaoEstrela3.valor, fase.condicaoEstrela3.minimo], ['assassino', 1]);
  const s = criarSave({uid:'res', especie:'Vesprata', nivel:4});
  assert.match(aviso(s), /Auto formar inclui/);
  const r = autoFormarParaFase(s, fase);
  assert.ok(r.formacao.includes('res'));
  assert.equal(r.objetivoPendente, undefined);
  assert.equal(aviso(s), '');
  const aliados = atributosPreviaMini(s, equipeDaPreviaMini(s));
  assert.equal(aliados.filter(u => u.classe === 'assassino').length, 1);
  assert.equal(avaliarEstrelasFase(fase, { fim:'vitoria', aliados }).estrela3, true);
});

test('Mini 1-5 sem Assassino explica a limitação, sem impedir luta nem conceder a estrela', () => {
  const s = criarSave();
  assert.match(aviso(s), /0 de 1.*Assassino.*pode lutar/);
  const r = autoFormarParaFase(s, fase);
  assert.match(r.objetivoPendente.mensagem, /Assassino.*0 de 1/);
  const aliados = atributosPreviaMini(s, equipeDaPreviaMini(s));
  assert.ok(aliados.every(u => u.classe !== 'assassino'));
  assert.equal(avaliarEstrelasFase(fase, { fim:'vitoria', aliados }).estrela3, false);
});
