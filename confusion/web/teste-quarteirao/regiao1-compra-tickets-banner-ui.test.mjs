import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_BANNERS, comprarPacoteBanner, saldoTicketsBanner } from './regiao1-exp-regras.js';
import { instalarEscapeCompraTickets, rotuloChancesBanner as rotulo } from './regiao1-compra-tickets-banner-ui.js';

// O rótulo do modal usa a mesma função pura que a UI renderiza.
test('rótulo de chances do modal mostra T6 quando o banner tem T6', () => {
  assert.equal(rotulo(CATALOGO_BANNERS.semanal), '200 💎 · 4% T5 · 1% T6');
  assert.equal(rotulo(CATALOGO_BANNERS.tematico), '250 💎 · 4% T5 · 1% T6');
  assert.equal(rotulo(CATALOGO_BANNERS.permanente), '100 💎 · 5% T5');
  assert.equal(rotulo({ custoUnitario: 200, chanceT5Pct: 3, chanceT6Pct: 0 }), '200 💎 · 3% T5');
});

test('N56: banners encerrados não vendem tickets e preservam saldo legado', () => {
  const save = { recompensas: { diamantes: 10000 }, idle: { exp: { ticketsMensais: 6, ticketsQuinzenais: 7 } } };
  for (const [tipo, saldo] of [['mensal', 6], ['quinzenal', 7]]) {
    assert.equal(comprarPacoteBanner(save, tipo, 10).ok, false);
    assert.equal(save.recompensas.diamantes, 10000);
    assert.equal(saldoTicketsBanner(save, tipo), saldo);
  }
});

test('Escape fecha só a compra aberta, mesmo sem foco dentro dela', () => {
  const teclas = new EventTarget();
  const dlg = Object.assign(new EventTarget(), { open: true, fechadas: 0,
    close() {
      this.open = false;
      this.fechadas++;
      this.dispatchEvent(new Event('close'));
    },
  });
  instalarEscapeCompraTickets(dlg, teclas);
  const enviar = (key) => {
    const evento = Object.assign(new Event('keydown', { cancelable: true }), { key });
    teclas.dispatchEvent(evento);
    return evento.defaultPrevented;
  };
  assert.equal(enviar('Enter'), false);
  assert.equal(enviar('Escape'), true);
  assert.equal(dlg.fechadas, 1);
  dlg.open = true;
  assert.equal(enviar('Escape'), false); // callback removido no evento close
  assert.equal(dlg.fechadas, 1);
});
