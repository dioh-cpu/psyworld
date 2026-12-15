import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import {
  garantirEstadoIdle,
  aplicarGanhoOffline,
  chocarOvo,
  chocarPrimeiroOvo,
  infoReputacaoDiaria,
  registrarVotoPortal,
  resgatarLojaVoto,
} from './regiao1-idle.js';
import { derrotasPagasDe, saldoFragmentoSonho } from './regiao1-regras-sonho.js';

// Lote Idle: N345, N422, N424, N461 (regiao1-idle.js).
// N198 foi retirado do lote (decisão de design/economia do João pendente).

const T0 = Date.UTC(2026, 11, 8, 9, 0, 0);

function resumoOffline(desdeMs) {
  return {
    minutos: 60, abates: 10, gold: 1000, xp: 100, xpOniricos: 350,
    ovos: 1, colheitaFazenda: 0, xpPasseBruto: 10, desdeMs, ateMs: T0,
  };
}

test('N345: retry do ganho offline com mochila.ovos corrompida NÃO re-paga (marcar antes de creditar)', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.ultimoTickMs = T0 - 3600000;
  idle.mochila.ovos = 'x'; // save corrompido: o N506 normaliza ovos para [] antes do push
  const gold0 = s.recompensas.gold;
  const loteId = `offline:${T0 - 3600000}:${T0}`;

  // 1ª chamada completa sem lançar (N506) e credita o gold uma só vez.
  const r1 = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.99);
  assert.equal(r1.jaPago, false, '1ª chamada não é retry');
  assert.equal(s.recompensas.gold - gold0, 1000, '1ª chamada credita o gold 1x');
  assert.equal(derrotasPagasDe(s).ids[loteId], true, 'o lote já está marcado como pago');
  assert.equal(idle.mochila.ovos.length, 1, 'o ovo do período é concedido');

  // Retry do mesmo lote: cai no early-return jaPago, sem re-creditar.
  const r2 = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.99);
  assert.equal(r2.jaPago, true, 'retry do mesmo loteId retorna jaPago');
  assert.equal(s.recompensas.gold - gold0, 1000, 'retry NÃO re-credita o gold');
  assert.equal(idle.mochila.ovos.length, 1, 'retry NÃO re-concede o ovo');
});

test('N345: ganho offline normal continua dropando fragmentos de sonho (1% por abate)', () => {
  // Regressão: marcar o lote antes do crédito não pode zerar o drop de
  // fragmentos da primeira passagem (o retry é barrado pelo early-return).
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.ultimoTickMs = T0 - 3600000;
  const r1 = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.002);
  assert.equal(r1.jaPago, false);
  assert.equal(r1.fragmentosSonho.totalDropado, 10, '1% por abate: todos os 10 abates dropam com rng 0.002');
  assert.equal(saldoFragmentoSonho(s, 'inseto'), 10);
  const r2 = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.002);
  assert.equal(r2.jaPago, true);
  assert.equal(saldoFragmentoSonho(s, 'inseto'), 10, 'retry não dropa de novo');
});

test('N345: retry com diarias.itens=[null] também não re-paga (guarda de regressão)', () => {
  // Vetor diárias: antes do fix N421, avancarDiaria lançava com item null
  // DEPOIS da marcação feita por aplicarDropsOfflineFragmentos, então o retry
  // já era jaPago. Com o N421 a 1ª chamada completa SEM lançar (o null é
  // tolerado); a garantia guardada aqui — gold 1x, retry jaPago sem
  // re-creditar — continua a mesma. (Precedente N447: teste que pinava o
  // throw antigo, atualizado para o novo comportamento.)
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.ultimoTickMs = T0 - 3600000;
  idle.diarias.itens = [null];
  const gold0 = s.recompensas.gold;

  const r1 = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.99);
  assert.equal(r1.jaPago, false, '1ª chamada completa sem lançar e não é retry');
  assert.equal(s.recompensas.gold - gold0, 1000, '1ª chamada credita o gold 1x');
  const r2 = aplicarGanhoOffline(s, resumoOffline(T0 - 3600000), 'Fanalino', T0, () => 0.99);
  assert.equal(r2.jaPago, true, 'retry do mesmo loteId retorna jaPago');
  assert.equal(s.recompensas.gold - gold0, 1000, 'retry NÃO re-credita o gold');
});

test('N422: chocarOvo recusa ovo não-objeto ou sem espécie válida, sem criar membro nem tocar no Codex', () => {
  for (const ovo of ['ovo-string', 123, { especie: 123, forma: 'natural' }, { forma: 'natural' }, { especie: '   ' }]) {
    const s = criarEstadoInicial();
    const idle = garantirEstadoIdle(s, T0);
    const equipeAntes = idle.equipe.length;
    const r = chocarOvo(s, ovo, () => 0.99);
    assert.equal(r.ok, false, `ovo ${JSON.stringify(ovo)} deve ser recusado`);
    assert.equal(idle.equipe.length, equipeAntes, 'nenhum membro novo na equipe');
    assert.equal(Object.prototype.hasOwnProperty.call(idle.codex.especies, 'undefined'), false, 'Codex sem chave undefined');
    assert.equal(Object.prototype.hasOwnProperty.call(idle.codex.especies, '123'), false, 'Codex sem chave 123');
  }
});

test('N422: ovo-objeto válido continua chocando; ovo de Passe com elenco e sem espécie continua permitido', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  const r = chocarOvo(s, { especie: 'Fanalino', forma: 'natural' }, () => 0.99);
  assert.equal(r.ok, true);
  assert.equal(r.onirico.especie, 'Fanalino');

  const s2 = criarEstadoInicial();
  garantirEstadoIdle(s2, T0);
  const rp = chocarOvo(s2, { tipo: 'ovoT5', elenco: ['Fanalino', 'Brasinha'], forma: 'natural' }, () => 0.99);
  assert.equal(rp.ok, true, 'ovo de Passe com elenco choca pelo pool');
  assert.equal(rp.onirico.especie, 'Brasinha');
});

test('N422: chocarPrimeiroOvo descarta o ovo corrompido (shift) sem criar membro', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.mochila.ovos = ['ovo-string', { especie: 'Fanalino', forma: 'natural' }];
  const r = chocarPrimeiroOvo(s, () => 0.99);
  assert.equal(r.ok, false, 'ovo corrompido é recusado');
  assert.equal(idle.mochila.ovos.length, 1, 'o ovo corrompido saiu da mochila (shift)');
  assert.equal(idle.mochila.ovos[0].especie, 'Fanalino', 'o ovo válido continua na mochila');
  assert.ok(!idle.equipe.some((m) => m.especie === undefined), 'nenhum membro sem espécie');
});

test('N424: infoReputacaoDiaria ignora item null em diarias.itens', () => {
  const info = infoReputacaoDiaria({
    diarias: { modelo: 'reputacao', itens: [null, { id: 'dm_login_1', progresso: 1 }] },
  });
  assert.ok(info, 'não lança com item null');
  assert.equal(info.pontos, 20, 'conta só o item válido (1 concluída = 20 pontos)');
  assert.equal(info.marcos[0].pronto, true, 'marco de 20 pontos pronto');

  const soNull = infoReputacaoDiaria({ diarias: { modelo: 'reputacao', itens: [null, null] } });
  assert.equal(soNull.pontos, 0, 'só nulls = 0 pontos');

  assert.equal(infoReputacaoDiaria({ diarias: { modelo: 'legado', itens: [null] } }), null, 'modelo diferente de reputacao retorna null');
});

test('N461: resgatarLojaVoto com voteCash corrompido recusa e normaliza o saldo para 0', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = 'abc';
  const diam0 = s.recompensas.diamantes;

  const r1 = resgatarLojaVoto(s, 'diamantes');
  assert.equal(r1.ok, false, 'saldo corrompido não compra');
  assert.equal(s.recompensas.diamantes, diam0, 'nenhum diamante creditado');
  assert.equal(idle.votos.voteCash, 0, 'saldo normalizado para inteiro 0 (não NaN)');

  const r2 = resgatarLojaVoto(s, 'diamantes');
  assert.equal(r2.ok, false, '2ª tentativa também é recusada');
  assert.equal(s.recompensas.diamantes, diam0);
  assert.equal(idle.votos.voteCash, 0);
});

test('N461: voteCash NaN também é recusado; string numérica é preservada como valor', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = NaN;
  assert.equal(resgatarLojaVoto(s, 'diamantes').ok, false);
  assert.equal(idle.votos.voteCash, 0);

  const s2 = criarEstadoInicial();
  const idle2 = garantirEstadoIdle(s2, T0);
  idle2.votos.voteCash = '5';
  const diam0 = s2.recompensas.diamantes;
  const r = resgatarLojaVoto(s2, 'diamantes');
  assert.equal(r.ok, true, 'saldo "5" vale 5 e compra');
  assert.equal(idle2.votos.voteCash, 3, 'débito de 2 sobre o saldo normalizado');
  assert.equal(s2.recompensas.diamantes - diam0, 40);
});

test('N461: registrarVotoPortal com saldo corrompido soma a partir de 0', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = 'abc';
  const r = registrarVotoPortal(s, 'topidle', T0);
  assert.equal(r.ok, true);
  assert.equal(idle.votos.voteCash, 1, 'voto soma 1 a partir do saldo normalizado 0');
  assert.equal(typeof idle.votos.voteCash, 'number');
});

test('N432: resgatarLojaVoto credita antes de debitar — falha no crédito não consome Vote Cash', () => {
  // Carteira congelada: o crédito lança e o débito não pode acontecer.
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s, T0);
  idle.votos.voteCash = 5;
  s.recompensas = Object.freeze({ gold: 0, diamantes: 10, xp: 0 });
  const r1 = resgatarLojaVoto(s, 'diamantes');
  assert.equal(r1.ok, false, 'crédito impossível recusa a compra');
  assert.equal(idle.votos.voteCash, 5, 'Vote Cash intacto para o retry');
  assert.equal(s.recompensas.diamantes, 10, 'nenhum diamante creditado');

  // Mochila não-extensível: o ovo não entra e o débito não acontece.
  const s2 = criarEstadoInicial();
  const idle2 = garantirEstadoIdle(s2, T0);
  idle2.votos.voteCash = 5;
  idle2.mochila.ovos = Object.freeze([]);
  const r2 = resgatarLojaVoto(s2, 'ovo_evento');
  assert.equal(r2.ok, false, 'ovo impossível recusa a compra');
  assert.equal(idle2.votos.voteCash, 5, 'Vote Cash intacto para o retry');

  // Diamantes em string somam como número, sem concatenar ('5' + 40 ≠ '540').
  const s3 = criarEstadoInicial();
  const idle3 = garantirEstadoIdle(s3, T0);
  idle3.votos.voteCash = 5;
  s3.recompensas.diamantes = '5';
  const r3 = resgatarLojaVoto(s3, 'diamantes');
  assert.equal(r3.ok, true);
  assert.equal(s3.recompensas.diamantes, 45, 'diamantes normalizados antes de creditar');
  assert.equal(idle3.votos.voteCash, 3, 'débito único após o crédito');
});
