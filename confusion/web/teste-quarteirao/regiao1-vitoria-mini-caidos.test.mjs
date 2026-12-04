import test from 'node:test';
import assert from 'node:assert/strict';
import { criarBatalha, criarUnidade, resumoBatalha } from './regiao1-estrategia-regras.js';
import { avaliarEstrelasFase } from './regiao1-campanha-mini-regras.js';
import { renderParticipantesMini } from './regiao1-vitoria-mini-ui.js';

test('resultado identifica o aliado sem HP e mantém a condição de estrela', () => {
  const unidade = (id, especie, lado) => criarUnidade({ id, especie, nivel: 7, lado });
  const aliado = unidade('a0', 'Gotalume', 'a'), caido = unidade('a1', 'Prisminha', 'a');
  const inimigo = unidade('i0', 'Cascalho', 'i');
  const batalha = criarBatalha([aliado, caido], [inimigo], { campanhaMini: true });
  batalha.fim = 'vitoria';
  caido.hp = 0;
  inimigo.hp = 0;
  const resumo = resumoBatalha(batalha);
  assert.equal(resumo.todosVivos, false);
  assert.equal(avaliarEstrelasFase('1-2', resumo).estrela2, false);
  assert.deepEqual(resumo.estatisticas.map(s => [s.id, s.derrotadoNoFim]), [['a0', false], ['a1', true]]);
  const html = renderParticipantesMini({ estatisticas: resumo.estatisticas, venceu: true, esc: String });
  assert.match(html.split('data-rb-participante="a1"')[1], /Prisminha[^]*data-rb-caido/);
  assert.equal(html.match(/data-rb-caido/g)?.length, 1);
  assert.doesNotMatch(html, /data-rb-participante="i0"/);
  caido.hp = 1;
  const revivido = resumoBatalha(batalha);
  assert.equal(avaliarEstrelasFase('1-2', revivido).estrela2, true);
  assert.doesNotMatch(renderParticipantesMini({ estatisticas: revivido.estatisticas, venceu: true, esc: String }), /data-rb-caido/);
});

test('batalha rápida e dados sem estado de HP não presumem queda', () => {
  const sem = [{ id: 'a0', nome: 'Gotalume' }];
  assert.doesNotMatch(renderParticipantesMini({ estatisticas: sem, venceu: true, esc: String }), /data-rb-caido/);
  assert.doesNotMatch(renderParticipantesMini({ estatisticas: [{ ...sem[0], derrotadoNoFim: true }], venceu: true, rapida: true, esc: String }), /data-rb-caido/);
});
