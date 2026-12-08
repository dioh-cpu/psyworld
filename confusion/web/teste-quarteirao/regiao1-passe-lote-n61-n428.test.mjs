import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial } from './regiao1-estado.js';
import {
  PASSE_CFG, passeDe, resgatarPasse, comprarPassePremium,
} from './regiao1-passe-regras.js';
import { garantirEstadoIdle } from './regiao1-idle.js';

// Lote Passe: N61, N428 (regiao1-passe-regras.js, regiao1.html).
// N437 foi RETIRADO do lote: via load o sanitizador N265 descarta xpPasse
// não-numérico, então nenhum caminho vivo reproduz o NaN (evidência em
// ~/workspace/psyworld-e2e/fix-lote-passe-n61-n428-n437.md).

const dia = (ano, mes1, d) => new Date(ano, mes1 - 1, d, 12, 0, 0);
const D = dia(2026, 12, 28); // fim de dezembro: cota liberada ~nv. 100
const DMS = D.getTime();

function saveNv(nivel, { ovos = [], premium = false, resgatado = 0 } = {}) {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, DMS);
  s.recompensas.diamantes = premium ? 5000 : 0;
  if (premium) assert.equal(comprarPassePremium(s, DMS).ok, true, 'Premium comprado');
  const p = passeDe(s, DMS);
  p.xp = nivel * PASSE_CFG.xpPorNivel;
  p.resgatado = resgatado;
  s.idle.mochila = s.idle.mochila || {};
  s.idle.mochila.ovos = ovos;
  return s;
}

test('N61: aviso de expiração do Premium junto ao botão de compra', () => {
  const html = readFileSync(new URL('./regiao1.html', import.meta.url), 'utf8');
  const iBtn = html.indexOf('id="btn-passe-premium"');
  assert.ok(iBtn > 0, 'botão Ativar Premium existe');
  const iAviso = html.indexOf('id="passe-premium-aviso"');
  assert.ok(iAviso > iBtn, 'aviso fica junto ao botão de compra');
  const trecho = html.slice(iAviso, iAviso + 300);
  assert.match(trecho, /vale só nesta edição/, 'aviso diz que o Premium vale só nesta edição');
  assert.match(trecho, /expira no fim do mês/, 'aviso diz que expira no fim do mês');
});

test('N428/N519: resgate com mochila.ovos corrompida NÃO lança mais — entrega tudo de 1ª, 1x', () => {
  // N519 mudou o comportamento: mochilaPasse normaliza ovos antes do push,
  // então o resgate não lança e o retry vira desnecessário. A ordem N428
  // (marcar depois do push) segue valendo — aqui ela só não é exercida.
  const s = saveNv(12, { ovos: 'x' });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 12, 'níveis 1–12 pagos de 1ª');
  const p = passeDe(s, DMS);
  assert.equal(p.resgatado, 12, 'todos os níveis marcados');
  assert.equal(s.recompensas.diamantes, 80, '80 💎 dos nv. 1, 3, 9 e 11, 1x cada');
  assert.equal(s.idle.mochila.ovos.length, 1, 'o ovo T1 do nv. 10 é entregue 1x');
  assert.equal(s.idle.exp.tickets, 5, 'tickets dos nv. 2, 4, 6, 8 e 12, 1x cada');
});

test('N428: resgate normal sem falha credita cada prêmio exatamente 1x (regressão)', () => {
  const s = saveNv(12);
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 12);
  assert.equal(passeDe(s, DMS).resgatado, 12);
  assert.equal(s.recompensas.diamantes, 80, '💎 dos nv. 1, 3, 9 e 11 (20 cada)');
  assert.equal(s.idle.exp.tickets, 5, 'tickets dos nv. 2, 4, 6, 8 e 12');
  assert.equal(s.idle.mochila.ovos.length, 1, 'só o ovo T1 do nv. 10');
});

test('N428/N519: T5 do nv. 100 com mochila corrompida é entregue de 1ª, 1x (sem throw)', () => {
  // N519: o push não lança mais, então o T5 é entregue e marcado na 1ª
  // tentativa. A marca depois do push (N428) segue no código.
  const s = saveNv(100, { ovos: 'x', resgatado: 99 });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 1);
  const p = passeDe(s, DMS);
  assert.equal(p.t5Pagos['2026-12'], true);
  assert.equal(p.resgatado, 100);
  assert.equal(s.idle.mochila.ovos.filter((o) => o.tipo === 'ovoT5').length, 1, 'ovo T5 entregue 1x');
});

test('N428/N519: T5 Premium do nv. 50 com mochila corrompida é entregue de 1ª, 1x (sem throw)', () => {
  // Trilha grátis já resgatada: isola o resgate só na trilha Premium.
  // Na trilha Premium os nv. 10/20/30/40 são moldura/ícone (não ovo): o único
  // ponto de falha antes do nv. 50 era o push do ovo T5 Permanente.
  // N519: o push não lança mais — entrega de 1ª, 1x.
  const s = saveNv(50, { ovos: 'x', premium: true, resgatado: 50 });
  const r = resgatarPasse(s, DMS);
  const p = passeDe(s, DMS);
  assert.equal(p.resgatadoPremium, 50);
  assert.equal(p.t5PremiumPagos['2026-12:ovoT5Permanente'], true);
  assert.equal(r.pagosPremium.length, 50, 'trilha Premium 1–50 paga de 1ª');
  assert.equal(s.recompensas.diamantes, 720, '💎 Premium dos nv. 1–49 (15 níveis de diamantes, dobrados), 1x');
  assert.equal(s.idle.mochila.ovos.filter((o) => o.subtipo === 'ovoT5Permanente').length, 1, 'ovo T5 Permanente entregue 1x');
});

test('N428: resgate Premium normal credita cada prêmio exatamente 1x (regressão)', () => {
  const s = saveNv(12, { premium: true, resgatado: 12 });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagosPremium.length, 12);
  assert.equal(passeDe(s, DMS).resgatadoPremium, 12);
  assert.equal(s.recompensas.diamantes, 160, '💎 Premium dos nv. 1, 3, 9 e 11 (40 cada)');
});
