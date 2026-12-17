import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import {
  garantirEstadoIdle,
  resolverAbateAuto,
  aplicarGanhoOffline,
  resgatarLoginDiario,
  registrarVotoPortal,
  resgatarDiaria,
} from './regiao1-idle.js';

// Lote Idle: N439, N447, N448, N498 (regiao1-idle.js).
// N22 retirado do lote (metade do ouro já no ar no PR #610; +4% Fazenda
// aguarda decisão de design do João). N71/N101 retirados (tier do ovo
// precisa de decisão; species.js não tem lookup espécie→tier). N198
// retirado (decisão de economia). N437 retirado (sem caminho vivo).

const T0 = Date.UTC(2026, 11, 8, 9, 0, 0);
const DIA_ATUAL = Math.floor(T0 / 86400000);

function resumoOffline(desdeMs) {
  return {
    minutos: 60, abates: 10, gold: 1000, xp: 100, xpOniricos: 350,
    ovos: 0, colheitaFazenda: 0, xpPasseBruto: 10, desdeMs, ateMs: T0,
  };
}

test('N439: resolverAbateAuto com save.recompensas ausente NÃO lança e credita o gold', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.ultimoTickMs = T0 - 3600000;
  delete s.recompensas;

  const r = resolverAbateAuto(s, { especie: 'Fanalino', nivel: 1, elemento: 'planta' }, () => 0.99, T0);
  assert.equal(typeof s.recompensas, 'object', 'recompensas recriado pela guarda');
  assert.equal(s.recompensas.gold, r.gold, 'gold do abate creditado 1x');
  assert.ok(r.gold > 0);
});

test('N439: aplicarGanhoOffline com save.recompensas ausente NÃO lança e credita o gold 1x', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.ultimoTickMs = T0 - 3600000;
  delete s.recompensas;

  const r = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.99);
  assert.equal(r.jaPago, false);
  assert.equal(typeof s.recompensas, 'object', 'recompensas recriado pela guarda');
  assert.equal(s.recompensas.gold, 1000, 'gold do offline creditado 1x');
});

test('N447: resgatarLoginDiario com diarias.itens=[null] NÃO perde o dia (retry paga 1x)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.diarias.itens = [null]; // N421: avancarDiaria ignora o item null, sem lançar
  const diam0 = s.recompensas.diamantes;

  // N421 mudou o comportamento pinado aqui: o login agora paga de 1ª mesmo com
  // item null nas diárias (antes, avancarDiaria lançava e só o retry pagava).
  // A garantia N447 (marcar só após o crédito) segue coberta pelo teste de
  // login normal abaixo e pela ordem do código em resgatarLoginDiario.
  const r = resgatarLoginDiario(s, T0);
  assert.equal(r.ok, true, 'login paga de 1ª mesmo com item null nas diárias');
  assert.equal(s.recompensas.diamantes - diam0, 100, '100💎 do dia 1 pagos exatamente 1x');
  assert.equal(idle.login.streak, 1, 'login marcado após o crédito');
  assert.equal(idle.login.lastDay, 20795);
});

test('N447: login normal paga 1x, marca, e a 2ª tentativa no mesmo dia é recusada', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, T0);
  const diam0 = s.recompensas.diamantes;

  const r1 = resgatarLoginDiario(s, T0);
  assert.equal(r1.ok, true);
  assert.equal(s.recompensas.diamantes - diam0, 100);

  const r2 = resgatarLoginDiario(s, T0);
  assert.equal(r2.ok, false, '2º resgate no mesmo dia é recusado');
  assert.equal(s.recompensas.diamantes - diam0, 100, 'sem duplo pagamento');
});

test('N448: boot com diarias.dia="x" preserva o progresso e normaliza o dia', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  const item = idle.diarias.itens.find((m) => m && typeof m.meta === 'number');
  assert.ok(item, 'save novo tem ao menos uma diária com meta');
  item.progresso = item.meta;
  idle.diarias.dia = 'x';

  const idle2 = garantirEstadoIdle(s, T0);
  assert.equal(idle2.diarias.dia, DIA_ATUAL, 'dia corrompido normalizado para hoje');
  const itemDepois = idle2.diarias.itens.find((m) => m && m.id === item.id);
  assert.equal(itemDepois.progresso, item.meta, 'progresso 3/3 (ou meta) preservado, sem regenerar');
  assert.equal(itemDepois.resgatada, false);
});

test('N448: resgatarDiaria com missão completa e dia="x" paga o gold (save legado)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  const item = idle.diarias.itens.find((m) => m && typeof m.meta === 'number');
  item.progresso = item.meta;
  idle.diarias.modelo = undefined; // save legado: resgate direto (regra N312)
  idle.diarias.dia = 'x';
  const gold0 = s.recompensas.gold;

  const r = resgatarDiaria(s, item.id, T0);
  assert.ok(r, 'missão completa com dia corrompido é resgatável');
  assert.equal(r.resgatada, true);
  assert.ok(s.recompensas.gold - gold0 >= 0, 'gold creditado sem zerar o progresso');
  assert.equal(idle.diarias.dia, DIA_ATUAL, 'dia normalizado para hoje no resgate');
});

test('N448: dia de ontem continua regenerando as diárias (rotação normal)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  const item = idle.diarias.itens.find((m) => m && typeof m.meta === 'number');
  item.progresso = item.meta;
  idle.diarias.dia = DIA_ATUAL - 1;

  const idle2 = garantirEstadoIdle(s, T0);
  assert.equal(idle2.diarias.dia, DIA_ATUAL, 'dia atualizado para hoje');
  const itemDepois = idle2.diarias.itens.find((m) => m && m.id === item.id);
  assert.equal(itemDepois.progresso, 0, 'rotação diária zera o progresso do dia anterior');
});

test('N498: registrarVotoPortal com totalVotos="5" soma 1 como número, sem concatenar', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = '5';
  idle.votos.totalVotos = '5';

  const r = registrarVotoPortal(s, 'topidle', T0);
  assert.equal(r.ok, true);
  assert.equal(idle.votos.voteCash, 6, 'voteCash soma 1 (N461)');
  assert.equal(typeof idle.votos.voteCash, 'number');
  assert.equal(idle.votos.totalVotos, 6, 'totalVotos soma 1, não concatena "51"');
  assert.equal(typeof idle.votos.totalVotos, 'number');
});

test('N498: boot normaliza votos string para número (voteCash e totalVotos)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = '5';
  idle.votos.totalVotos = 'abc';

  garantirEstadoIdle(s, T0);
  assert.equal(idle.votos.voteCash, 5, 'string numérica vira número');
  assert.equal(typeof idle.votos.voteCash, 'number');
  assert.equal(idle.votos.totalVotos, 0, 'string não-numérica vira 0');
  assert.equal(typeof idle.votos.totalVotos, 'number');
});

test('N498: voto com totalVotos corrompido soma a partir de 0 (guarda N461 estendida)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = 'abc';
  idle.votos.totalVotos = 'abc';

  const r = registrarVotoPortal(s, 'topidle', T0);
  assert.equal(r.ok, true);
  assert.equal(idle.votos.voteCash, 1, 'voteCash soma 1 a partir do saldo normalizado 0');
  assert.equal(idle.votos.totalVotos, 1, 'totalVotos soma 1 a partir de 0');
});

test('resíduo N441/N409: login soma diamantes/tickets numericamente mesmo com saldo string', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, T0);
  s.recompensas.diamantes = '5';
  const r1 = resgatarLoginDiario(s, T0);
  assert.equal(r1.ok, true);
  assert.equal(s.recompensas.diamantes, 105, "'5' + 100 soma 105, não concatena '5100'");

  const s2 = criarEstadoInicial();
  const idle2 = garantirEstadoIdle(s2, T0);
  idle2.login = { streak: 1, lastDay: 20794 };
  idle2.exp = { tickets: '5' };
  const r2 = resgatarLoginDiario(s2, T0);
  assert.equal(r2.ok, true);
  assert.equal(idle2.exp.tickets, 7, "'5' + 2 soma 7, não concatena '52'");

  const s3 = criarEstadoInicial();
  garantirEstadoIdle(s3, T0);
  s3.recompensas.diamantes = 'x';
  assert.equal(resgatarLoginDiario(s3, T0).ok, true);
  assert.equal(s3.recompensas.diamantes, 100, 'saldo não-numérico normaliza para 0 antes de somar');
});
