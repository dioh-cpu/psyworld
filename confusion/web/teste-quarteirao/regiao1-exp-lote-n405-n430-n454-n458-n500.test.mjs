import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './regiao1-exp-regras.js';
import { FAB } from './regiao1-exp-dados.js';

// Lote exp (N405, N430, N458, N500): sortearPermanente não pode lançar com
// elemento null em diarias.itens depois de consumir o ticket; entregarContrato
// precisa creditar antes de marcar entregue (e sem save.recompensas); expDe
// precisa validar os sub-campos de exp.gratis (saldo string burla a guarda de
// invocar); comprarPacoteBanner precisa coagir diamantes antes da guarda.
// N454 NÃO reproduziu no HEAD cf9c04e (ver teste ao fim): podeEntregar lê o
// mesmo hw.pocoes do débito e barra antes de qualquer consumo — o teste
// documenta esse comportamento seguro atual.
const novo = (quests = {}) => ({ quests, desbloqueios: {}, recompensas: { gold: 0, diamantes: 0 }, idle: { equipe: [{ especie: 'Noctarn', nivel: 20, xp: 0, raridade: 3, forma: 'natural', uid: 'o0' }] } });
const semGratis = { saldo: 0, dia: 999999 }; // dia futuro: sem recarga, saldo 0
const rngMeio = () => 0.5; // sorteio determinístico: raridade comum, mesmo índice do pool
const fabCom = (materiais, itens = {}) => ({ materiais: { ...FAB.inicial, ...materiais }, estruturas: {}, trabalho: {}, profissoes: {}, gestao: { itens: { ...itens }, obras: [], producao: {}, fabricacao: [], log: [], seq: 0, ts: Date.now() } });
// A recarga do Permanente segue meia-noite UTC (21h em Fortaleza).
// Use duas horas da mesma data local, mas em lados opostos da virada do jogo.
const horariosN458 = [Date.UTC(2026, 11, 9, 23, 59), Date.UTC(2026, 11, 10, 0, 1)];
const hojeOrd = Math.floor(horariosN458[0] / 86400000);
// Data em que o grupo 3 sorteia "Foco para os recrutas" (pocao_xp_p:1, mel:2) como d3.
const dataFoco = (() => {
  for (let d = 1; d <= 31; d++) {
    const data = new Date(2026, 11, d, 12);
    if (R.contratosDiariosDoDia(data)[2]?.pede?.itens?.pocao_xp_p === 1) return data;
  }
  return null;
})();

test('N405: invocar com elemento null em diarias.itens não lança e entrega o Onírico', () => {
  const s = novo();
  s.idle.exp = { tickets: 1, gratis: { ...semGratis } };
  s.idle.diarias = { dia: 1, modelo: 'reputacao', marcosResgatados: {}, itens: [null] };
  let r;
  assert.doesNotThrow(() => { r = R.invocar(s, rngMeio, Date.now()); });
  assert.equal(r.ok, true);
  assert.equal(s.idle.exp.tickets, 0);
  assert.equal(s.idle.equipe.length, 2);
});

test('N405: diária válida ao lado do null avança; o null é ignorado', () => {
  const s = novo();
  s.idle.exp = { tickets: 1, gratis: { ...semGratis } };
  s.idle.diarias = { dia: 1, modelo: 'reputacao', marcosResgatados: {}, itens: [null, { id: 'dm_inv', tipo: 'invocacao', meta: 3, progresso: 1, resgatada: false }] };
  const r = R.invocar(s, rngMeio, Date.now());
  assert.equal(r.ok, true);
  assert.equal(s.idle.diarias.itens[1].progresso, 2);
});

test('N430: entregarContrato g1 sem save.recompensas credita, marca e libera a Fazenda', () => {
  const s = novo();
  delete s.recompensas;
  s.idle.exp = { guilda: { contratos: { g1: 'ativo' }, diarios: null }, fab: fabCom({ fibra: 6 }) };
  let r;
  assert.doesNotThrow(() => { r = R.entregarContrato(s, 'g1'); });
  assert.equal(r.ok, true);
  assert.equal(s.idle.exp.guilda.contratos.g1, 'entregue');
  assert.equal(s.recompensas.gold, 120);
  assert.equal(s.recompensas.diamantes, 5);
  assert.equal(s.idle.exp.fab.materiais.fibra, 0);
  assert.equal(s.desbloqueios.fazenda, true);
  assert.equal(s.idle.exp.fazenda, true);
  assert.deepEqual(R.entregarContrato(s, 'g1'), { ok: false, motivo: 'O contrato precisa estar aceito.' });
});

test('N430: recompensas com gold/diamantes string são coagidas antes do crédito', () => {
  const s = novo();
  s.recompensas = { gold: 'x', diamantes: 'x' };
  s.idle.exp = { guilda: { contratos: { g1: 'ativo' }, diarios: null }, fab: fabCom({ fibra: 6 }) };
  const r = R.entregarContrato(s, 'g1');
  assert.equal(r.ok, true);
  assert.equal(s.recompensas.gold, 120);
  assert.equal(s.recompensas.diamantes, 5);
  assert.equal(typeof s.recompensas.gold, 'number');
});

test('N430: controle — g1 normal com recompensas presentes continua igual', () => {
  const s = novo();
  s.recompensas = { gold: 10, diamantes: 2 };
  s.idle.exp = { guilda: { contratos: { g1: 'ativo' }, diarios: null }, fab: fabCom({ fibra: 6 }) };
  assert.equal(R.entregarContrato(s, 'g1').ok, true);
  assert.equal(s.recompensas.gold, 130);
  assert.equal(s.recompensas.diamantes, 7);
  assert.equal(s.desbloqueios.fazenda, true);
});

test('N458: expDe valida os sub-campos de gratis como números inteiros >= 0', () => {
  const gratisCom = (saldo, dia) => R.expDe(Object.assign(novo(), { idle: { equipe: [], exp: { gratis: { saldo, dia } } } })).gratis;
  assert.deepEqual(gratisCom('x', hojeOrd), { saldo: 0, dia: hojeOrd });
  assert.deepEqual(gratisCom(Infinity, hojeOrd), { saldo: 0, dia: hojeOrd });
  assert.deepEqual(gratisCom(NaN, hojeOrd), { saldo: 0, dia: hojeOrd });
  assert.deepEqual(gratisCom('5', hojeOrd), { saldo: 5, dia: hojeOrd });
  assert.deepEqual(gratisCom(3, hojeOrd), { saldo: 3, dia: hojeOrd });
  assert.equal(gratisCom(3, 'x').dia, 0);
});

test('N458: com saldo corrompido, invocar e invocarMultiplo recusam em vez de dar grátis permanentes', () => {
  for (const agora of horariosN458) {
    for (const saldo of ['x', Infinity, NaN]) {
      const s = novo();
      s.idle.exp = { tickets: 0, gratis: { saldo, dia: Math.floor(agora / 86400000) } };
      assert.deepEqual(R.invocar(s, rngMeio, agora), { ok: false, motivo: 'Sem invocações grátis nem tickets. Amanhã chegam mais 10 grátis.' });
      assert.equal(s.idle.exp.tickets, 0);
      assert.equal(typeof s.idle.exp.gratis.saldo, 'number');
      assert.equal(s.idle.exp.gratis.saldo, 0);
    }
  }
  const s2 = novo();
  s2.idle.exp = { tickets: 0, gratis: { ...semGratis, saldo: 'x' } };
  assert.equal(R.invocarMultiplo(s2, 10, rngMeio).ok, false);
  assert.equal(s2.idle.exp.tickets, 0);
});

test('N458: controle — saldo válido continua gastando grátis antes dos tickets', () => {
  const s = novo();
  s.idle.exp = { tickets: 2, gratis: { saldo: 3, dia: hojeOrd } };
  assert.equal(R.invocar(s, rngMeio, horariosN458[0]).ok, true);
  assert.equal(s.idle.exp.gratis.saldo, 2);
  assert.equal(s.idle.exp.tickets, 2);
});

test('N500: comprarPacoteBanner com diamantes string recusa sem zerar a carteira', () => {
  const s = novo();
  s.recompensas.diamantes = 'x';
  const r = R.comprarPacoteBanner(s, 'permanente', 1);
  assert.equal(r.ok, false);
  assert.equal(s.recompensas.diamantes, 'x');
  assert.equal(R.expDe(s).tickets, 0);
});

test('N500: diamantes string numérica compra e debita como número; sem recompensas recusa sem lançar', () => {
  const s = novo();
  s.recompensas.diamantes = '150';
  const r = R.comprarPacoteBanner(s, 'permanente', 1);
  assert.equal(r.ok, true);
  assert.equal(s.recompensas.diamantes, 50);
  assert.equal(typeof s.recompensas.diamantes, 'number');
  assert.equal(R.expDe(s).tickets, 1);

  const s2 = novo();
  delete s2.recompensas;
  assert.doesNotThrow(() => R.comprarPacoteBanner(s2, 'permanente', 1));
  assert.equal(R.comprarPacoteBanner(s2, 'permanente', 1).ok, false);
});

test('N500: controle — saldo insuficiente recusa e saldo válido debita certo', () => {
  const s = novo();
  s.recompensas.diamantes = 50;
  assert.equal(R.comprarPacoteBanner(s, 'permanente', 1).ok, false);
  assert.equal(s.recompensas.diamantes, 50);
  const s2 = novo();
  s2.recompensas.diamantes = 200;
  assert.equal(R.comprarPacoteBanner(s2, 'permanente', 1).ok, true);
  assert.equal(s2.recompensas.diamantes, 100);
  assert.equal(R.expDe(s2).tickets, 1);
});

// N454 — NÃO reproduziu no HEAD cf9c04e: com hw.pocoes='x', podeEntregar já
// barra (a contribuição do hw é 0 e a Fab sozinha não cobre a poção), então
// nada é consumido e o contrato segue ativo. Este teste trava esse
// comportamento seguro: se a porta mudar, o débito de poções precisa continuar
// sem lançar depois de consumo.
test('N454 (não-reproduzido): hw.pocoes corrompido recusa a entrega sem consumir nada', () => {
  assert.ok(dataFoco, 'esperava uma data de dez/2026 com "Foco para os recrutas" em d3');
  const chave = R.chaveDataLocal(dataFoco);
  const s = novo();
  s.idle.exp = {
    guilda: { contratos: { g3: 'entregue' }, diarios: { data: chave, status: { d3: 'ativo' } } },
    fab: fabCom({ mel: 2 }),
  };
  s.idle.hw = { pocoes: 'x' };
  let r;
  assert.doesNotThrow(() => { r = R.entregarContrato(s, 'd3', dataFoco); });
  assert.deepEqual(r, { ok: false, motivo: 'Faltam itens para entregar.' });
  assert.equal(s.idle.exp.fab.materiais.mel, 2);
  assert.equal(s.idle.exp.guilda.diarios.status.d3, 'ativo');
});
