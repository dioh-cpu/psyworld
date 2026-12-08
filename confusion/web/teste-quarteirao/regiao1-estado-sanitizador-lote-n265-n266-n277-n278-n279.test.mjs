import test from 'node:test';
import assert from 'node:assert/strict';
import { desserializarEstado, sanitizarIdleProgressao } from './regiao1-estado.js';
import {
  avancarDiaria, infoReputacaoDiaria, registrarLogIdle, pontosDomadorDisponiveis, garantirEstadoIdle, criarEstadoIdle,
} from './regiao1-idle.js';
import { multiplicadorOuroDomador, multiplicadorXpDomador, migrarProgressaoOniricos } from './regiao1-progressao.js';
import { expDe, formacaoDe } from './regiao1-exp-regras.js';
import { migrarHW } from './regiao1-halloween-regras.js';

// Lote sanitizador (N265, N266, N277, N278, N279): o sanitizador precisa validar
// os containers idle.diarias, idle.jogador.atributos, idle.logs, idle.exp e
// idle.equipe — valor corrompido não pode sobreviver ao load e travar o jogo.
const HOJE = Math.floor(Date.now() / 86400000);
const diariaValida = (sobre = {}) => ({
  id: 'dm_abates_15', titulo: 'Derrotar 15 Oníricos selvagens', tipo: 'abates', meta: 15,
  painel: 'idle', acaoRotulo: 'Escolher área Idle', progresso: 7, resgatada: false, ...sobre,
});
const diariasValidas = (sobre = {}) => ({
  dia: HOJE, modelo: 'reputacao', marcosResgatados: {}, itens: [diariaValida()], ...sobre,
});
const saveComIdle = (idle) => desserializarEstado(JSON.stringify({ mapaAtual: 'C0', idle }));

test('N265: diarias.itens corrompido vira [] com dia 0; diarias não-objeto vira o default do dia', () => {
  assert.deepEqual(
    sanitizarIdleProgressao({ diarias: { dia: HOJE, modelo: 'reputacao', marcosResgatados: {}, itens: 'corrompido' } }).diarias,
    { dia: HOJE, modelo: 'reputacao', marcosResgatados: {}, itens: [] },
  );
  assert.deepEqual(
    sanitizarIdleProgressao({ diarias: 'corrompido' }).diarias,
    { dia: 0, modelo: 'reputacao', marcosResgatados: {}, itens: [] },
  );
  assert.deepEqual(
    sanitizarIdleProgressao({ diarias: { dia: 'x', modelo: 5, marcosResgatados: 'x', itens: [null, 'x', diariaValida({ meta: '15', progresso: '7', resgatada: 'sim' })] } }).diarias,
    {
      dia: 0, marcosResgatados: {},
      itens: [{ id: 'dm_abates_15', titulo: 'Derrotar 15 Oníricos selvagens', tipo: 'abates', meta: 15, painel: 'idle', acaoRotulo: 'Escolher área Idle', progresso: 7, resgatada: false }],
    },
  );
});

test('N265: diária legada sem modelo NÃO é carimbada como reputacao — a migração dm_capturas_3 → dm_batalhas_3 continua valendo', () => {
  const rec = saveComIdle({
    diarias: {
      dia: HOJE, rerollsRestantes: 3,
      itens: [{ id: 'dm_capturas_3', titulo: 'Capturar 3 Oníricos', tipo: 'capturas', meta: 3, progresso: 0, resgatada: false }],
    },
  });
  const idle = garantirEstadoIdle({ recompensas: { xp: 0, gold: 0, diamantes: 0 }, idle: rec.idle }, Date.now());
  assert.equal(idle.diarias.itens[0].id, 'dm_batalhas_3');
  assert.equal(idle.diarias.itens[0].tipo, 'batalhas');
});

test('N265: após o load, infoReputacaoDiaria e avancarDiaria não lançam com itens corrompido', () => {
  const rec = saveComIdle({ diarias: { dia: HOJE, modelo: 'reputacao', marcosResgatados: {}, itens: 'corrompido' } });
  const info = infoReputacaoDiaria(rec.idle);
  assert.equal(info.pontos, 0);
  assert.equal(avancarDiaria(rec.idle, 'abates', 1), false);
  const rec2 = saveComIdle({ diarias: { dia: HOJE, modelo: 'reputacao', marcosResgatados: {}, itens: [null, diariaValida()] } });
  assert.equal(avancarDiaria(rec2.idle, 'abates', 1), true);
  assert.equal(rec2.idle.diarias.itens[0].progresso, 8);
});

test('N265: diárias válidas passam intactas pelo sanitizador', () => {
  const d = diariasValidas({ marcosResgatados: { 20: true } });
  assert.deepEqual(sanitizarIdleProgressao({ diarias: d }).diarias, d);
});

test('N266: atributos não-numéricos viram 0; bloco não-objeto zera tudo; válido passa intacto', () => {
  assert.deepEqual(
    sanitizarIdleProgressao({ jogador: { xp: 0, atributos: { for: '5', vit: 2, men: {}, vin: -3, sor: {} } } }).jogador.atributos,
    { for: 5, vit: 2, men: 0, vin: 0, sor: 0 },
  );
  assert.deepEqual(
    sanitizarIdleProgressao({ jogador: { xp: 0, atributos: 'x' } }).jogador.atributos,
    { for: 0, vit: 0, men: 0, vin: 0, sor: 0 },
  );
  assert.deepEqual(
    sanitizarIdleProgressao({ jogador: { xp: 0, atributos: { for: 1, vit: 0, men: 0, vin: 0, sor: 3 } } }).jogador.atributos,
    { for: 1, vit: 0, men: 0, vin: 0, sor: 3 },
  );
});

test('N266: após o load, multiplicadores são finitos e os pontos de Domador não são NaN', () => {
  const rec = saveComIdle({ jogador: { xp: 0, hp: 120, sanidade: 100, abatesTotais: 0, capturasTotais: 0, atributos: { for: 0, vit: 0, men: 0, vin: {}, sor: {} } } });
  assert.equal(multiplicadorOuroDomador(rec.idle.jogador), 1);
  assert.equal(multiplicadorXpDomador(rec.idle.jogador), 1);
  const pontos = pontosDomadorDisponiveis({ recompensas: { xp: 0 }, idle: rec.idle });
  assert.ok(Number.isFinite(pontos));
  assert.equal(pontos, 0);
});

test('N277: logs não-array vira []; entradas não-objeto são descartadas; ausente vira []', () => {
  assert.deepEqual(sanitizarIdleProgressao({ logs: 'corrompido' }).logs, []);
  assert.deepEqual(sanitizarIdleProgressao({ logs: 42 }).logs, []);
  const entrada = { ts: 1, tipo: 'farm', texto: 'ok' };
  assert.deepEqual(sanitizarIdleProgressao({ logs: [entrada, null, 'x'] }).logs, [entrada]);
  assert.deepEqual(sanitizarIdleProgressao({}).logs, []);
});

test('N277: após o load, registrarLogIdle não lança e o log é registrado', () => {
  const rec = saveComIdle({ logs: 'corrompido' });
  registrarLogIdle(rec.idle, 'teste');
  assert.equal(rec.idle.logs.length, 1);
  assert.equal(rec.idle.logs[0].texto, 'teste');
});

test('N278: exp string vira {} no load e expDe não lança com exp corrompido', () => {
  assert.deepEqual(saveComIdle({ exp: 'corrompido' }).idle.exp, {});
  assert.deepEqual(saveComIdle({ exp: 42 }).idle.exp, {});
  const e = expDe({ idle: { exp: 'corrompido' } });
  assert.equal(e.tickets, 0);
  assert.deepEqual(e.cacadas, { ativa: null, retorno: null, abates: 0 });
  assert.deepEqual(e.tut, {});
  assert.deepEqual(e.concedidos, {});
});

test('N278: exp válido com ticketsPorBanner passa intacto pelo sanitizador', () => {
  const exp = { tickets: 5, ticketsPorBanner: { semanal: 2, permanente: 1 } };
  const out = sanitizarIdleProgressao({ exp }).exp;
  assert.equal(out.tickets, 5);
  assert.deepEqual(out.ticketsPorBanner, { semanal: 2, permanente: 1 });
});

test('N279: equipe não-array vira []; membros não-objeto são descartados; ausente continua ausente', () => {
  assert.deepEqual(sanitizarIdleProgressao({ equipe: 'corrompido' }).equipe, []);
  assert.deepEqual(sanitizarIdleProgressao({ equipe: 42 }).equipe, []);
  const membro = { especie: 'Penumbrio', nivel: 5, uid: 'ini0' };
  assert.deepEqual(sanitizarIdleProgressao({ equipe: [null, membro, 'x'] }).equipe, [membro]);
  assert.equal('equipe' in sanitizarIdleProgressao({}), false);
});

test('N279: após o load, formação, migrações e boot não lançam com equipe corrompida', () => {
  const rec = saveComIdle({ equipe: 'corrompido' });
  assert.deepEqual(formacaoDe(rec.idle), [null, null, null, null]);
  assert.equal(migrarProgressaoOniricos(rec), false);
  assert.equal(migrarHW(rec), false);
  // Boot completo: idle cheio com a equipe corrompida, via load + garantirEstadoIdle (_pronto)
  const idleCheio = criarEstadoIdle();
  idleCheio.equipe = 'corrompido';
  const recBoot = saveComIdle(idleCheio);
  const boot = garantirEstadoIdle({ recompensas: { xp: 0, gold: 0, diamantes: 0 }, idle: recBoot.idle });
  assert.deepEqual(boot.equipe, []);
  const rec2 = saveComIdle({ equipe: [null, { especie: 'Penumbrio', nivel: 5, uid: 'ini0' }] });
  assert.equal(migrarProgressaoOniricos(rec2), true);
  assert.equal(rec2.idle.equipe.length, 1);
});
