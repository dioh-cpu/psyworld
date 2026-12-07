import test from 'node:test';
import assert from 'node:assert/strict';
import { batalhaRapidaHalloween, iniciarAndarHW, vencerAndar, invocarHW, comprarLoja, saldoTicketRapidaHalloween } from './regiao1-halloween-regras.js';
import { LOJA_TORRE, NOME_TICKET_RAPIDA_HALLOWEEN, TORRE } from './regiao1-halloween-dados.js';
const agora = new Date('2026-12-03T15:00:00Z');
const novo = () => ({ recompensas: { diamantes: 500 }, idle: {
  campanhaMini: { capitulosConcluidos: { 8:true } },
  equipe: [{ uid:'f1', especie:'Brasinha', nivel:1, xp:0, tier:4 }],
  formacao:['f1',null,null,null],
  hw:{ tickets:9, torre:{ tickets:2, liberada:1, maior:{1:10}, pagos:{}, dif:1, andar:11 } },
} });

test('rápida consome apenas o ticket próprio e não paga primeiras vitórias, Shiny nem marcos', () => {
  const s = novo(), t = s.idle.hw.torre;
  assert.equal(iniciarAndarHW(s,1,10).gastouTicket,false);
  assert.equal(saldoTicketRapidaHalloween(s),2);
  const r = batalhaRapidaHalloween(s,1,10,{ agora, rng:()=>0.99, acaoId:'click1' });
  assert.equal(r.ok,true);
  assert.equal(r.premios.ovosBrilhantes,undefined);
  assert.equal(r.premios.diamantes,0);
  assert.equal(r.premios.tickets,0);
  assert.ok(r.premios.xpFormacao > 0);
  assert.equal(s.recompensas.diamantes,500);
  assert.equal(s.idle.hw.tickets,9);
  assert.equal(t.tickets,1);
  assert.equal(t.maior[1],10);
  assert.equal(t.andar,11);
  assert.deepEqual(t.pagos,{});
  assert.equal(batalhaRapidaHalloween(s,1,10,{ agora, acaoId:'click1' }).jaPago,true);
  assert.equal(t.tickets,1);
});

test('sem capítulo, edição, vitória anterior ou saldo falha sem débito ou avanço', () => {
  for (const [dif,n,mudar,data] of [
    [1,11,()=>{},agora], [2,1,()=>{},agora], [1,0,()=>{},agora],
    [1,1,(s)=>{s.idle.campanhaMini.capitulosConcluidos={};},agora],
    [1,1,(s)=>{s.idle.hw.torre.tickets=0;},agora],
    [1,1,()=>{},new Date('2027-02-01T15:00:00Z')],
  ]) {
    const s = novo(); mudar(s); const antes = saldoTicketRapidaHalloween(s);
    assert.equal(batalhaRapidaHalloween(s,dif,n,{ agora:data }).ok,false);
    assert.equal(saldoTicketRapidaHalloween(s),antes);
    assert.equal(s.idle.hw.tickets,9);
  }
});

test('loja mantém o item/saldo existentes; invocação e marco continuam com tickets sazonais', () => {
  const s = novo(), t = s.idle.hw.torre;
  const it = LOJA_TORRE.find(x=>x.id==='ticket_torre_diario');
  assert.equal(it.nome,NOME_TICKET_RAPIDA_HALLOWEEN);
  assert.equal(comprarLoja(s, it.id, {}, { agoraMs: agora.getTime(), confirmado: true }).ok, true);
  assert.equal(t.tickets,3);
  assert.equal(s.idle.hw.tickets,9);
  assert.equal(s.recompensas.diamantes,500-it.custo);
  assert.equal(invocarHW(s,1,()=>0.7).ok,true);
  assert.equal(s.idle.hw.tickets,8);
  assert.equal(t.tickets,3);
  assert.equal(vencerAndar(s,1,10,()=>0.99,agora).tickets,TORRE.ticketsPorMarco);
  assert.equal(s.idle.hw.tickets,8+TORRE.ticketsPorMarco);
  assert.equal(t.tickets,3);
});
