import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import {
  garantirEstadoIdle, resgatarLoginDiario, resgatarLojaVoto,
} from './regiao1-idle.js';
import {
  PASSE_CFG, passeDe, resgatarPasse, comprarPassePremium,
} from './regiao1-passe-regras.js';

// Lote mochila.ovos N519 + N520 — sítios de concessão de ovo não cobertos
// pelo PR #628 (N506/N508/N512/N513).
// Regra: mochila.ovos corrompido (não-array) nunca pode lançar na concessão
// de ovo — cada sítio consumidor valida antes do push (padrão de
// mochilaOvosIdle / enfileirarOvoLojaHW). Sem mudar chances, tiers,
// espécies, economia ou a ordem de marcação N428.
// Fora do lote: mochila INTEIRA como string no login/loja de votos —
// garantirEstadoIdle lança antes em fragmentosSonhoDe
// (regiao1-regras-sonho.js:203), achado já anotado fora do lote no #628;
// o sanitizador normaliza no load, então é inalcançável no jogo vivo.

const DMS = new Date(2026, 11, 28, 12, 0, 0).getTime();
const T0 = Date.UTC(2026, 11, 8, 9, 0, 0);
const diaBr = (ms) => Math.floor((Number(ms) - 3 * 3600000) / 86400000);

function saveNv(nivel, { ovos = [], mochila, premium = false, resgatado = 0 } = {}) {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, DMS);
  s.recompensas.diamantes = premium ? 5000 : 0;
  if (premium) assert.equal(comprarPassePremium(s, DMS).ok, true, 'Premium comprado');
  const p = passeDe(s, DMS);
  p.xp = nivel * PASSE_CFG.xpPorNivel;
  p.resgatado = resgatado;
  if (mochila !== undefined) s.idle.mochila = mochila;
  else { s.idle.mochila = s.idle.mochila || {}; s.idle.mochila.ovos = ovos; }
  return s;
}

function saveLoginDia7({ ovos = [] } = {}) {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.login = { streak: 6, lastDay: diaBr(T0) - 1 };
  idle.mochila.ovos = ovos;
  return s;
}

test('N519: ovo do nv. 10 com mochila.ovos string é entregue de 1ª, sem lançar', () => {
  const s = saveNv(12, { ovos: 'x' });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 12, 'todos os níveis 1–12 pagos de 1ª');
  assert.equal(passeDe(s, DMS).resgatado, 12);
  assert.equal(Array.isArray(s.idle.mochila.ovos), true, 'ovos normalizado para array');
  assert.equal(s.idle.mochila.ovos.length, 1, 'o ovo T1 do nv. 10 é entregue 1x');
});

test('N519: mochila inteira string no resgate do Passe é reconstruída, sem lançar', () => {
  const s = saveNv(12, { mochila: 'x' });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 12);
  assert.equal(typeof s.idle.mochila, 'object', 'mochila reconstruída como objeto');
  assert.equal(s.idle.mochila.ovos.length, 1, 'ovo do nv. 10 entregue 1x');
  assert.equal(s.recompensas.diamantes, 80, '💎 dos nv. 1, 3, 9 e 11 pagos 1x');
});

test('N519: T5 grátis do nv. 100 com mochila.ovos string é entregue 1x e marcado', () => {
  const s = saveNv(100, { ovos: 'x', resgatado: 99 });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 1);
  const p = passeDe(s, DMS);
  assert.equal(p.t5Pagos['2026-12'], true, 'T5 marcado depois do push');
  assert.equal(p.resgatado, 100);
  assert.equal(s.idle.mochila.ovos.filter((o) => o.tipo === 'ovoT5').length, 1, 'ovo T5 entregue 1x');
});

test('N519: T5 Premium do nv. 50 com mochila.ovos string é entregue 1x e marcado', () => {
  const s = saveNv(50, { ovos: 'x', premium: true, resgatado: 50 });
  const r = resgatarPasse(s, DMS);
  const p = passeDe(s, DMS);
  assert.equal(p.resgatadoPremium, 50);
  assert.equal(p.t5PremiumPagos['2026-12:ovoT5Permanente'], true);
  assert.equal(r.pagosPremium.length, 50, 'trilha Premium 1–50 paga de 1ª');
  assert.equal(s.idle.mochila.ovos.filter((o) => o.subtipo === 'ovoT5Permanente').length, 1, 'ovo T5 Permanente entregue 1x');
});

test('N519: fragmentosSonho da trilha Premium (nv. 5 e 7) com mochila string não lança', () => {
  // resgatado: 9 — o nv. 10 da trilha grátis (ovo) também é entregue nesta chamada.
  const s = saveNv(10, { mochila: 'x', premium: true, resgatado: 9 });
  const r = resgatarPasse(s, DMS);
  assert.equal(r.pagos.length, 1, 'trilha grátis: só o nv. 10, de 1ª');
  assert.equal(r.pagosPremium.length, 10, 'trilha Premium 1–10 paga de 1ª');
  assert.equal(typeof s.idle.mochila.fragmentosSonho, 'object', 'mochila reconstruída carrega fragmentosSonho');
  assert.equal(s.idle.mochila.fragmentosSonho.terra, 10, '5 Fragmentos de Sonho (terra) do nv. 5 + 5 do nv. 7 Premium');
  assert.equal(s.idle.mochila.ovos.length, 1, 'ovo da trilha grátis (nv. 10) também entregue');
});

test('N520: login dia 7 (ovo Vaelith T4) com mochila.ovos string paga o ovo 1x e marca o dia', () => {
  const s = saveLoginDia7({ ovos: 'x' });
  const r = resgatarLoginDiario(s, T0);
  assert.equal(r.ok, true, 'resgate do dia 7 ok de 1ª');
  assert.equal(Array.isArray(s.idle.mochila.ovos), true, 'ovos normalizado para array');
  assert.equal(s.idle.mochila.ovos.length, 1, 'ovo Vaelith T4 entregue 1x');
  assert.equal(s.idle.mochila.ovos[0].especie, 'Vaelith');
  assert.equal(s.idle.mochila.ovos[0].origem, 'login-7d');
  assert.equal(s.idle.login.streak, 7, 'dia marcado depois do crédito (N447)');
  const retry = resgatarLoginDiario(s, T0);
  assert.equal(retry.ok, false, '2º resgate no mesmo dia é recusado');
  assert.equal(s.idle.mochila.ovos.length, 1, 'sem duplo ovo');
});

test('N520: loja de votos ovo_evento com mochila.ovos string debita 3 Vote Cash e entrega o ovo Solarin 1x', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = 5;
  idle.mochila.ovos = 'x';
  const r = resgatarLojaVoto(s, 'ovo_evento');
  assert.equal(r.ok, true);
  assert.equal(idle.votos.voteCash, 2, 'Vote Cash 5 → 2, débito 1x');
  assert.equal(Array.isArray(idle.mochila.ovos), true, 'ovos normalizado para array');
  assert.equal(idle.mochila.ovos.length, 1, 'ovo Solarin entregue 1x');
  assert.equal(idle.mochila.ovos[0].especie, 'Solarin');
});

test('N520: loja de votos ovo_evento normal (regressão) debita e entrega 1x', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = 5;
  const r = resgatarLojaVoto(s, 'ovo_evento');
  assert.equal(r.ok, true);
  assert.equal(idle.votos.voteCash, 2);
  assert.equal(idle.mochila.ovos.length, 1);
  assert.equal(resgatarLojaVoto(s, 'ovo_evento').ok, false, 'saldo 2 < 3 recusa a 2ª compra');
});
