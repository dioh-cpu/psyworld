import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './regiao1-exp-regras.js';
import { DIAMANTES_CODEX_POR_TIER } from './regiao1-codex-bonus.js';
import { FAB } from './regiao1-exp-dados.js';

// Lote sanitizador exp (N205, N292, N323, N380, N397): o sanitizador expDe
// precisa validar idle.exp.tickets como número e idle.exp.gratis como mapa
// {saldo, dia}; o banner precisa pagar os diamantes do Codex pelo controle
// codexDiamantesPagos (não por obtido/capturas); a patrulha precisa creditar
// fibra/cristal sem o gate silencioso da Guilda; e fabEstado precisa validar
// os materiais da Fazenda como números — valor corrompido não pode sobreviver
// ao spread nem concatenar em +=.
const novo = (quests = {}) => ({ quests, desbloqueios: {}, recompensas: { gold: 0, diamantes: 0 }, idle: { equipe: [{ especie: 'Noctarn', nivel: 20, xp: 0, raridade: 3, forma: 'natural', uid: 'o0' }] } });
const guildaAberta = (s) => { s.idle.campanhaMini = { fases: { '1-1': { vencida: true } } }; return s; };
const semGratis = { saldo: 0, dia: 999999 }; // dia futuro: sem recarga, saldo 0
const rngMeio = () => 0.5; // sorteio determinístico: raridade comum, mesmo índice do pool

test('N397: expDe valida tickets como número inteiro >= 0; string numérica é coagida; válido passa intacto', () => {
  assert.equal(R.expDe(Object.assign(novo(), { idle: { equipe: [], exp: { tickets: 'x' } } })).tickets, 0);
  assert.equal(R.expDe(Object.assign(novo(), { idle: { equipe: [], exp: { tickets: '10' } } })).tickets, 10);
  assert.equal(R.expDe(Object.assign(novo(), { idle: { equipe: [], exp: { tickets: -3 } } })).tickets, 0);
  assert.equal(R.expDe(Object.assign(novo(), { idle: { equipe: [], exp: { tickets: 7 } } })).tickets, 7);
});

test('N267: expDe valida ticketsSemanais como número inteiro >= 0; crédito soma sem concatenar', () => {
  const credito = (v) => { const s = novo(); s.idle.exp = { ticketsSemanais: v }; const e = R.expDe(s); e.ticketsSemanais = (e.ticketsSemanais || 0) + 1; return e.ticketsSemanais; };
  assert.equal(credito('5'), 6);
  assert.equal(credito('x'), 1);
  assert.equal(credito(-3), 1);
  assert.equal(credito(7), 8);
  // Sem a carteira no save, expDe não inventa o campo.
  assert.equal('ticketsSemanais' in R.expDe(novo()), false);
});

test('N397: com tickets corrompido e grátis esgotado, invocar e invocarMultiplo recusam em vez de dar invocações grátis permanentes', () => {
  const s = novo();
  s.idle.exp = { tickets: 'lixo', gratis: { ...semGratis } };
  assert.deepEqual(R.invocar(s, rngMeio, Date.now()), { ok: false, motivo: 'Sem invocações grátis nem tickets. Amanhã chegam mais 10 grátis.' });
  assert.equal(typeof s.idle.exp.tickets, 'number');
  assert.equal(s.idle.exp.tickets, 0);

  const s2 = novo();
  s2.idle.exp = { tickets: 'lixo', gratis: { ...semGratis } };
  assert.equal(R.invocarMultiplo(s2, 10, rngMeio).ok, false);
  assert.equal(s2.idle.exp.tickets, 0);
});

test('N397: concederTickets soma sobre tickets corrompido sem destruir os tickets de história', () => {
  const s = novo();
  s.idle.campanhaMini = { capitulosConcluidos: { 1: true } };
  s.idle.exp = { tickets: 'x' };
  assert.equal(R.concederTickets(s), 2);
  assert.equal(R.expDe(s).tickets, 2);
  assert.equal(typeof R.expDe(s).tickets, 'number');
  assert.equal(R.concederTickets(s), 0); // idempotente
});

test('N323: expDe descarta gratis não-objeto; válido passa intacto', () => {
  const s = novo();
  s.idle.exp = { gratis: 'x' };
  assert.equal('gratis' in R.expDe(s), false);
  const s2 = novo();
  s2.idle.exp = { gratis: 42 };
  assert.equal('gratis' in R.expDe(s2), false);
  const s3 = novo();
  s3.idle.exp = { gratis: { saldo: 3, dia: 0 } };
  assert.deepEqual(R.expDe(s3).gratis, { saldo: 3, dia: 0 });
});

test('N323: com gratis corrompido, invocacoesGratisDe recria o default e invocar não lança', () => {
  const s = novo();
  s.idle.exp = { gratis: 'x' };
  assert.doesNotThrow(() => R.invocacoesGratisDe(s));
  assert.equal(R.invocacoesGratisDe(s).saldo, 10);
  const s2 = novo();
  s2.idle.exp = { gratis: 42, tickets: 0 };
  assert.doesNotThrow(() => R.invocar(s2, rngMeio, Date.now()));
  assert.equal(R.invocar(s2, rngMeio, Date.now()).ok, true);
});

test('N292: espécie obtida primeiro por fluxo não-pagador (ovo) paga os diamantes do Codex quando vem do banner', () => {
  const s = novo();
  s.idle.codex = { especies: {} };
  for (const p of R.poolBanner()) s.idle.codex.especies[p.especie] = { obtido: true, capturas: 1 };
  s.idle.exp = { tickets: 5, gratis: { ...semGratis } };
  const antes = s.recompensas.diamantes;
  const r = R.invocar(s, rngMeio, Date.now());
  assert.equal(r.ok, true);
  assert.equal(r.codexDiamantes, DIAMANTES_CODEX_POR_TIER[r.tier]);
  assert.equal(s.recompensas.diamantes - antes, DIAMANTES_CODEX_POR_TIER[r.tier]);
});

test('N292: o banner paga uma só vez por espécie; o controle é codexDiamantesPagos', () => {
  const s = novo();
  s.idle.exp = { tickets: 5, gratis: { ...semGratis } };
  const r1 = R.invocar(s, rngMeio, Date.now());
  assert.equal(r1.ok, true);
  assert.equal(r1.codexDiamantes, DIAMANTES_CODEX_POR_TIER[r1.tier]);
  // Mesmo rng: mesma raridade, mesmo índice do pool — a mesma espécie sai de novo.
  const r2 = R.invocar(s, rngMeio, Date.now());
  assert.equal(r2.ok, true);
  assert.equal(r2.especie, r1.especie);
  assert.equal(r2.codexDiamantes, 0);

  // Controle: espécie já em codexDiamantesPagos não paga de novo (passava antes também).
  const s2 = novo();
  s2.idle.codexDiamantesPagos = {};
  for (const p of R.poolBanner()) s2.idle.codexDiamantesPagos[p.especie] = true;
  s2.idle.exp = { tickets: 5, gratis: { ...semGratis } };
  assert.equal(R.invocar(s2, rngMeio, Date.now()).codexDiamantes, 0);
});

test('N205: abates da patrulha creditam fibra/cristal mesmo antes da Guilda abrir', () => {
  const s = novo();
  assert.equal(R.aberto(s, 'guilda'), false);
  R.expDe(s);
  assert.deepEqual(R.creditarMateriaisPatrulha(s), {});
  assert.deepEqual(R.creditarMateriaisPatrulha(s), { fibra: 1 });
  assert.equal(s.idle.exp.fab.materiais.fibra, 1);
  assert.deepEqual(R.creditarMateriaisPatrulha(s), {});
  assert.deepEqual(R.creditarMateriaisPatrulha(s), { fibra: 1, cristal: 1 });
  assert.equal(s.idle.exp.fab.materiais.fibra, 2);
  assert.equal(s.idle.exp.fab.materiais.cristal, 1);
});

test('N205: com a Guilda aberta, a patrulha continua creditando igual (controle)', () => {
  const s = guildaAberta(novo());
  assert.equal(R.aberto(s, 'guilda'), true);
  R.creditarMateriaisPatrulha(s);
  assert.deepEqual(R.creditarMateriaisPatrulha(s), { fibra: 1 });
  assert.equal(s.idle.exp.fab.materiais.fibra, 1);
});

test('N380: fabEstado valida os materiais da Fazenda como números inteiros >= 0', () => {
  const fabCom = (materiais) => {
    const s = novo();
    s.idle.exp = { fab: { materiais, estruturas: {}, trabalho: {}, profissoes: {} } };
    return R.fabEstado(s).materiais;
  };
  assert.equal(fabCom({ fibra: 'abc', cristal: 0, leite: 0, mel: 0, ovos: 0 }).fibra, 0);
  assert.equal(fabCom({ fibra: '5', cristal: 0, leite: 0, mel: 0, ovos: 0 }).fibra, 5);
  assert.equal(fabCom({ fibra: 0, cristal: -2, leite: 0, mel: 0, ovos: 0 }).cristal, 0);
  assert.deepEqual(
    fabCom({ fibra: 3, cristal: 2, leite: 1, mel: 0, ovos: 4 }),
    { fibra: 3, cristal: 2, leite: 1, mel: 0, ovos: 4 },
  );
});

test('N380: material corrompido soma como número na patrulha em vez de concatenar', () => {
  const s = guildaAberta(novo());
  s.idle.exp = { fab: { materiais: { ...FAB.inicial, fibra: 'abc' }, estruturas: {}, trabalho: {}, profissoes: {} } };
  R.creditarMateriaisPatrulha(s);
  R.creditarMateriaisPatrulha(s);
  assert.equal(s.idle.exp.fab.materiais.fibra, 1);
  assert.equal(typeof s.idle.exp.fab.materiais.fibra, 'number');
});

test('N380: material corrompido não envenena o estoque com NaN ao gastar na Crise', () => {
  const s = novo();
  s.recompensas.gold = 500;
  s.idle.exp = {
    crise: { estado: 'purificada', zumbis: 0, historico: ['purificada'], servicoEm: 0, tonicosDados: 0 },
    fab: { materiais: { ...FAB.inicial, fibra: 'abc', cristal: 10 }, estruturas: {}, trabalho: {}, profissoes: {} },
  };
  const r = R.acaoCrise(s, 'reconstruir');
  assert.equal(r.ok, false); // sem fibra válida, a reconstrução é recusada
  assert.equal(s.idle.exp.fab.materiais.fibra, 0);
  assert.ok(Number.isFinite(s.idle.exp.fab.materiais.fibra));
  assert.equal(s.idle.exp.fab.materiais.cristal, 10);
});
