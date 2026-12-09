import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { saldoTicketsBanner } from './regiao1-exp-regras.js';

test('Mochila mostra o mesmo saldo semanal que o banner em um save com créditos antigos', () => {
  const save = criarEstadoInicial();
  save.idle = {
    exp: { tickets:2, ticketsSemanais:3, ticketsPorBanner:{ permanente:55, semanal:4 } },
    hw: { tickets:5 },
  };
  const reload = desserializarEstado(serializarEstado(save));
  const antes = structuredClone(reload);
  assert.equal(saldoTicketsBanner(reload, 'semanal'), 7);
  assert.equal(saldoTicketsBanner(reload, 'permanente'), 2, 'o Permanente legado não é somado');
  assert.equal(saldoTicketsBanner(reload, 'tematico'), 5, 'o Sazonal de Halloween não se mistura');
  const ui = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(ui, /nome: 'Tickets Semanais', cat: 'Banner', qtd: saldoTicketsBanner\(save, 'semanal'\)/);
  assert.deepEqual(reload, antes);
});
