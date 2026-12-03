import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_BANNERS, comprarPacoteBanner, saldoTicketsBanner } from './regiao1-exp-regras.js';
import { saldosTicketsHud } from './regiao1-recursos-hud.js';
const novo = () => ({ idle:{ campanhaMini:{ capitulosConcluidos:{8:true} } }, recompensas:{diamantes:10000} });

test('cada banner aceita de 1 a 10 tickets pelo preço unitário e credita a carteira visível', () => {
  const custos = {permanente:100,semanal:200,quinzenal:200,mensal:200,tematico:250};
  for(const [i,[tipo,preco]] of Object.entries(custos).entries()) for(const n of [1,2,7,10]) {
    const s = novo();
    assert.equal(CATALOGO_BANNERS[tipo].custoUnitario,preco);
    assert.equal(comprarPacoteBanner(s,tipo,n).ticketsGanhos,n);
    assert.equal(s.recompensas.diamantes,10000-n*preco);
    assert.equal(saldoTicketsBanner(s,tipo),n);
    assert.deepEqual(saldosTicketsHud(s).invocacao.map(x=>x[1]),[0,1,2,3,4].map(k=>k===i?n:0));
    assert.equal(s.idle.exp?.pulls || 0,0);
    assert.equal(s.idle.hw?.total || 0,0);
    assert.equal(s.idle.torres,undefined);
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
