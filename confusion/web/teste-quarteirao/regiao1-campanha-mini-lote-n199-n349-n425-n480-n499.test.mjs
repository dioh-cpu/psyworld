import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPITULOS_CAMPANHA_MINI, campanhaMiniDe, iniciarFaseCampanhaMini,
  concluirFaseCampanhaMini, concederDropsRepeticaoMini, concederReliquiaCampanha,
  coletarBauFase, FASES_CAMPANHA_POR_ID,
} from './regiao1-campanha-mini-regras.js';
import { acumularPremiosHunt, criarPremiosHuntVazio } from './regiao1-idle-hunts-regras.js';

// Lote Campanha Mini (N199, N349, N425, N480, N499). Só regras: este arquivo
// NÃO importa regiao1-reliquias-regras.js nem a UI, para o fallback do N425
// não ser mascarado pelo gerador real de relíquias.
const agoraMs = Date.UTC(2026, 0, 10); // evento de Halloween inativo
const vitoria = { venceu: true, classes: {}, elementos: {}, todosVivos: true };
const novo = () => ({ idle: {}, recompensas: { gold: 0, diamantes: 0, xp: 0 } });
const fila = (...seq) => () => seq.shift() ?? 0.99;
function liberar(save) {
  const cm = campanhaMiniDe(save);
  for (const cap of CAPITULOS_CAMPANHA_MINI.slice(0, 2)) {
    for (const fase of cap.fases) cm.fases[fase.id] = { vencida: true, estrelas: 3, concluidas: 1 };
  }
  return cm;
}
function jogar(save, id, rng, batalhaId = id, resumo = vitoria) {
  const inicio = iniciarFaseCampanhaMini(save, id, { agoraMs, batalhaId });
  assert.equal(inicio.ok, true);
  return concluirFaseCampanhaMini(save, id, resumo, { agoraMs, batalhaId: inicio.batalhaId, rng });
}
function bolsaCheia(save) {
  const bolsa = Array.from({ length: 200 }, (_, i) => ({ id: `item-${i}` }));
  save.idle.reliquias = { bolsa, equipadas: {}, predefinicoes: {}, capacidade: 200, poReforco: 0, seq: 200 };
  return save.idle.reliquias;
}

// O guard das 5 vagas é pré-entrada. Isole o comportamento do pós-batalha
// quando o estoque fica cheio entre iniciar e creditar os prêmios.
function vencerComBolsaLotadaNoResultado(save, id, rng) {
  const inicio = iniciarFaseCampanhaMini(save, id, { agoraMs, batalhaId: id });
  assert.equal(inicio.ok, true);
  bolsaCheia(save);
  return concluirFaseCampanhaMini(save, id, vitoria, { agoraMs, batalhaId: inicio.batalhaId, rng });
}

// ---- N199: drop de relíquia some em silêncio com a bolsa cheia ----
test('N199: vitória 1-1 com bolsa cheia registra a relíquia perdida (não some em silêncio)', () => {
  const save = novo();
  const res = vencerComBolsaLotadaNoResultado(save, '1-1', fila(0.99, 0));
  assert.equal(res.venceu, true);
  assert.equal(res.premios.reliquias.length, 0);
  assert.deepEqual(res.premios.reliquiasSemVaga, { comum: 1 });
  assert.equal(save.idle.reliquias.bolsa.length, 200);
});

test('N15: a relíquia garantida fica pendente quando a bolsa enche durante a luta', () => {
  const save = novo();
  liberar(save);
  const res = vencerComBolsaLotadaNoResultado(save, '1-5', fila(0.99, 0.5));
  assert.equal(res.venceu, true);
  assert.equal(res.premios.reliquias.length, 0);
  assert.equal(res.premios.reliquiaPendente, true);
  assert.equal(save.idle.campanhaMini.reliquiasPendentes['1-5'], true);
  assert.deepEqual(res.premios.reliquiasSemVaga, { incomum: 1 });
});

test('N199: repetição (concederDropsRepeticaoMini) com bolsa cheia registra a perda', () => {
  const save = novo();
  bolsaCheia(save);
  const fase = FASES_CAMPANHA_POR_ID['1-1'];
  const r = concederDropsRepeticaoMini(save, fase, vitoria, { batalhaId: 'n199-rep', agoraMs, rng: fila(0.99, 0) });
  assert.equal(r.ok, true);
  assert.equal(r.premios.reliquias.length, 0);
  assert.deepEqual(r.premios.reliquiasSemVaga, { comum: 1 });
});

test('N199: hunt acumula reliquiasSemVaga no resumo do ciclo', () => {
  const acc = acumularPremiosHunt(criarPremiosHuntVazio(), { reliquiasSemVaga: { comum: 1 } });
  assert.deepEqual(acc.reliquiasSemVaga, { comum: 1 });
  const acc2 = acumularPremiosHunt(acc, { reliquiasSemVaga: { comum: 1, incomum: 1 } });
  assert.deepEqual(acc2.reliquiasSemVaga, { comum: 2, incomum: 1 });
});

test('N199/controle: com espaço na bolsa o drop é creditado e não há reliquiasSemVaga', () => {
  const save = novo();
  const res = jogar(save, '1-1', fila(0.99, 0));
  assert.equal(res.premios.reliquias.length, 1);
  assert.equal(res.premios.reliquiasSemVaga, undefined);
});

// ---- N349: ciclo de Hunt credita antes de marcar o batalhaId ----
test('N349: ciclo com mochila.ovos corrompida marca o batalhaId e paga uma vez; retry não re-paga', () => {
  const save = novo();
  save.idle.mochila = { ovos: 'x' }; // vetor N171, corrigido pelo N512: o ovo é concedido sem lançar
  const fase = FASES_CAMPANHA_POR_ID['1-1'];
  const r = concederDropsRepeticaoMini(save, fase, vitoria, { batalhaId: 'b349', agoraMs, rng: () => 0 });
  assert.equal(r.ok, true);
  assert.equal(r.premios.ovos, 1);
  assert.equal(campanhaMiniDe(save).batalhasPagas.b349, true);
  assert.ok(save.recompensas.gold > 0);
  assert.equal(save.idle.mochila.ovos.length, 1);
  // Retry do mesmo batalhaId: jaPago, sem re-pagar ouro nem ovo.
  const gold1 = save.recompensas.gold;
  const retry = concederDropsRepeticaoMini(save, fase, vitoria, { batalhaId: 'b349', agoraMs, rng: () => 0 });
  assert.equal(retry.jaPago, true);
  assert.equal(save.recompensas.gold, gold1);
  assert.equal(save.idle.mochila.ovos.length, 1);
});

test('N349/controle: ciclo sem falha marca e paga uma vez', () => {
  const save = novo();
  const fase = FASES_CAMPANHA_POR_ID['1-1'];
  const r = concederDropsRepeticaoMini(save, fase, vitoria, { batalhaId: 'b349-ok', agoraMs, rng: () => 0.99 });
  assert.equal(r.ok, true);
  assert.equal(campanhaMiniDe(save).batalhasPagas['b349-ok'], true);
  assert.ok(save.recompensas.gold > 0);
});

// ---- N425: concederReliquiaCampanha (fallback) cunha id duplicado ----
test('N425: fallback sem gerador registrado não cunha id já em uso na bolsa', () => {
  const save = {
    idle: {
      reliquias: { bolsa: [{ id: 'rel_1' }], equipadas: {}, predefinicoes: {}, capacidade: 200, poReforco: 0, seq: 0 },
    },
    recompensas: { gold: 0, diamantes: 0, xp: 0 },
  };
  const r = concederReliquiaCampanha(save, { elemento: 'planta', raridade: 'comum' });
  assert.equal(r.ok, true);
  assert.equal(r.reliquia.id, 'rel_2');
  assert.deepEqual(save.idle.reliquias.bolsa.map((x) => x.id), ['rel_1', 'rel_2']);
});

test('N425: fallback pula vários ids ocupados em sequência', () => {
  const save = {
    idle: {
      reliquias: { bolsa: [{ id: 'rel_1' }, { id: 'rel_2' }, { id: 'rel_3' }], equipadas: {}, predefinicoes: {}, capacidade: 200, poReforco: 0, seq: 0 },
    },
    recompensas: { gold: 0, diamantes: 0, xp: 0 },
  };
  const r = concederReliquiaCampanha(save, { elemento: 'planta', raridade: 'comum' });
  assert.equal(r.reliquia.id, 'rel_4');
});

// ---- N480: um mesmo resultado não credita a fase duas vezes ----
test('N480: repetir a conclusão após recarregar não duplica a recompensa', () => {
  const save = criarEstadoInicial();
  const primeira = jogar(save, '1-1', () => 0, 'b480');
  assert.equal(primeira.venceu, true);
  assert.equal(save.recompensas.gold, 1000);
  assert.equal(campanhaMiniDe(save).batalhasPagas.b480, true);

  const rec = desserializarEstado(serializarEstado(save));
  const premiosAntes = structuredClone(rec.recompensas);
  const retry = concluirFaseCampanhaMini(rec, '1-1', vitoria, {
    batalhaId: 'b480', agoraMs, rng: () => assert.fail('O resultado já foi pago'),
  });
  assert.equal(retry.jaPago, true);
  assert.deepEqual(rec.recompensas, premiosAntes);
});

test('N480/controle: vitória sem falha marca e paga uma vez', () => {
  const save = novo();
  const res = jogar(save, '1-1', () => 0, 'b480-ok');
  assert.equal(res.venceu, true);
  assert.equal(campanhaMiniDe(save).batalhasPagas['b480-ok'], true);
  assert.equal(save.recompensas.gold, 1000);
});

// ---- N499: coletar baú marca como coletado antes de creditar ----
test('N499: throw no crédito não marca o baú como coletado; retry paga', () => {
  const save = novo();
  liberar(save);
  save.recompensas = 'x'; // darPocao/adicionarEssencia não chega; diamantes lança antes
  assert.throws(() => coletarBauFase(save, '1-1'), TypeError);
  assert.equal(campanhaMiniDe(save).bausFasePagos['1-1'], undefined);
  save.recompensas = { gold: 0, diamantes: 0, xp: 0 };
  const retry = coletarBauFase(save, '1-1');
  assert.equal(retry.ok, true);
  assert.equal(save.recompensas.diamantes, 20);
  assert.equal(campanhaMiniDe(save).bausFasePagos['1-1'], true);
  assert.equal(coletarBauFase(save, '1-1').jaColetado, true);
});

test('N499/controle: baú normal coleta e paga uma vez', () => {
  const save = novo();
  liberar(save);
  const r = coletarBauFase(save, '1-1');
  assert.equal(r.ok, true);
  assert.equal(save.recompensas.diamantes, 20);
  assert.equal(coletarBauFase(save, '1-1').jaColetado, true);
});
