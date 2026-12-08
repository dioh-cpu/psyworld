// Lote Torres N485 + N486.
// N485 (baixo) — concluirAndarTorreElemental marcava o andar como pago
// (est.pagas) ANTES de creditar; uma falha no meio dos créditos (ex.: hwDe
// com idle.hw corrompido) deixava a 1ª vitória marcada e o retry caía no
// ramo de repetição (+100 ouro, metade do XP, 0 doces — doce perdido).
// N486 (médio) — concluirAndarTorreUnica marcava pagas + consumia a diária
// grátis (unicasDiarias) + apagava o ingresso ANTES de creditar; a falha
// perdia o doce da 1ª vitória e exigia 1 ticket à toa para refazer a vitória.
// Fix (padrão N502/N480): primeiraVez lida antes (só leitura); marcação,
// diária e ingresso descem para DEPOIS de todos os créditos, imediatamente
// antes de marcarBatalhaTorrePaga; save.recompensas garantido ANTES de
// creditar. Sem mudar valores, taxas ou economia.
// Residual conhecido (mesmo dos mesclados N501/N502): o parcial creditado
// antes do throw não é desfeito — o retry re-credita (ouro/diamantes em
// dobro no total); o doce e o XP cheio da 1ª vitória são recuperados.
// Premissa das provas: save construído SEM passar pelo loader (chamada
// direta, como as provas da rodada 132) — o sanitizador N301 já fecha o
// vetor idle.hw='x' via load; o throw só existe sem o loader.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  concluirAndarTorreElemental,
  iniciarAndarTorreElemental,
  concluirAndarTorreUnica,
  iniciarAndarTorreUnica,
  torresDe,
  saldoTicketTorre,
} from './regiao1-torres-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { xpTotal } from './regiao1-progressao.js';

// Dentro da edição de Halloween (2026-10-01–2026-12-31), para exercitar o
// ramo de doces/tickets do hwDe.
const T0 = Date.UTC(2026, 11, 8, 12, 0, 0);
const RNG = () => 0.5;

const novoSave = (capitulo) => {
  const s = criarEstadoInicial();
  s.recompensas = { gold: 0, diamantes: 0, xp: 0 };
  s.idle = s.idle || {};
  s.idle.equipe = [
    { uid: 'ini0', especie: 'Noctarn', nivel: 5, xp: xpTotal(5), tier: 4, estrelas: 1, inicial: true },
  ];
  s.idle.formacao = ['ini0', null, null, null];
  s.idle.campanhaMini = { capitulosConcluidos: { [capitulo]: true } };
  return s;
};

test('N485: throw no meio dos créditos não marca o andar como pago', () => {
  const s = novoSave(4);
  s.idle.hw = 'x'; // save corrompido, sem passar pelo loader
  assert.throws(
    () => concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te1', agoraMs: T0, rng: RNG }),
    /Cannot create property 'tickets' on string/,
  );
  const t = torresDe(s);
  assert.deepEqual(t.elementais.chama.pagas, {}, 'pagas segue vazia após o throw');
  assert.deepEqual(t.batalhasPagas, {}, 'batalha não marcada como paga');
});

test('N485: retry com a mesma batalhaId paga a 1ª vitória integral', () => {
  const s = novoSave(4);
  s.idle.hw = 'x';
  assert.throws(
    () => concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te1', agoraMs: T0, rng: RNG }),
    /Cannot create property 'tickets' on string/,
  );
  s.idle.hw = {}; // conserta o save corrompido
  const r = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te1', agoraMs: T0, rng: RNG });
  assert.equal(r.ok, true);
  assert.equal(r.premios.ouro, 360, 'ouro da 1ª vitória, não da repetição');
  assert.equal(r.premios.diamantes, 10);
  assert.equal(r.premios.doces, 1, 'doce da 1ª vitória recuperado');
  assert.equal(r.premios.xpFormacao, 9, 'XP cheio, não metade');
  assert.deepEqual(torresDe(s).elementais.chama.pagas, { 1: true });
  // Residual conhecido (padrão N501/N502): o parcial creditado antes do
  // throw (360 ouro + 10 diamantes) não é desfeito; o retry re-credita.
  assert.equal(s.recompensas.gold, 720);
  assert.equal(s.recompensas.diamantes, 20);
});

test('N485: controles — vitória normal, repetição com ticket e derrota', () => {
  const s = novoSave(4);
  const c1 = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te1', agoraMs: T0, rng: RNG });
  assert.equal(c1.premios.ouro, 360);
  assert.equal(c1.premios.diamantes, 10);
  assert.equal(c1.premios.doces, 1);
  assert.equal(c1.premios.xpFormacao, 9);
  // Repetição exige ticket e paga o ramo de repetição, como antes.
  torresDe(s).tickets.chama = 1;
  const i2 = iniciarAndarTorreElemental(s, 'chama', 1, { agoraMs: T0, batalhaId: 'te2' });
  assert.equal(i2.ok, true);
  assert.equal(i2.gastouTicket, true);
  const c2 = concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'te2', agoraMs: T0, rng: RNG });
  assert.equal(c2.premios.ouro, 100);
  assert.equal(c2.premios.diamantes, 0);
  assert.equal(c2.premios.doces, 0);
  assert.equal(c2.premios.xpFormacao, 5);
  // Derrota não marca nada (N2).
  const s2 = novoSave(4);
  const d = concluirAndarTorreElemental(s2, 'chama', 1, { venceu: false }, { batalhaId: 'te3', agoraMs: T0, rng: RNG });
  assert.equal(d.venceu, false);
  assert.deepEqual(torresDe(s2).elementais.chama?.pagas || {}, {});
  // Fuga não marca nada.
  const f = concluirAndarTorreElemental(s2, 'chama', 1, { motivoFim: 'fuga' }, { batalhaId: 'te4', agoraMs: T0, rng: RNG });
  assert.equal(f.fugiu, true);
  assert.deepEqual(torresDe(s2).elementais.chama?.pagas || {}, {});
});

test('N486: throw no meio dos créditos não marca pago, não consome a diária nem apaga o ingresso', () => {
  const s = novoSave(10);
  s.idle.hw = 'x';
  const i1 = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu1' });
  assert.equal(i1.ok, true);
  assert.equal(i1.gastouTicket, false, '1ª tentativa do dia é grátis');
  assert.throws(
    () => concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu1', rng: RNG }),
    /Cannot create property 'tickets' on string/,
  );
  const t = torresDe(s);
  assert.deepEqual(t.unicas.ascensao.pagas, {}, 'pagas segue vazia após o throw');
  assert.deepEqual(t.unicasDiarias, {}, 'diária grátis não consumida');
  assert.deepEqual(t.batalhasPagas, {}, 'batalha não marcada como paga');
  // O ingresso foi preservado: re-iniciar a mesma batalhaId é recusado
  // porque ela ainda está em andamento, não porque foi concluída.
  const i2 = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu1' });
  assert.equal(i2.ok, false);
  assert.match(i2.motivo, /já foi iniciada ou registrada/);
});

test('N486: retry com a mesma batalhaId paga a 1ª vitória integral sem ticket', () => {
  const s = novoSave(10);
  s.idle.hw = 'x';
  const i1 = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu1' });
  assert.equal(i1.ok, true);
  assert.throws(
    () => concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu1', rng: RNG }),
    /Cannot create property 'tickets' on string/,
  );
  s.idle.hw = {}; // conserta o save corrompido
  const ticketsAntes = saldoTicketTorre(s, 'ascensao');
  const r = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu1', rng: RNG });
  assert.equal(r.ok, true);
  assert.equal(r.premios.ouro, 485, 'ouro da 1ª vitória, não da repetição');
  assert.equal(r.premios.diamantes, 10);
  assert.equal(r.premios.doces, 1, 'doce da 1ª vitória recuperado');
  assert.equal(r.premios.xpFormacao, 9, 'XP cheio');
  assert.equal(saldoTicketTorre(s, 'ascensao'), ticketsAntes, 'nenhum ticket gasto no retry');
  const t = torresDe(s);
  assert.deepEqual(t.unicas.ascensao.pagas, { 1: true });
  assert.equal(t.unicasDiarias.ascensao['1'], Math.floor(T0 / 86400000), 'diária consumida só agora');
  // Residual conhecido (padrão N501/N502): o parcial creditado antes do
  // throw (485 ouro + 10 diamantes + 9 XP) não é desfeito; o retry re-credita.
  assert.equal(s.recompensas.gold, 970);
  assert.equal(s.recompensas.diamantes, 20);
});

test('N486: controles — vitória normal, repetição com ticket, derrota preserva ingresso, fuga apaga sem marcar', () => {
  const s = novoSave(10);
  const i1 = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu1' });
  assert.equal(i1.ok, true);
  const c1 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu1', rng: RNG });
  assert.equal(c1.premios.ouro, 485);
  assert.equal(c1.premios.diamantes, 10);
  assert.equal(c1.premios.doces, 1);
  assert.equal(c1.premios.xpFormacao, 9);
  // Repetição no mesmo dia exige ticket e paga o ramo de repetição, como antes.
  torresDe(s).tickets.ascensao = 1;
  const i2 = iniciarAndarTorreUnica(s, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu2' });
  assert.equal(i2.ok, true);
  assert.equal(i2.gastouTicket, true);
  const c2 = concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu2', rng: RNG });
  assert.equal(c2.premios.ouro, 485);
  assert.equal(c2.premios.diamantes, 0, 'sem diamantes de 1ª vez na repetição');
  assert.equal(c2.premios.doces, 0);
  // Derrota não consome o ingresso nem marca nada (N2): a mesma tentativa
  // pode ser concluída de novo sem pagar outra vez.
  const s2 = novoSave(10);
  iniciarAndarTorreUnica(s2, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu3' });
  const d = concluirAndarTorreUnica(s2, 'ascensao', 1, { venceu: false }, { agoraMs: T0, batalhaId: 'tu3', rng: RNG });
  assert.equal(d.venceu, false);
  assert.deepEqual(torresDe(s2).unicas.ascensao?.pagas || {}, {});
  const d2 = concluirAndarTorreUnica(s2, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu3', rng: RNG });
  assert.equal(d2.ok, true, 'ingresso preservado após derrota');
  assert.equal(d2.premios.diamantes, 10);
  // Fuga apaga o ingresso sem marcar nada: concluir de novo é recusado.
  const s3 = novoSave(10);
  iniciarAndarTorreUnica(s3, 'ascensao', 1, { agoraMs: T0, batalhaId: 'tu4' });
  const f = concluirAndarTorreUnica(s3, 'ascensao', 1, { motivoFim: 'fuga' }, { agoraMs: T0, batalhaId: 'tu4', rng: RNG });
  assert.equal(f.fugiu, true);
  assert.deepEqual(torresDe(s3).unicas.ascensao?.pagas || {}, {});
  const f2 = concluirAndarTorreUnica(s3, 'ascensao', 1, { venceu: true }, { agoraMs: T0, batalhaId: 'tu4', rng: RNG });
  assert.equal(f2.semIngresso, true);
});
