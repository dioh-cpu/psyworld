import test from 'node:test';
import assert from 'node:assert/strict';
import { desserializarEstado, sanitizarIdleProgressao } from './regiao1-estado.js';
import { criarEstadoIdle, resgatarDiaria } from './regiao1-idle.js';
import {
  invocarHW, comprarLoja, comprarPacote, ticketsCompradosHojeHW,
  batalhaRapidaHalloween,
} from './regiao1-halloween-regras.js';
import { EDICAO } from './regiao1-halloween-dados.js';
import { concluirAndarTorreEstrelas } from './regiao1-torre-estrelas-regras.js';
import { estadoIncubadora, chocarProntos } from './regiao1-incubadora-regras.js';
import { revancheDe, concluirRevancheChefe, craftarChefe } from './regiao1-revanche-regras.js';

// Lote sanitizador/idle (N309, N312, N324, N337, N360; N311 já corrigido pelo
// N265/PR #614 e documentado abaixo): o sanitizador precisa validar todos os
// sub-campos de idle.hw, idle.torreEstrelas, idle.incubadora e idle.revanches,
// e resgatarDiaria precisa normalizar a recompensa e rejeitar modelo desconhecido.
// Valor corrompido não pode sobreviver ao load e travar o jogo.
const saveComIdle = (idle) => desserializarEstado(JSON.stringify({ mapaAtual: 'C0', recompensas: { gold: 100, diamantes: 10000, xp: 0 }, idle }));
const idleCorrompido = (mutar) => { const idle = criarEstadoIdle(); mutar(idle); return saveComIdle(idle); };
const hwSave = (mutarHw) => idleCorrompido((idle) => {
  idle.campanhaMini = idle.campanhaMini || {};
  idle.campanhaMini.capitulosConcluidos = { ...(idle.campanhaMini.capitulosConcluidos || {}), 8: true };
  idle.hw = { tickets: 10, contador: {}, doces: 500, pocoes: {}, loja: {}, torre: { liberada: 1, maior: {}, pagos: {}, dif: 1, andar: 1 }, historico: [] };
  mutarHw(idle.hw);
});
const diaHoje = () => Math.floor(Date.now() / 86400000);

// N311 (já corrigido pelo N265): marcosResgatados string vira {} no sanitizador.
test('N311: diarias.marcosResgatados string vira {} (já corrigido pelo N265)', () => {
  assert.deepEqual(
    sanitizarIdleProgressao({ diarias: { dia: 1, modelo: 'reputacao', marcosResgatados: 'lixo', itens: [] } }).diarias.marcosResgatados,
    {},
  );
});

test('N309: sanitizador reconstrói todos os sub-campos de hw; válido passa intacto', () => {
  const out = sanitizarIdleProgressao({
    hw: {
      tickets: 'x', contador: 'lixo', doces: '50', pocoes: 'x', loja: 'x',
      torre: 'x', historico: 'x', comprasTicketsDia: 'x', total: '5',
      lojaDiaria: {}, ovos: {}, buffsAtivos: {}, cosmeticos: {},
    },
  }).hw;
  assert.equal(out.tickets, 0);
  assert.deepEqual(out.contador, {});
  assert.equal(out.doces, 50);
  assert.deepEqual(out.pocoes, {});
  assert.deepEqual(out.loja, {});
  assert.deepEqual(out.torre, { liberada: 1, maior: {}, pagos: {}, dif: 1, andar: 1 });
  assert.deepEqual(out.historico, []);
  assert.deepEqual(out.comprasTicketsDia, { dia: 0, quantidade: 0 });
  assert.equal(out.total, 5);

  const valido = sanitizarIdleProgressao({
    hw: {
      tickets: 7, contador: { 'halloween-2026': 3 }, doces: 42, pocoes: { pocao_xp: 2 },
      loja: { ouro_50k: 1 }, historico: ['1: T1'], comprasTicketsDia: { dia: 99999, quantidade: 3 },
      total: 5, lojaDiaria: {}, ovos: {}, buffsAtivos: {}, cosmeticos: {},
      torre: { liberada: 2, maior: { 1: 5 }, pagos: { '1:10': true }, dif: 2, andar: 6, tickets: 3, andaresPagos: { '1:1': true }, rapidasPagas: { a1: true } },
    },
  }).hw;
  assert.equal(valido.tickets, 7);
  assert.deepEqual(valido.contador, { 'halloween-2026': 3 });
  assert.equal(valido.doces, 42);
  assert.deepEqual(valido.pocoes, { pocao_xp: 2 });
  assert.deepEqual(valido.loja, { ouro_50k: 1 });
  assert.deepEqual(valido.historico, ['1: T1']);
  assert.deepEqual(valido.comprasTicketsDia, { dia: 99999, quantidade: 3 });
  assert.equal(valido.total, 5);
  assert.equal(valido.torre.liberada, 2);
  assert.deepEqual(valido.torre.maior, { 1: 5 });
  assert.deepEqual(valido.torre.pagos, { '1:10': true });
  assert.deepEqual(valido.torre.andaresPagos, { '1:1': true });
  assert.deepEqual(valido.torre.rapidasPagas, { a1: true });
});

test('N309: após o load, invocarHW não lança com contador string nem dá invocação grátis com tickets string', () => {
  const s = hwSave((h) => { h.contador = 'lixo'; });
  const r = invocarHW(s, 1, () => 0.99);
  assert.equal(r.ok, true);
  assert.equal(s.idle.hw.contador[EDICAO.id], 1);
  assert.equal(s.idle.hw.tickets, 9);

  const s2 = hwSave((h) => { h.tickets = 'x'; });
  const r2 = invocarHW(s2, 1, () => 0.99);
  assert.equal(r2.ok, false);
  assert.equal(s2.idle.hw.tickets, 0);

  const s3 = hwSave((h) => { h.historico = 'x'; });
  assert.equal(invocarHW(s3, 1, () => 0.99).ok, true);
  assert.equal(s3.idle.hw.historico.length, 1);
});

test('N309: após o load, comprarLoja não lança com loja string e não debita sem entregar', () => {
  const s = hwSave((h) => { h.loja = 'x'; });
  const r = comprarLoja(s, 'ouro_50k', {}, { confirmado: true });
  assert.equal(r.ok, true);
  assert.equal(s.recompensas.gold, 100 + 50000);
  assert.equal(s.idle.hw.doces, 490);
  assert.equal(s.idle.hw.loja.ouro_50k, 1);
});

test('N309: após o load, comprarPacote registra a compra e o limite diário volta a barrar', () => {
  const s = hwSave((h) => { h.comprasTicketsDia = 'x'; });
  assert.deepEqual(s.idle.hw.comprasTicketsDia, { dia: 0, quantidade: 0 });
  assert.equal(ticketsCompradosHojeHW(s, new Date()), 0);
  assert.equal(comprarPacote(s, true).ok, true);
  assert.equal(s.idle.hw.comprasTicketsDia.quantidade, 10);
  assert.equal(comprarPacote(s, true).ok, true);
  assert.equal(ticketsCompradosHojeHW(s, new Date()), 20);
  const terceira = comprarPacote(s, true, 1);
  assert.equal(terceira.ok, false);
  assert.equal(terceira.limiteDiario, true);
});

test('N309: após o load, batalhaRapidaHalloween não lança com rapidasPagas string', () => {
  const s = hwSave((h) => { h.torre.rapidasPagas = 'x'; h.torre.maior = { 1: 10 }; h.torre.tickets = 5; });
  const r = batalhaRapidaHalloween(s, 1, 5, { agora: new Date('2026-12-01T12:00:00'), acaoId: 'hw_rapida_1_5' });
  assert.equal(r.ok, true);
  assert.equal(s.idle.hw.torre.rapidasPagas.hw_rapida_1_5, true);
});

test('N324: sanitizador reconstrói os sub-mapas de torreEstrelas; válido passa intacto', () => {
  const out = sanitizarIdleProgressao({
    torreEstrelas: { maiorAndar: 'x', pagas: 'x', batalhasPagas: 'x', tentativas: { dia: 'x', usadas: 'x' } },
  }).torreEstrelas;
  assert.deepEqual(out, { maiorAndar: {}, pagas: {}, batalhasPagas: {}, tentativas: { dia: 0, usadas: {} } });

  const valido = sanitizarIdleProgressao({
    torreEstrelas: { maiorAndar: { 1: 3 }, pagas: { '1:1': true }, batalhasPagas: { tes_1_1: true }, tentativas: { dia: 12345, usadas: { 1: 2 } } },
  }).torreEstrelas;
  assert.deepEqual(valido, { maiorAndar: { 1: 3 }, pagas: { '1:1': true }, batalhasPagas: { tes_1_1: true }, tentativas: { dia: 12345, usadas: { 1: 2 } } });
  assert.equal('torreEstrelas' in sanitizarIdleProgressao({}), false);
});

test('N324: após o load, concluirAndarTorreEstrelas não lança com nenhum sub-mapa string', () => {
  for (const campo of ['maiorAndar', 'pagas', 'batalhasPagas']) {
    const s = idleCorrompido((idle) => { idle.torreEstrelas = { maiorAndar: {}, pagas: {}, batalhasPagas: {}, [campo]: 'x' }; });
    const r = concluirAndarTorreEstrelas(s, 1, 1, { venceu: true }, { agoraMs: Date.now(), batalhaId: `tes_1_1_${campo}` });
    assert.equal(r.ok, true, campo);
    assert.equal(r.venceu, true, campo);
  }
  const agoraMs = Date.now();
  const s = idleCorrompido((idle) => { idle.torreEstrelas = { maiorAndar: {}, pagas: {}, batalhasPagas: {}, tentativas: { dia: Math.floor(agoraMs / 86400000), usadas: 'x' } }; });
  const r = concluirAndarTorreEstrelas(s, 1, 1, { venceu: true }, { agoraMs });
  assert.equal(r.ok, true);
  assert.equal(r.venceu, true);
});

test('N337: sanitizador reconstrói idle.incubadora; entrada com fim inválido é descartada; válida passa intacta', () => {
  const agora = Date.now();
  const out = sanitizarIdleProgressao({
    incubadora: { upgrades: 'x', chocando: 'x', historico: 'x' },
  }).incubadora;
  assert.deepEqual(out, { upgrades: 0, chocando: [], historico: [] });

  const ovo = { especie: 'Brasinha', tier: 2, origem: 'reproducao', forma: 'natural' };
  const out2 = sanitizarIdleProgressao({
    incubadora: {
      upgrades: 1,
      chocando: [
        { ovo, inicio: agora - 1000, fim: agora + 600000 },
        { ovo, inicio: agora - 1000, fim: 'lixo' },
        { ovo: null, inicio: agora, fim: agora + 1000 },
      ],
      historico: [{ especie: 'Brasinha' }, 'lixo', null],
    },
  }).incubadora;
  assert.equal(out2.upgrades, 1);
  assert.equal(out2.chocando.length, 1);
  assert.equal(out2.chocando[0].fim, agora + 600000);
  assert.deepEqual(out2.historico, [{ especie: 'Brasinha' }]);
  assert.equal('incubadora' in sanitizarIdleProgressao({}), false);
});

test('N337: após o load, o tick da Incubadora não lança e o ovo pronto choca', () => {
  const agora = Date.now();
  const s = idleCorrompido((idle) => { idle.incubadora = { upgrades: 0, chocando: 'x', historico: [] }; });
  // Linhas literais de atualizarIncubadora (regiao1-ui-idle.js:1203-1206):
  const emAndamento = s?.idle?.incubadora?.chocando;
  assert.doesNotThrow(() => { if (emAndamento?.length) emAndamento.some((x) => x?.ovo && Date.now() >= x.fim); });

  const ovo = { especie: 'Brasinha', tier: 2, origem: 'reproducao', forma: 'natural' };
  const s2 = idleCorrompido((idle) => {
    idle.incubadora = { upgrades: 0, chocando: [{ ovo, inicio: agora - 600000, fim: agora - 1000 }], historico: [] };
  });
  const antes = s2.idle.equipe.length;
  const est = estadoIncubadora(s2, agora);
  assert.ok(Number.isFinite(est.chocando[0].restanteMs));
  assert.equal(est.chocando[0].pronto, true);
  assert.equal(chocarProntos(s2, agora, () => 0.9).length, 1);
  assert.equal(s2.idle.equipe.length, antes + 1);
});

test('N360: sanitizador reconstrói os sub-mapas de revanches e preserva resultados-objeto; válido passa intacto', () => {
  const out = sanitizarIdleProgressao({
    revanches: { cooldowns: 'x', emAndamento: 'x', concluidas: 'x', craftsPagos: 'x' },
  }).revanches;
  assert.deepEqual(out, { cooldowns: {}, emAndamento: null, concluidas: {}, craftsPagos: {} });

  const resultado = { bossId: 'BOSS_E', vitoria: true, fragmentosGanhos: 1 };
  const out2 = sanitizarIdleProgressao({
    revanches: {
      cooldowns: { BOSS_E: 123456 },
      emAndamento: { batalhaId: 'rev_1', bossId: 'BOSS_E', iniciadaEm: 1000 },
      concluidas: { rev_1: resultado, lixo: 'x' },
      craftsPagos: { op1: { bossId: 'BOSS_E' }, lixo: 5 },
    },
  }).revanches;
  assert.deepEqual(out2.cooldowns, { BOSS_E: 123456 });
  assert.deepEqual(out2.emAndamento, { batalhaId: 'rev_1', bossId: 'BOSS_E', iniciadaEm: 1000 });
  assert.deepEqual(out2.concluidas, { rev_1: resultado });
  assert.deepEqual(out2.craftsPagos, { op1: { bossId: 'BOSS_E' } });
  assert.equal('revanches' in sanitizarIdleProgressao({}), false);
});

test('N360: após o load, concluirRevancheChefe não lança com cooldowns/concluidas string e o craft é idempotente', () => {
  for (const campo of ['cooldowns', 'concluidas']) {
    const s = idleCorrompido((idle) => {
      idle.revanches = { cooldowns: {}, emAndamento: null, concluidas: {}, craftsPagos: {}, [campo]: 'x' };
    });
    s.bossesDerrotados = { BOSS_E: true };
    const rev = revancheDe(s);
    rev.emAndamento = { batalhaId: `rev_${campo}`, bossId: 'BOSS_E', iniciadaEm: Date.now() };
    const r = concluirRevancheChefe(s, { batalhaId: `rev_${campo}`, vitoria: true, agoraMs: Date.now(), rng: () => 0.99 });
    assert.equal(r.ok, true, campo);
    assert.equal(r.jaPago, false, campo);
    assert.equal(s.idle.revanches.cooldowns.BOSS_E > 0, true, campo);
  }

  const s = idleCorrompido((idle) => {
    idle.revanches = { cooldowns: {}, emAndamento: null, concluidas: {}, craftsPagos: 'x' };
    idle.mochila = idle.mochila || {};
    idle.mochila.fragmentosChefe = { BOSS_E: 999 };
  });
  const c1 = craftarChefe(s, 'BOSS_E', { agoraMs: Date.now(), operacaoId: 'op1' });
  assert.equal(c1.ok, true);
  const c2 = craftarChefe(s, 'BOSS_E', { agoraMs: Date.now(), operacaoId: 'op1' });
  assert.equal(c2.ok, true);
  assert.equal(c2.jaAplicado, true);
});

test('N312: resgatarDiaria rejeita modelo desconhecido e normaliza o ouro; resgate legado válido continua pagando', () => {
  const dia = diaHoje();
  const s = idleCorrompido((idle) => {
    idle.diarias = { dia, modelo: 'x', marcosResgatados: {}, itens: [{ id: 'dm_x', titulo: 't', tipo: 'batalhas', meta: 1, painel: '', acaoRotulo: '', progresso: 1, resgatada: false, gold: 50 }] };
  });
  s.recompensas.gold = 100;
  assert.equal(resgatarDiaria(s, 'dm_x', dia * 86400000 + 1000), null);
  assert.equal(s.recompensas.gold, 100);

  // Ouro ausente não vira NaN no save legado (modelo ausente).
  const s2 = idleCorrompido((idle) => {
    idle.diarias = { dia, modelo: undefined, marcosResgatados: {}, itens: [{ id: 'dm_sem_gold', titulo: 't', tipo: 'batalhas', meta: 1, painel: '', acaoRotulo: '', progresso: 1, resgatada: false }] };
  });
  s2.recompensas.gold = 100;
  assert.notEqual(resgatarDiaria(s2, 'dm_sem_gold', dia * 86400000 + 1000), null);
  assert.equal(s2.recompensas.gold, 100);
  assert.ok(Number.isFinite(s2.recompensas.gold));

  // Resgate legado válido continua pagando o ouro.
  const s3 = idleCorrompido((idle) => {
    idle.diarias = { dia, modelo: undefined, marcosResgatados: {}, itens: [{ id: 'dm_ok', titulo: 't', tipo: 'batalhas', meta: 1, painel: '', acaoRotulo: '', progresso: 1, resgatada: false, gold: 50 }] };
  });
  s3.recompensas.gold = 100;
  assert.notEqual(resgatarDiaria(s3, 'dm_ok', dia * 86400000 + 1000), null);
  assert.equal(s3.recompensas.gold, 150);

  // Modelo reputacao continua retornando null.
  const s4 = idleCorrompido((idle) => {
    idle.diarias = { dia, modelo: 'reputacao', marcosResgatados: {}, itens: [{ id: 'dm_rep', titulo: 't', tipo: 'batalhas', meta: 1, painel: '', acaoRotulo: '', progresso: 1, resgatada: false, gold: 50 }] };
  });
  assert.equal(resgatarDiaria(s4, 'dm_rep', dia * 86400000 + 1000), null);
});

test('N312: resgatarDiaria com gold string soma em vez de concatenar (save não-sanitizado)', () => {
  const dia = diaHoje();
  const idle = criarEstadoIdle();
  idle.diarias = { dia, modelo: undefined, marcosResgatados: {}, itens: [{ id: 'dm_str', titulo: 't', tipo: 'batalhas', meta: 1, painel: '', acaoRotulo: '', progresso: 1, resgatada: false, gold: '5' }] };
  const s = { recompensas: { gold: 100, diamantes: 0, xp: 0 }, idle };
  assert.notEqual(resgatarDiaria(s, 'dm_str', dia * 86400000 + 1000), null);
  assert.equal(s.recompensas.gold, 105);
  assert.equal(typeof s.recompensas.gold, 'number');
});
