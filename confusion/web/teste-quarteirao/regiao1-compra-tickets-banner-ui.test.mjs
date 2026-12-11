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

import {abrirCompraTicketsBanner} from './regiao1-compra-tickets-banner-ui.js';
class El extends EventTarget {
  constructor(){super();this.nodes=new Map();this.children=[];this.dataset={};this.isConnected=true;this.disabled=false;this.open=false;this.textContent='';}
  setAttribute(k,v){this[k]=v;}
  querySelector(k){if(!this.nodes.has(k))this.nodes.set(k,new El());return this.nodes.get(k);}
  querySelectorAll(){return [];}
  matches(){return false;}
  append(el){this.children.push(el);}
  replaceChildren(){this.children=[];}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatchEvent(new Event('close'))}
  remove(){this.isConnected=false;}
  focus(){}
}
const d=new EventTarget(),body=new El();d.body=body;
d.querySelector=()=>null;d.createElement=()=>new El();
globalThis.document=d;globalThis.requestAnimationFrame=(f)=>f();
const click=el=>el.dispatchEvent(new Event('click'));
const save = () => ({ recompensas:{diamantes:2000,gold:88}, idle:{
 campanhaMini:{capitulosConcluidos:{8:true}}, exp:{tickets:4,ticketsSemanais:5,ticketsPorBanner:{semanal:2,mensal:8},ticketsEvento:16},
 hw:{tickets:9,comprasTicketsDia:{dia:5,quantidade:7},doces:18}
}});
function modal(s,tipo,salvar){
 abrirCompraTicketsBanner({save:s,saldoAtual:()=>s,salvar,tipo});
 const dlg=body.children.at(-1);
 return name=>dlg.querySelector(`[data-ct-${name}]`);
}
test('storage recusado/lançado reverte os três banners, sem perder carteira legada nem contador',()=>{
 for(const tipo of ['permanente','semanal','tematico']) for(const lanca of [false,true]) {
  const s=save(), exp=s.idle.exp, hw=s.idle.hw, legado=exp.ticketsPorBanner, diaria=hw.comprasTicketsDia;
  const get=modal(s,tipo,()=>{s.recompensas.gold++; if(lanca)throw new Error('quota'); return false;});
  click(get('confirmar'));
  assert.match(get('status').textContent,/Nenhum diamante foi cobrado/);
  assert.equal(s.recompensas.diamantes,2000);assert.equal(s.recompensas.gold,89);
  assert.equal(s.idle.exp,exp);assert.equal(s.idle.hw,hw);assert.equal(exp.ticketsPorBanner,legado);assert.equal(hw.comprasTicketsDia,diaria);
  assert.deepEqual(legado,{semanal:2,mensal:8});assert.equal(exp.tickets,4);assert.equal(exp.ticketsSemanais,5);
  assert.equal(exp.ticketsEvento,16);assert.equal(hw.tickets,9);
 }
});
test('cancelamento não grava; sucesso mantém os valores e cobra uma vez sob clique duplo',()=>{
 for(const [tipo,custo] of [['permanente',100],['semanal',200],['tematico',250]]){
  const s=save();let escritas=0, persistido;
  const open=()=>modal(s,tipo,()=>{escritas++;persistido=JSON.stringify(s);return true;});
  const fechar=open();click(fechar('fechar'));assert.equal(escritas,0);
  const get=open();click(get('confirmar'));click(get('confirmar'));
  assert.equal(escritas,1);
  const reload=JSON.parse(persistido);
  assert.equal(reload.recompensas.diamantes,2000-custo);
  if(tipo==='semanal'){assert.equal(reload.idle.exp.ticketsSemanais,8);assert(!Object.hasOwn(reload.idle.exp.ticketsPorBanner,'semanal'));}
  if(tipo==='tematico'){assert.equal(reload.idle.hw.tickets,26);assert(!Object.hasOwn(reload.idle.exp,'ticketsEvento'));}
  if(tipo==='permanente')assert.equal(reload.idle.exp.tickets,5);
  assert.match(get('status').textContent,/Adicionados/);
 }
});
