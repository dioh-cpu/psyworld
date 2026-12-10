import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_BANNERS, comprarPacoteBanner, saldoTicketsBanner } from './regiao1-exp-regras.js';
import { saldosTicketsHud } from './regiao1-recursos-hud.js';
import { ticketsCompradosHojeHW, LIMITE_TICKETS_SAZONAIS_DIA } from './regiao1-halloween-regras.js';
import { TIPOS_POR_ENTRADA } from './regiao1-compra-tickets-banner-ui.js';
const novo = () => ({ idle:{ campanhaMini:{ capitulosConcluidos:{8:true} } }, recompensas:{diamantes:10000} });

test('janela de compra separa Permanente e exibe somente Semanal e Sazonal nos eventos', () => {
  assert.deepEqual(TIPOS_POR_ENTRADA.permanente, ['permanente']);
  assert.deepEqual(TIPOS_POR_ENTRADA.semanal, ['semanal', 'tematico']);
  assert.deepEqual(TIPOS_POR_ENTRADA.tematico, ['semanal', 'tematico']);
  for (const permitidos of Object.values(TIPOS_POR_ENTRADA)) {
    assert.equal(permitidos.includes('quinzenal'), false);
    assert.equal(permitidos.includes('mensal'), false);
  }
});

test('cada banner ativo aceita de 1 a 10 tickets pelo preço unitário e credita a carteira visível', () => {
  const custos = {permanente:100,semanal:200,tematico:250};
  for(const [i,[tipo,preco]] of Object.entries(custos).entries()) for(const n of [1,2,7,10]) {
    const s = novo();
    assert.equal(CATALOGO_BANNERS[tipo].custoUnitario,preco);
    assert.equal(comprarPacoteBanner(s,tipo,n).ticketsGanhos,n);
    assert.equal(s.recompensas.diamantes,10000-n*preco);
    assert.equal(saldoTicketsBanner(s,tipo),n);
    assert.deepEqual(saldosTicketsHud(s).invocacao.map(x=>x[1]),[0,1,2].map(k=>k===i?n:0));
    assert.equal(s.idle.exp?.pulls || 0,0);
    assert.equal(s.idle.hw?.total || 0,0);
    assert.equal(s.idle.torres,undefined);
  }
});

test('banners encerrados recusam a compra e preservam os tickets legados', () => {
  const s = novo();
  s.idle.exp = {
    ticketsQuinzenais: 13,
    ticketsMensais: 14,
    ticketsPorBanner: { quinzenal: 3, mensal: 4 },
  };
  const anterior = structuredClone(s);
  for (const [tipo, saldo] of [['quinzenal',16],['mensal',18]]) {
    assert.deepEqual(comprarPacoteBanner(s, tipo, 10),
      { ok: false, motivo: 'Este banner foi encerrado.' });
    assert.equal(saldoTicketsBanner(s, tipo), saldo);
    assert.deepEqual(s, anterior);
  }
});

test('compra preserva saldo antigo e recusa quantidade inválida, bloqueio ou saldo insuficiente sem mutação', () => {
  const s = novo();
  s.idle.exp = { ticketsSemanais:7, ticketsPorBanner:{semanal:3} };
  assert.equal(comprarPacoteBanner(s,'semanal',2).saldo,12);
  assert.equal(s.idle.exp.ticketsPorBanner.semanal,undefined);
  const bloqueado = novo(); delete bloqueado.idle.campanhaMini.capitulosConcluidos[8];
  assert.equal(comprarPacoteBanner(bloqueado,'tematico',10).bloqueado,true);
  assert.equal(bloqueado.recompensas.diamantes,10000);
  const ruim = novo(); ruim.recompensas.diamantes=99;
  for (const [b,q] of [['permanente',1],['permanente',0],['permanente',11],['permanente',1.5],['permanente','2'],['__proto__',3]]) {
    const anterior = structuredClone(ruim);
    assert.equal(comprarPacoteBanner(ruim,b,q).ok,false);
    assert.deepEqual(ruim,anterior);
  }
});

test('compra sazonal permite dois lotes de 10 e bloqueia o 21º ticket até o próximo dia local', () => {
  const s = novo();
  const hoje = new Date(2026, 11, 5, 12, 0, 0);
  const amanha = new Date(2026, 11, 6, 12, 0, 0);
  assert.equal(LIMITE_TICKETS_SAZONAIS_DIA, 20);
  const primeiro = comprarPacoteBanner(s, 'tematico', 10, { agora: hoje });
  assert.equal(primeiro.ok, true);
  assert.equal(primeiro.restantesHoje, 10);
  assert.equal(saldoTicketsBanner(s, 'tematico'), 10);
  const segundo = comprarPacoteBanner(s, 'tematico', 10, { agora: hoje });
  assert.equal(segundo.ok, true);
  assert.equal(segundo.compradosHoje, 20);
  assert.equal(segundo.restantesHoje, 0);
  assert.equal(s.recompensas.diamantes, 5000);
  assert.equal(saldoTicketsBanner(s, 'tematico'), 20);
  const antes = structuredClone(s);
  const terceiro = comprarPacoteBanner(s, 'tematico', 1, { agora: hoje });
  assert.equal(terceiro.ok, false);
  assert.equal(terceiro.limiteDiario, true);
  assert.equal(terceiro.restantesHoje, 0);
  assert.deepEqual(s, antes);
  // No novo dia civil local, o limite reinicia sem apagar tickets nem o registro anterior.
  assert.equal(ticketsCompradosHojeHW(s, amanha), 0);
  const novoDia = comprarPacoteBanner(s, 'tematico', 10, { agora: amanha });
  assert.equal(novoDia.ok, true);
  assert.equal(novoDia.compradosHoje, 10);
  assert.equal(saldoTicketsBanner(s, 'tematico'), 30);
});

test('limite sazonal parcial e saldo insuficiente não cobram nem incrementam; semanal e permanente aceitam compras repetidas', () => {
  const s = novo();
  const agora = new Date(2026, 11, 5, 12, 0, 0);
  assert.equal(comprarPacoteBanner(s, 'tematico', 7, { agora }).ok, true);
  assert.equal(comprarPacoteBanner(s, 'tematico', 10, { agora }).ok, true);
  const antes = structuredClone(s);
  const acimaDoRestante = comprarPacoteBanner(s, 'tematico', 4, { agora });
  assert.equal(acimaDoRestante.ok, false);
  assert.equal(acimaDoRestante.restantesHoje, 3);
  assert.deepEqual(s, antes);
  s.recompensas.diamantes = 100;
  const antesSemSaldo = structuredClone(s);
  const semSaldo = comprarPacoteBanner(s, 'tematico', 1, { agora });
  assert.equal(semSaldo.ok, false);
  assert.deepEqual(s, antesSemSaldo);
  const repetido = novo();
  for (const tipo of ['semanal', 'permanente']) {
    assert.equal(comprarPacoteBanner(repetido, tipo, 10).ok, true);
    assert.equal(comprarPacoteBanner(repetido, tipo, 10).ok, true);
    assert.equal(saldoTicketsBanner(repetido, tipo), 20);
  }
});
