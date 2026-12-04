import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFormarParaFase, pontuarOniricoParaFase } from './regiao1-exp-regras.js';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';

const m = (uid, especie, nivel, tier = 1, extra = {}) => ({ uid, especie, nivel, tier, ...extra });
const fase12 = FASES_CAMPANHA_POR_ID['1-2'];
const treinados = [
  m('ini', 'Sementil', 7), m('tatu', 'Tatuveludo', 6), m('flor', 'Fanalino', 5), m('bras', 'Brasinha', 5),
];
const recemInvocados = [
  m('pena', 'Penacrista', 1, 5, { brilhante: true }),
  m('cervo', 'Cervomusgo', 1, 4),
  m('noct', 'Noctarn', 1, 5),
];

test('Mini 1-2: recém-invocados raros não substituem os quatro Oníricos treinados', () => {
  const save = { idle: { equipe: [...recemInvocados, ...treinados], formacao: ['pena', 'ini', null, null] } };
  const inicial = structuredClone(save);
  const simulacao = autoFormarParaFase(save, fase12, { aplicar: false });
  assert.deepEqual(save, inicial, 'a prévia respeita a formação manual até acionar Auto Formar');
  assert.deepEqual(new Set(simulacao.formacao), new Set(treinados.map(x => x.uid)));
  assert.deepEqual(autoFormarParaFase(save, fase12).formacao, simulacao.formacao);
  assert.deepEqual(save.idle.equipe, inicial.idle.equipe, 'reserva e coleção intactas');
});

test('elenco curto continua elegível; prioriza o nível mais próximo das ondas', () => {
  const equipe = [...recemInvocados, m('nivel3', 'Fanalino', 3), m('nivel6', 'Tatuveludo', 6)];
  const r = autoFormarParaFase({ idle: { equipe } }, fase12);
  assert.deepEqual(r.formacao.slice(0, 2), ['nivel6', 'nivel3']);
  assert.equal(r.formacao.filter(Boolean).length, 4);
  assert.equal(new Set(r.formacao).size, 4);
});

test('sem nível de inimigo, raridade ajuda sem valer mais do que treino básico', () => {
  const raro = pontuarOniricoParaFase(m('pen', 'Penacrista', 1, 5));
  const inicial = pontuarOniricoParaFase(m('ini', 'Sementil', 6));
  assert.ok(inicial.score > raro.score);
});
