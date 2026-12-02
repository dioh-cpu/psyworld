import test from 'node:test';
import assert from 'node:assert/strict';
import { renderRecursosHud, saldosTicketsHud } from './regiao1-recursos-hud.js';

test('carteira mostra tipos canônicos mesmo zerados, sem criar saldo ou confundir moedas', () => {
  const s = Object.freeze({ expansao: Object.freeze({ tickets: 999 }) });
  assert.deepEqual(saldosTicketsHud(s), {
    invocacao: [['Permanente',0],['Semanal',0],['Quinzenal',0],['Mensal',0],['Halloween (sazonal)',0]],
    torres: [['Torre de Halloween',0]],
  });
  assert.doesNotMatch(renderRecursosHud(s), /999|Tickets do Passe/);
  assert.match(renderRecursosHud(s), /<details class="cw-tickets-hud"><summary/);
  assert.equal(s.idle, undefined);
});

test('carteira distingue tickets de invocação dos tickets por Torre, sem agregar ou duplicar', () => {
  const s = { recompensas: {gold:1234, diamantes:321}, idle: {
    exp:{tickets:11,ticketsSemanais:12,ticketsQuinzenais:13,ticketsMensais:14},
    hw:{tickets:15,torre:{tickets:16}},
    torres:{tickets:{chama:17,desconhecida:9999}},
  } };
  assert.deepEqual(saldosTicketsHud(s), {
    invocacao: [['Permanente',11],['Semanal',12],['Quinzenal',13],['Mensal',14],['Halloween (sazonal)',15]],
    torres: [['Torre de Halloween',16],['Torre da Chama',17]],
  });
  assert.match(renderRecursosHud(s), /1\.234/);
  assert.doesNotMatch(renderRecursosHud(s), /9\.999/);
});
