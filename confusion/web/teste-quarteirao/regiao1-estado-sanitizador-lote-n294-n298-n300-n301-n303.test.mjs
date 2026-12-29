import test from 'node:test';
import assert from 'node:assert/strict';
import { desserializarEstado, sanitizarIdleProgressao } from './regiao1-estado.js';
import {
  criarEstadoIdle, garantirEstadoIdle, calcularStatusDetalhado,
  registrarVotoPortal, resgatarLojaVoto,
} from './regiao1-idle.js';
import { hwDe, talvezDoce } from './regiao1-halloween-regras.js';
import { resgatarPasse, edicaoDe, PASSE_CFG } from './regiao1-passe-regras.js';
import { perfilDomadorDe } from './regiao1-perfil-regras.js';

// Lote sanitizador continuação (N294, N298, N300, N301, N303): o sanitizador
// precisa validar os containers idle.votos, idle.colecao e idle.hw, o hp e o
// abatesTotais de idle.jogador, e reconstruir idle.jogador.perfil quando
// não-objeto — valor corrompido não pode sobreviver ao load e travar o jogo.
const saveComIdle = (idle) => desserializarEstado(JSON.stringify({ mapaAtual: 'C0', idle }));
const saveDe = (idle) => ({ recompensas: { xp: 0, gold: 0, diamantes: 0 }, idle });
const passeFixture = (xp, premium = false) => ({
  v: 2, edicao: edicaoDe().id, xp, resgatado: 0, resgatadoPremium: 0,
  premium, premiumPagoEm: premium ? Date.now() : null, comprados: 0, descartado: 0,
  t5Pagos: {}, t5PremiumPagos: {},
});
const idleCorrompido = (mutar) => { const idle = criarEstadoIdle(); mutar(idle); return saveComIdle(idle); };

test('N294: votos string vira o default zerado; campos string viram números; válido passa intacto; ausente continua ausente', () => {
  assert.deepEqual(
    sanitizarIdleProgressao({ votos: 'x' }).votos,
    { voteCash: 0, ultimoTopIdle: 0, ultimoIdleRank: 0, totalVotos: 0 },
  );
  assert.deepEqual(
    sanitizarIdleProgressao({ votos: { voteCash: '5', totalVotos: '3', ultimoTopIdle: 'x', ultimoIdleRank: 123 } }).votos,
    { voteCash: 5, totalVotos: 3, ultimoTopIdle: 0, ultimoIdleRank: 123 },
  );
  const valido = { voteCash: 2, ultimoTopIdle: 111, ultimoIdleRank: 222, totalVotos: 9 };
  assert.deepEqual(sanitizarIdleProgressao({ votos: valido }).votos, valido);
  assert.equal('votos' in sanitizarIdleProgressao({}), false);
});

test('N294: após o load, resgatarLojaVoto não concede diamantes com voteCash corrompido e o voto soma em vez de concatenar', () => {
  const rec = idleCorrompido((idle) => { idle.votos.voteCash = 'x'; });
  const save = saveDe(rec.idle);
  assert.equal(resgatarLojaVoto(save, 'diamantes').ok, false);
  assert.equal(resgatarLojaVoto(save, 'diamantes').ok, false);
  assert.equal(save.recompensas.diamantes, 0);
  assert.equal(save.idle.votos.voteCash, 0);

  const rec2 = idleCorrompido((idle) => { idle.votos.voteCash = '5'; });
  const save2 = saveDe(rec2.idle);
  const voto = registrarVotoPortal(save2, 'topidle', Date.now());
  assert.deepEqual(voto, { ok: true, voteCash: 6 });
  assert.equal(typeof save2.idle.votos.voteCash, 'number');
  // 2º voto em seguida é bloqueado pelo cooldown (campo virou número de verdade).
  assert.equal(registrarVotoPortal(save2, 'topidle', Date.now() + 1000).ok, false);
});

test('N298: hp não-numérico volta a 120; string numérica é coagida; negativo vira 0; abatesTotais string vira número; válido passa intacto', () => {
  assert.equal(sanitizarIdleProgressao({ jogador: { hp: 'x', abatesTotais: '5' } }).jogador.hp, 120);
  assert.equal(sanitizarIdleProgressao({ jogador: { hp: 'x', abatesTotais: '5' } }).jogador.abatesTotais, 5);
  assert.equal(sanitizarIdleProgressao({ jogador: { hp: '50', abatesTotais: 7 } }).jogador.hp, 50);
  assert.equal(sanitizarIdleProgressao({ jogador: { hp: -5, abatesTotais: 'x' } }).jogador.hp, 0);
  assert.equal(sanitizarIdleProgressao({ jogador: { hp: -5, abatesTotais: 'x' } }).jogador.abatesTotais, 0);
  assert.deepEqual(
    sanitizarIdleProgressao({ jogador: { hp: 80, abatesTotais: 12, atributos: { for: 1, vit: 0, men: 0, vin: 0, sor: 0 } } }).jogador,
    { hp: 80, abatesTotais: 12, atributos: { for: 1, vit: 0, men: 0, vin: 0, sor: 0 } },
  );
});

test('N527: jogador.xp string vira número (vitória manual soma, não concatena); sem xp o formato não muda', () => {
  assert.equal(sanitizarIdleProgressao({ jogador: { xp: '5', hp: 120 } }).jogador.xp, 5);
  assert.equal(sanitizarIdleProgressao({ jogador: { xp: 'x', hp: 120 } }).jogador.xp, 0);
  assert.equal(sanitizarIdleProgressao({ jogador: { xp: -3, hp: 120 } }).jogador.xp, 0);
  assert.equal(sanitizarIdleProgressao({ jogador: { xp: 42, hp: 120 } }).jogador.xp, 42);
  assert.equal('xp' in sanitizarIdleProgressao({ jogador: { hp: 120 } }).jogador, false);
});

test('N298: após o load, hpAtual é o HP cheio (não 0), hpJog é finito e abatesTotais soma em vez de concatenar', () => {
  const rec = idleCorrompido((idle) => { idle.jogador.hp = 'x'; idle.jogador.abatesTotais = '5'; });
  const save = saveDe(rec.idle);
  const st = calcularStatusDetalhado(save);
  assert.equal(st.hpMax, 120);
  assert.equal(st.hpAtual, 120);
  const hpJog = Math.max(Math.round(st.hpMax * 0.5), Math.min(st.hpMax, save.idle.jogador.hp));
  assert.ok(Number.isFinite(hpJog));
  assert.equal(hpJog, 120);
  save.idle.jogador.abatesTotais += 1;
  assert.equal(save.idle.jogador.abatesTotais, 6);
});

test('N300: colecao string vira {}; valores não-array somem e itens não-string são descartados; válida passa intacta; ausente continua ausente', () => {
  assert.deepEqual(sanitizarIdleProgressao({ colecao: 'x' }).colecao, {});
  assert.deepEqual(
    sanitizarIdleProgressao({ colecao: { molduras: ['a', 1, null, 'b'], icones: 'x', montarias: ['m1'] } }).colecao,
    { molduras: ['a', 'b'], montarias: ['m1'] },
  );
  const valida = { molduras: ['m1', 'm2'], icones: ['i1'], montarias: [], casa: ['c1'], acessorios: ['a1'] };
  assert.deepEqual(sanitizarIdleProgressao({ colecao: valida }).colecao, valida);
  assert.equal('colecao' in sanitizarIdleProgressao({}), false);
});

test('N300: após o load, resgatarPasse nv 5 não lança e paga a moldura; secundário com molduras string também não lança', () => {
  const rec = idleCorrompido((idle) => { idle.colecao = 'x'; idle.passe = passeFixture(5 * PASSE_CFG.xpPorNivel); });
  const save = saveDe(rec.idle);
  const r = resgatarPasse(save);
  assert.equal(r.pagos.length, 5);
  assert.equal(save.idle.passe.resgatado, 5);
  assert.ok(save.idle.colecao.molduras.length >= 1);

  const rec2 = idleCorrompido((idle) => { idle.colecao = { molduras: 'x' }; idle.passe = passeFixture(5 * PASSE_CFG.xpPorNivel); });
  const save2 = saveDe(rec2.idle);
  const r2 = resgatarPasse(save2);
  assert.equal(r2.pagos.length, 5);
  assert.equal(save2.idle.passe.resgatado, 5);
  assert.ok(save2.idle.colecao.molduras.length >= 1);
});

test('N301: hw não-objeto vira {}; hw objeto válido passa pelo bloco existente', () => {
  assert.deepEqual(sanitizarIdleProgressao({ hw: 'x' }).hw, {});
  assert.deepEqual(sanitizarIdleProgressao({ hw: 42 }).hw, {});
  assert.deepEqual(sanitizarIdleProgressao({ hw: [] }).hw, {});
  const hw = sanitizarIdleProgressao({ hw: { tickets: 2, doces: 5, torre: { liberada: 2, dif: 1, andar: 3 } } }).hw;
  assert.equal(hw.tickets, 2);
  assert.equal(hw.doces, 5);
  assert.equal(hw.torre.liberada, 2);
});

test('N301: após o load, hwDe não lança e preenche os defaults; talvezDoce com drop forçado não lança', () => {
  const rec = idleCorrompido((idle) => { idle.hw = 'x'; });
  const save = saveDe(rec.idle);
  const h = hwDe(save);
  assert.equal(h.tickets, 0);
  assert.equal(h.doces, 0);
  assert.deepEqual(h.historico, []);
  assert.deepEqual(h.contador, {});
  const doces = talvezDoce(save, 'idle', () => 0, new Date());
  assert.ok(doces > 0);
  assert.ok(save.idle.hw.doces > 0);
});

test('N303: perfil não-objeto é reconstruído com os defaults; válido passa intacto; ausente continua ausente', () => {
  const def = {
    moldura: 'farol', icone: 'padrao', retrato: 'foto',
    desbloqueadas: ['farol'], iconesDesbloqueados: ['padrao'],
    foto: { status: 'nenhuma', url: null, motivo: '' },
  };
  assert.deepEqual(sanitizarIdleProgressao({ jogador: { perfil: 'x' } }).jogador.perfil, def);
  assert.deepEqual(sanitizarIdleProgressao({ jogador: { perfil: 42 } }).jogador.perfil, def);
  const valido = {
    moldura: 'ambar', icone: 'tiranox', retrato: 'foto',
    desbloqueadas: ['farol', 'ambar'], iconesDesbloqueados: ['padrao', 'tiranox'],
    foto: { status: 'nenhuma', url: null, motivo: '' },
  };
  assert.deepEqual(sanitizarIdleProgressao({ jogador: { perfil: valido } }).jogador.perfil, valido);
  assert.equal('perfil' in sanitizarIdleProgressao({ jogador: { xp: 0 } }).jogador, false);
});

test('N303: após o load, resgatarPasse Premium nv 10 não lança e desbloqueia a moldura; perfilDomadorDe também reconstrói', () => {
  const rec = idleCorrompido((idle) => { idle.jogador.perfil = 'x'; idle.passe = passeFixture(10 * PASSE_CFG.xpPorNivel, true); });
  const save = saveDe(rec.idle);
  const r = resgatarPasse(save);
  assert.equal(save.idle.passe.resgatadoPremium, 10);
  assert.ok(save.idle.jogador.perfil.desbloqueadas.includes('ambar-fossil'));
  assert.ok(r.pagosPremium.length >= 1);

  const pf = perfilDomadorDe({ idle: { jogador: { perfil: 'x' } } });
  assert.equal(pf.moldura, 'farol');
  assert.deepEqual(pf.desbloqueadas, ['farol']);
});
