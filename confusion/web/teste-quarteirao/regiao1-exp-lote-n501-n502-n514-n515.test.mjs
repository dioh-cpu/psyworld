import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './regiao1-exp-regras.js';
import { hwDe } from './regiao1-halloween-regras.js';
import { FAB } from './regiao1-exp-dados.js';

// Lote exp (N501, N502, N514, N515): concluirMissaoHV e encerrarCalabouco
// precisam creditar ANTES de marcar (feita/pago) — falha no meio do crédito
// não pode perder o prêmio único; invocar não pode debitar o ticket antes
// de sortear (sortearPermanente pode lançar); expDe precisa validar o
// `atual` de cada entrada hv (ausente/corrompido trava o capítulo).
const novo = (quests = {}) => ({ quests, desbloqueios: {}, recompensas: { gold: 0, diamantes: 0 }, idle: { equipe: [{ especie: 'Noctarn', nivel: 20, xp: 0, raridade: 3, forma: 'natural', uid: 'o0' }] } });
const semGratis = { saldo: 0, dia: 999999 }; // dia futuro: sem recarga, saldo 0
const rngMeio = () => 0.5; // sorteio determinístico: raridade comum, mesmo índice do pool
const fabCom = (materiais, itens = {}) => ({ materiais: { ...FAB.inicial, ...materiais }, estruturas: {}, trabalho: {}, profissoes: {}, gestao: { itens: { ...itens }, obras: [], producao: {}, fabricacao: [], log: [], seq: 0, ts: Date.now() } });

test('N501: concluirMissaoHV com recompensas corrompida não lança, credita e marca', () => {
  const s = novo(); s.recompensas = 'x';
  let r;
  assert.doesNotThrow(() => { r = R.concluirMissaoHV(s, 'cap1', 1); });
  assert.equal(r.ok, true);
  assert.equal(s.recompensas.gold, 60);
  assert.equal(s.recompensas.diamantes, 3);
  assert.equal(R.hvDe(s).feitas[1], true);
  assert.equal(R.hvDe(s).atual, 2);
  assert.equal(hwDe(s).pocoes.pocao_xp_p, 1);
});

test('N501: concluirMissaoHV com hw.pocoes corrompida não lança e entrega a poção', () => {
  const s = novo(); s.idle.hw = { pocoes: 'x' };
  let r;
  assert.doesNotThrow(() => { r = R.concluirMissaoHV(s, 'cap1', 1); });
  assert.equal(r.ok, true);
  assert.equal(s.recompensas.gold, 60);
  assert.equal(hwDe(s).pocoes.pocao_xp_p, 1);
  assert.equal(R.hvDe(s).feitas[1], true);
});

test('N501: concluirMissaoHV normal não paga duas vezes no retry', () => {
  const s = novo();
  assert.equal(R.concluirMissaoHV(s, 'cap1', 1).ok, true);
  assert.equal(s.recompensas.gold, 60);
  assert.equal(R.concluirMissaoHV(s, 'cap1', 1).ok, false);
  assert.equal(s.recompensas.gold, 60);
  assert.equal(hwDe(s).pocoes.pocao_xp_p, 1);
});

const runCalabouco = (ganhos = { gold: 100, diamantes: 10, fibra: 2 }) => ({ sala: 0, sanidade: 100, vida: {}, hpMedia: 1, ganhos, salasPagas: {}, luta: null, estado: 'sala', log: [], pago: false, resultado: null });

test('N502: encerrarCalabouco com recompensas corrompida não lança e paga os ganhos', () => {
  const s = novo(); s.recompensas = 'x';
  const run = runCalabouco();
  s.idle.exp = { calabouco: { run, feitos: 0 }, fab: fabCom({ fibra: 0, cristal: 0 }) };
  let out;
  assert.doesNotThrow(() => { out = R.encerrarCalabouco(s, run, 'concluido'); });
  assert.equal(out, run);
  assert.equal(run.pago, true);
  assert.equal(run.pagos.gold, 100);
  assert.equal(run.pagos.diamantes, 10);
  assert.equal(run.pagos.fibra, 2);
  assert.equal(s.recompensas.gold, 100);
  assert.equal(s.recompensas.diamantes, 10);
  assert.equal(s.idle.exp.fab.materiais.fibra, 2);
  assert.equal(R.expDe(s).calabouco.feitos, 1);
});

test('N502: encerrarCalabouco com metade dos ganhos na derrota e sem pagar duas vezes', () => {
  const s = novo();
  const run = runCalabouco();
  s.idle.exp = { calabouco: { run, feitos: 0 }, fab: fabCom({ fibra: 0, cristal: 0 }) };
  R.encerrarCalabouco(s, run, 'derrota');
  assert.equal(run.pago, true);
  assert.equal(s.recompensas.gold, 50);
  assert.equal(s.recompensas.diamantes, 5);
  assert.equal(s.idle.exp.fab.materiais.fibra, 1);
  assert.equal(R.expDe(s).calabouco.feitos, 0);
  const goldDepois = s.recompensas.gold;
  assert.equal(R.encerrarCalabouco(s, run, 'derrota'), run);
  assert.equal(s.recompensas.gold, goldDepois); // retry não paga de novo
});

test('N514+N528: invocar com garantias corrompida NÃO lança mais (expDe normaliza), debita 1 ticket e entrega', () => {
  // N528 — expDe normaliza garantias/pulls na entrada, então a corrupção que
  // o N514 só contornava (sortear antes de debitar) nem chega ao sorteio:
  // sem throw, sem ticket perdido e sem pull engolido.
  const s = novo();
  s.idle.exp = { tickets: 1, gratis: { ...semGratis }, garantias: 'x' };
  let r;
  assert.doesNotThrow(() => { r = R.invocar(s, rngMeio, Date.now()); });
  assert.equal(r.ok, true);
  assert.equal(R.expDe(s).tickets, 0); // debitado uma única vez, depois do sorteio (N514)
  assert.equal(s.idle.equipe.length, 2); // pull entregue
  assert.equal(R.expDe(s).pulls, 1);
  assert.deepEqual(R.expDe(s).garantias, { rara: 1, epica: 1, lendaria: 1 }); // container reparado + 1 pull comum
});

test('N514+N528: invocarMultiplo com garantias corrompida NÃO lança e debita só os pulls entregues', () => {
  const s = novo();
  s.idle.exp = { tickets: 10, gratis: { ...semGratis }, garantias: 'x' };
  let r;
  assert.doesNotThrow(() => { r = R.invocarMultiplo(s, 10, rngMeio); });
  assert.equal(r.ok, true);
  assert.equal(r.qtd, 10);
  assert.equal(R.expDe(s).tickets, 0);
  assert.equal(s.idle.equipe.length, 11);
});

test('N514: invocar normal debita depois do sorteio (controle)', () => {
  const s = novo();
  s.idle.exp = { tickets: 1, gratis: { ...semGratis } };
  const r = R.invocar(s, rngMeio, Date.now());
  assert.equal(r.ok, true);
  assert.equal(R.expDe(s).tickets, 0);
  assert.equal(s.idle.equipe.length, 2);
});

test('N515: hv sem atual volta a 1 e a missão 1 fica jogável', () => {
  const s = novo();
  s.idle.exp = { hv: { cap1: { feitas: {} } } };
  assert.equal(R.hvDe(s).atual, 1);
  assert.equal(R.estadoMissao(s, 'cap1', 1), 'atual');
  assert.equal(R.concluirMissaoHV(s, 'cap1', 1).ok, true);
});

test('N515: atual string numérica é coagida e preservada', () => {
  const s = novo();
  s.idle.exp = { hv: { cap1: { atual: '2', feitas: {} } } };
  assert.equal(R.hvDe(s).atual, 2);
  assert.equal(R.estadoMissao(s, 'cap1', 1), 'feita');
  assert.equal(R.estadoMissao(s, 'cap1', 2), 'atual');
  assert.equal(R.concluirMissaoHV(s, 'cap1', 1).ok, false);
});

test('N515: atual fora do intervalo é clamped a [1, missoes+1]', () => {
  const s = novo();
  s.idle.exp = { hv: { cap1: { atual: 99, feitas: {} } } };
  assert.equal(R.hvDe(s).atual, 11); // cap1 tem 10 missões
  const s0 = novo();
  s0.idle.exp = { hv: { cap1: { atual: 0, feitas: {} } } };
  assert.equal(R.hvDe(s0).atual, 1);
  const sX = novo();
  sX.idle.exp = { hv: { cap1: { atual: 'x', feitas: {} } } };
  assert.equal(R.hvDe(sX).atual, 1);
});

test('N515: capítulo desconhecido não lança (só o piso 1)', () => {
  const s = novo();
  s.idle.exp = { hv: { capX: { atual: 'x', feitas: {} } } };
  assert.doesNotThrow(() => R.expDe(s));
  assert.equal(R.hvDe(s, 'capX').atual, 1);
});
