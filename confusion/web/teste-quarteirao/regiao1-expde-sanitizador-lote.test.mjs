import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from './regiao1-exp-regras.js';
import { CALABOUCO } from './regiao1-exp-dados.js';

// Lote expde-sanitizador (N305, N306, N310, N320, N321): o sanitizador expDe
// precisa validar os sub-campos de idle.exp como objetos/mapas/números —
// string corrompida não pode sobreviver ao spread nem ao `|| {}`.
const novo = (quests = {}) => ({ quests, desbloqueios: {}, recompensas: { gold: 0, diamantes: 0 }, idle: { equipe: [{ especie: 'Noctarn', nivel: 20, xp: 0, raridade: 3, forma: 'natural', uid: 'o0' }] } });
const novoCalabouco = (quests = { q_boss_e: 'concluida' }) => {
  const s = novo(quests);
  s.idle.equipe = [
    { especie: 'Noctarn', nivel: 12, xp: 0, raridade: 3, forma: 'natural', uid: 'o0' },
    { especie: 'Brotavel', nivel: 12, xp: 0, raridade: 2, forma: 'natural', uid: 'o1' },
  ];
  return s;
};

test('N305: concedidos string não quebra concederTickets; volta a {} e paga os tickets da Mini', () => {
  const s = novo();
  s.idle.campanhaMini = { capitulosConcluidos: { 1: true } };
  s.idle.exp = { concedidos: 'x' };
  assert.deepEqual(R.expDe(s).concedidos, {});
  assert.equal(R.concederTickets(s), 2);
  assert.equal(R.expDe(s).tickets, 2);
  assert.equal(R.concederTickets(s), 0); // idempotente
});

test('N306: guilda.contratos string não quebra aceitarContrato nem abre a Guilda falsamente', () => {
  const s = novo();
  s.idle.exp = { guilda: { contratos: 'x' } };
  assert.deepEqual(R.expDe(s).guilda.contratos, {});
  assert.equal(R.aberto(s, 'guilda'), false);
  assert.ok(R.aceitarContrato(s, 'g1').ok);
  assert.equal(R.expDe(s).guilda.contratos.g1, 'ativo');
});

test('N306: guilda.diarios.status string não quebra aceitar contrato diário', () => {
  const s = novo();
  const dA = new Date(2026, 10, 26, 23, 50, 0);
  s.idle.exp = { guilda: { contratos: { g1: 'entregue', g2: 'entregue', g3: 'entregue' }, diarios: { data: R.chaveDataLocal(dA), status: 'x' } } };
  assert.deepEqual(R.expDe(s).guilda.diarios.status, {});
  assert.ok(R.aceitarContrato(s, 'd1', dA).ok);
  assert.equal(R.expDe(s).guilda.diarios.status.d1, 'ativo');
});

test('N310: crise string volta ao default e o surto começa sem lançar', () => {
  const s = novo();
  s.idle.exp = { crise: 'x' };
  const c = R.criseDe(s);
  assert.equal(c.estado, 'saudavel');
  assert.deepEqual(c.historico, ['saudavel']);
  assert.ok(R.acaoCrise(s, 'surto').ok);
  assert.equal(R.criseDe(s).estado, 'contaminada');
});

test('N310: sub-campos da crise corrompidos voltam a tipos válidos e a transição funciona', () => {
  const s = novo();
  s.idle.exp = { crise: { estado: 'contaminada', historico: 'x', tonicosDados: '2', servicoEm: 'x', zumbis: '3' } };
  const c = R.criseDe(s);
  assert.ok(Array.isArray(c.historico));
  assert.equal(c.tonicosDados, 2);
  assert.equal(c.servicoEm, 0);
  assert.equal(c.zumbis, 3);
  assert.ok(R.acaoCrise(s, 'aguardar').ok);
  assert.equal(R.criseDe(s).estado, 'tomada');
});

test('N310: servico com servicoEm/tonicosDados string não concatena nem libera antes da hora', () => {
  const s = novo();
  const agora = Date.now();
  s.idle.exp = { crise: { estado: 'reconstruida', historico: ['reconstruida'], servicoEm: 'x', tonicosDados: '2', zumbis: 0 } };
  assert.ok(R.acaoCrise(s, 'servico', Math.random, agora).ok);
  assert.equal(R.criseDe(s).tonicosDados, 3);
  assert.equal(typeof R.criseDe(s).tonicosDados, 'number');
});

test('N320: hv string volta a {} e a aba Herói × Vilão abre sem lançar', () => {
  const s = novo();
  s.idle.exp = { hv: 'x' };
  assert.deepEqual(R.expDe(s).hv, {});
  const h = R.hvDe(s, 'cap1');
  assert.equal(h.atual, 1);
  assert.deepEqual(h.feitas, {});
  assert.equal(R.estadoMissao(s, 'cap1', 1), 'atual');
});

test('N320: entrada de capítulo hv string volta ao default sem lançar ao concluir', () => {
  const s = novo();
  s.idle.exp = { hv: { cap1: 'x' } };
  assert.equal(R.hvDe(s, 'cap1').atual, 1);
  assert.equal(R.estadoMissao(s, 'cap1', 1), 'atual');
  assert.ok(R.concluirMissaoHV(s, 'cap1', 1).ok);
});

test('N321: calabouco.run string não trava o Calabouço; vira null', () => {
  const s = novo();
  s.idle.exp = { calabouco: { run: 'x' } };
  assert.equal(R.expDe(s).calabouco.run, null);
  assert.deepEqual(R.avancarSala(s), { ok: false, motivo: 'Sem expedição ativa.' });
  assert.deepEqual(R.usarItemCalabouco(s, 'racao'), { ok: false, motivo: 'Sem expedição ativa.' });
});

test('N321: calabouco.feitos string soma como número, sem concatenar', () => {
  const s = novoCalabouco();
  s.idle.exp = { calabouco: { run: null, feitos: '3' } };
  assert.equal(R.expDe(s).calabouco.feitos, 3);
  assert.ok(R.iniciarCalabouco(s).ok);
  const run = R.expDe(s).calabouco.run;
  R.encerrarCalabouco(s, run, 'concluido');
  assert.equal(R.expDe(s).calabouco.feitos, 4);
});

test('N321: run.ganhos string não lança em somar ao vencer a luta', () => {
  const s = novoCalabouco();
  assert.ok(R.iniciarCalabouco(s).ok);
  const run = R.expDe(s).calabouco.run;
  run.ganhos = 'x';
  assert.equal(R.avancarSala(s).emBatalha, true);
  assert.ok(R.resolverLutaCalabouco(s, { vitoria: true, hpFinal: 0.5 }).ok);
  assert.equal(run.ganhos.gold, CALABOUCO.recompensas.luta.gold);
});

test('N321: run.log string não lança ao sair do Calabouço', () => {
  const s = novoCalabouco();
  assert.ok(R.iniciarCalabouco(s).ok);
  const run = R.expDe(s).calabouco.run;
  run.log = 'x';
  const r = R.avancarSala(s, Math.random, 'sair');
  assert.ok(r.ok);
  assert.equal(r.run.resultado, 'saiu');
});

test('N321: run.vida string não lança ao usar Ração reforçada', () => {
  const s = novoCalabouco();
  const f = R.fabEstado(s);
  assert.ok(R.iniciarCalabouco(s).ok);
  const run = R.expDe(s).calabouco.run;
  run.hpMedia = 0.5; run.vida = 'x';
  f.gestao.itens.racao = 1;
  assert.ok(R.usarRacaoCalabouco(s).ok);
  assert.ok(Math.abs(run.vida.o0 - 0.9) < 1e-6);
});

test('N321: run.salasPagas string não lança ao vencer a luta da sala 2', () => {
  const s = novoCalabouco();
  assert.ok(R.iniciarCalabouco(s).ok);
  const run = R.expDe(s).calabouco.run;
  assert.equal(R.avancarSala(s).emBatalha, true); // sala 0 (luta)
  assert.ok(R.resolverLutaCalabouco(s, { vitoria: true, hpFinal: 0.5 }).ok);
  R.avancarSala(s); // sala 1 (corrompida)
  assert.equal(run.sala, 2);
  run.salasPagas = 'x';
  assert.equal(R.avancarSala(s).emBatalha, true); // sala 2 (luta)
  assert.ok(R.resolverLutaCalabouco(s, { vitoria: true, hpFinal: 0.5 }).ok);
  assert.equal(run.sala, 3);
});
