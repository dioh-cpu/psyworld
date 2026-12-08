import test from 'node:test';

import assert from 'node:assert/strict';

import { criarEstadoInicial, sanitizarIdleProgressao } from './regiao1-estado.js';

import {
  garantirEstadoIdle, calcularGanhoOffline, aplicarGanhoOffline,
  chocarPrimeiroOvo, resolverAbateAuto,
} from './regiao1-idle.js';

import {
  concluirFaseCampanhaMini, concederDropsRepeticaoMini, FASES_CAMPANHA_POR_ID,
} from './regiao1-campanha-mini-regras.js';

import {
  concederPremioBannerSemanal, invocarSemanalNebulimperatriz,
} from './regiao1-banner-semanal-nebulimperatriz-regras.js';

import { TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ, NEBULIMPERATRIZ } from './regiao1-banner-semanal-nebulimperatriz-dados.js';

import { tentarOvoBrilhanteDerrotado } from './regiao1-ovos-regras.js';

// Lote mochila.ovos N506 + N508 + N512 + N513.
// Regra: mochila.ovos corrompido (não-array) nunca pode lançar na concessão de
// ovo — o sanitizador normaliza no load e cada sítio consumidor valida antes
// do push (padrão de enfileirarOvoLojaHW). Sem mudar chances, tiers, economia.

const t0 = Date.UTC(2026, 10, 23, 12, 0, 0);

const linhaBanner = (id) => TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.find((l) => l.id === id);

function novoSavePronto() {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, t0);
  return s;
}

const bMini = { fim: 'vitoria', todosVivos: true, classes: { guerreiro: 1 }, elementos: { fogo: 1 }, supremasUsadas: 1 };

test('N506 (sanitizador): mochila.ovos não-array vira [] e ovos válidos são preservados', () => {
  const s = novoSavePronto();
  s.idle.mochila.ovos = 'x';
  const limpo = sanitizarIdleProgressao(s.idle);
  assert.deepEqual(limpo.mochila.ovos, []);

  // Ovos válidos passam intactos, sem teto (N172 segue fora do lote).
  const s2 = novoSavePronto();
  const ovos = [
    { especie: 'Fanalino', forma: 'natural', obtidoEm: t0 },
    { especie: 'Brasinha', forma: 'natural', obtidoEm: t0 },
    { especie: 'Gotalume', forma: 'natural', obtidoEm: t0 },
  ];
  s2.idle.mochila.ovos = ovos;
  assert.deepEqual(sanitizarIdleProgressao(s2.idle).mochila.ovos, ovos);

  // Entradas não-objeto são descartadas (mesmo filtro de equipe/banco/logs).
  const s3 = novoSavePronto();
  s3.idle.mochila.ovos = [{ especie: 'Fanalino' }, 'lixo', null, 7];
  assert.deepEqual(sanitizarIdleProgressao(s3.idle).mochila.ovos, [{ especie: 'Fanalino' }]);

  // Mochila inteira corrompida vira o container mínimo; demais campos preservados.
  const s4 = novoSavePronto();
  s4.idle.mochila = 'x';
  assert.deepEqual(sanitizarIdleProgressao(s4.idle).mochila, { ovos: [] });

  const s5 = novoSavePronto();
  s5.idle.mochila.esferas = { comum: 2 };
  s5.idle.mochila.ovos = 'x';
  const limpo5 = sanitizarIdleProgressao(s5.idle);
  assert.deepEqual(limpo5.mochila.ovos, []);
  assert.deepEqual(limpo5.mochila.esferas, { comum: 2 });

  // Mochila ausente continua ausente (garantirEstadoIdle mescla a base).
  const s6 = novoSavePronto();
  delete s6.idle.mochila;
  assert.equal('mochila' in sanitizarIdleProgressao(s6.idle), false);
});

test('N506 (offline): ganho offline completa com mochila.ovos corrompida e o retry não re-paga', () => {
  const s = novoSavePronto();
  s.idle.ultimoTickMs = t0 - 3600000; // 1h fora
  s.idle.mochila.ovos = 'x';

  // 2 ovos na janela (rng 0 nas 2 primeiras rolagens, 0,5 no resto).
  let n = 0;
  const rngOvos = () => (n++ < 2 ? 0 : 0.5);
  const resumo = calcularGanhoOffline(s, 6, t0, rngOvos);
  assert.equal(resumo.ovos, 2);
  assert.equal(resumo.gold, 2592);

  const r = aplicarGanhoOffline(s, resumo, 'Fanalino', t0, () => 0.5);
  assert.equal(r.jaPago, false);
  assert.equal(s.recompensas.gold, 2592);
  assert.equal(s.idle.mochila.ovos.length, 2);
  assert.equal(s.idle.mochila.ovos[0].especie, 'Fanalino');

  // Retry do mesmo período é barrado pelo N345 e não re-paga o ouro.
  const retry = aplicarGanhoOffline(s, resumo, 'Fanalino', t0, () => 0.5);
  assert.equal(retry.jaPago, true);
  assert.equal(s.recompensas.gold, 2592);
  assert.equal(s.idle.mochila.ovos.length, 2);
});

test('N506 (chocar): chocarPrimeiroOvo não lança com mochila.ovos corrompida', () => {
  const s = novoSavePronto();
  s.idle.mochila.ovos = 'x';
  assert.deepEqual(chocarPrimeiroOvo(s, () => 0.5), { ok: false, motivo: 'Nenhum ovo na mochila.' });

  // Mochila inteira corrompida ('x') é normalizada pelo sanitizador no load
  // (ver teste do sanitizador); garantirEstadoIdle não tolera mochila
  // não-objeto (fragmentosSonhoDe) — caminho fora deste lote, não testado aqui.

  // Com ovo válido, choca normalmente e esvazia a mochila.
  const s3 = novoSavePronto();
  s3.idle.mochila.ovos = [{ especie: 'Fanalino', forma: 'natural', obtidoEm: t0 }];
  const r = chocarPrimeiroOvo(s3, () => 0.5);
  assert.equal(r.ok, true);
  assert.equal(r.onirico.especie, 'Fanalino');
  assert.equal(s3.idle.mochila.ovos.length, 0);
});

test('N508: prêmios de ovo do banner semanal concedem com mochila.ovos corrompida', () => {
  const novo = () => ({ idle: {}, recompensas: { diamantes: 10000, gold: 0 } });

  const s1 = novo();
  s1.idle.mochila = { ovos: 'x' };
  concederPremioBannerSemanal(s1, linhaBanner('ovo_aleatorio'), () => 0.5);
  assert.equal(s1.idle.mochila.ovos.length, 1);
  assert.equal(typeof s1.idle.mochila.ovos[0].especie, 'string');
  assert.equal(s1.idle.mochila.ovos[0].shiny, false);

  const s2 = novo();
  s2.idle.mochila = { ovos: 'x' };
  concederPremioBannerSemanal(s2, linhaBanner('ovo_shiny'), () => 0.005);
  assert.equal(s2.idle.mochila.ovos.length, 1);
  assert.equal(s2.idle.mochila.ovos[0].especie, NEBULIMPERATRIZ);
  assert.equal(s2.idle.mochila.ovos[0].shiny, true);

  // Mochila inteira corrompida: o prêmio também é concedido.
  const s3 = novo();
  s3.idle.mochila = 'x';
  concederPremioBannerSemanal(s3, linhaBanner('ovo_aleatorio'), () => 0.5);
  assert.equal(s3.idle.mochila.ovos.length, 1);
});

test('N508: invocar x10 completa o lote com mochila.ovos corrompida (tickets e pity intactos)', () => {
  const s = { idle: { exp: { ticketsSemanais: 10 } }, recompensas: { diamantes: 10000, gold: 0 } };
  s.idle.mochila = { ovos: 'x' };

  // 1º sorteio cai no ovo_aleatorio (roll 53), o resto em linhas sem ovo (roll 50).
  let chamadas = 0;
  const rng = () => { chamadas += 1; return chamadas === 1 ? 0.53 : 0.5; };

  const r = invocarSemanalNebulimperatriz(s, 10, rng, t0);
  assert.equal(r.ok, true);
  assert.equal(r.qtd, 10);
  assert.equal(r.resultados[0].id, 'ovo_aleatorio');
  assert.equal(s.idle.exp.ticketsSemanais, 0);
  assert.equal(s.idle.exp.garantiaSemanalNebulimperatriz.total, 10);
  assert.equal(s.idle.exp.garantiaSemanalNebulimperatriz.semDestaque, 10);
  assert.equal(s.idle.mochila.ovos.length, 1);
  assert.equal(s.idle.mochila.ovos[0].origem, 'banner-semanal-nebulimperatriz');
});

test('N512: vitória 1-1 concede ovo e prêmios com mochila.ovos corrompida', () => {
  const s = novoSavePronto();
  s.idle.mochila.ovos = 'x';

  const r = concluirFaseCampanhaMini(s, '1-1', bMini, { batalhaId: 'n512-1-1', agoraMs: 1234, rng: () => 0 });
  assert.equal(r.ok, true);
  assert.equal(r.premios.ovos, 1);
  assert.equal(r.premios.ouro, 1000);
  assert.equal(r.premios.diamantes, 10);
  assert.equal(s.idle.campanhaMini.fases['1-1'].vencida, true);
  assert.equal(s.idle.campanhaMini.primeiraVitoriaPagas['1-1'], true);
  assert.equal(s.recompensas.gold, 1000);
  assert.equal(s.idle.mochila.ovos.length, 1);
  assert.equal(s.idle.mochila.ovos[0].origem, 'campanha-mini');

  // Repetição com o mesmo batalhaId não paga de novo (N480).
  const dup = concluirFaseCampanhaMini(s, '1-1', bMini, { batalhaId: 'n512-1-1', rng: () => 0 });
  assert.equal(dup.jaPago, true);
  assert.equal(s.idle.mochila.ovos.length, 1);
  assert.equal(s.recompensas.gold, 1000);
});

test('N512: ovo Luz/Trevas do chefe do cap. 4 concede com mochila.ovos corrompida', () => {
  const s = novoSavePronto();
  s.idle.campanhaMini.fases['4-19'] = { vencida: true, estrelas: 3, concluidas: 1 };
  s.idle.mochila.ovos = 'x';

  const r = concluirFaseCampanhaMini(s, '4-20', bMini, { batalhaId: 'n512-4-20', agoraMs: 1234, rng: () => 0 });
  assert.equal(r.ok, true);
  assert.equal(r.premios.ovoLuzTrevas, 'Penumbrio');
  assert.equal(r.premios.ovos, 2); // ovo comum do drop + ovo Luz/Trevas
  assert.equal(s.idle.campanhaMini.ovoLuzTrevasPago, true);
  assert.equal(s.idle.mochila.ovos.length, 2);
  assert.equal(s.idle.mochila.ovos[1].origem, 'campanha-mini-capitulo-4');

  // Mochila inteira corrompida: o ovo do chefe também é concedido.
  const s2 = novoSavePronto();
  s2.idle.campanhaMini.fases['4-19'] = { vencida: true, estrelas: 3, concluidas: 1 };
  s2.idle.mochila = 'x';
  const r2 = concluirFaseCampanhaMini(s2, '4-20', bMini, { batalhaId: 'n512-4-20b', agoraMs: 1234, rng: () => 0 });
  assert.equal(r2.ok, true);
  assert.equal(r2.premios.ovoLuzTrevas, 'Penumbrio');
  assert.equal(s2.idle.mochila.ovos.length, 2);
});

test('N512: repetição da Mini concede o ovo com mochila.ovos corrompida', () => {
  const s = novoSavePronto();
  s.idle.mochila.ovos = 'x';
  const fase = FASES_CAMPANHA_POR_ID['1-1'];

  const r = concederDropsRepeticaoMini(s, fase, bMini, { batalhaId: 'n512-rep', agoraMs: 1234, rng: () => 0 });
  assert.equal(r.ok, true);
  assert.equal(r.premios.ovos, 1);
  assert.equal(s.idle.mochila.ovos.length, 1);
  assert.equal(s.idle.mochila.ovos[0].origem, 'campanha-mini');
});

test('N512/N513 (helper): tentarOvoBrilhanteDerrotado concede com mochila.ovos corrompida', () => {
  const s = novoSavePronto();
  s.idle.mochila.ovos = 'x';
  const ovo = tentarOvoBrilhanteDerrotado(s, 'Fanalino', { rng: () => 0, agoraMs: t0 });
  assert.equal(ovo?.especie, 'Fanalino');
  assert.equal(ovo?.shiny, true);
  assert.equal(s.idle.mochila.ovos.length, 1);

  // Mochila inteira corrompida: o ovo também é concedido.
  const s2 = novoSavePronto();
  s2.idle.mochila = 'x';
  const ovo2 = tentarOvoBrilhanteDerrotado(s2, 'Fanalino', { rng: () => 0, agoraMs: t0 });
  assert.equal(ovo2?.especie, 'Fanalino');
  assert.equal(s2.idle.mochila.ovos.length, 1);

  // Sem sorteio (rng alto), nada é concedido e nada muda.
  const s3 = novoSavePronto();
  s3.idle.mochila.ovos = 'x';
  assert.equal(tentarOvoBrilhanteDerrotado(s3, 'Fanalino', { rng: () => 0.5, agoraMs: t0 }), null);
  assert.equal(s3.idle.mochila.ovos, 'x');
});

test('N513: abate no Idle concede o ovo com mochila.ovos corrompida, sem lançar depois do ouro', () => {
  const s = novoSavePronto();
  s.idle.mochila.ovos = 'x';
  const monstro = { especie: 'Fanalino', nivel: 6, elemento: 'fogo', derrotaId: 'd1' };

  const r = resolverAbateAuto(s, monstro, () => 0, t0);
  assert.equal(r.ovoDrop, true);
  assert.ok(r.gold > 0);
  assert.equal(s.recompensas.gold, r.gold);
  assert.equal(s.idle.jogador.abatesTotais, 1);
  assert.ok(s.idle.mochila.ovos.length >= 1);
  assert.equal(s.idle.mochila.ovos[0].especie, 'Fanalino');

  // O segundo abate segue funcionando sobre a mochila já normalizada.
  const r2 = resolverAbateAuto(s, monstro, () => 0, t0);
  assert.equal(r2.ovoDrop, true);
  assert.equal(s.idle.jogador.abatesTotais, 2);
});
