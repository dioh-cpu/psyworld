import test from 'node:test';
import assert from 'node:assert/strict';
import { itensDoReciboMarcos, tratarCliqueMissoes } from './regiao1-missoes-ui.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { listarMarcos, registrarMarco } from './regiao1-missoes-regras.js';
import { expDe } from './regiao1-exp-regras.js';

test('recibo soma só recompensas entregues, preservando tipos de essência e relíquias', () => {
  const linhas = itensDoReciboMarcos([
    { ok:true, premio:{ ouro:20, diamantes:17, ticketsPermanentes:2, pocao_xp_p:2, essencia:{par:'ignea',tamanho:'menor',qtd:3}, reliquia:{parte:'anel',conjunto:'cacador',raridade:'comum'} }},
    { ok:true, premio:{ ouro:30, diamantes:3, ticketsSemanais:3, moedasCalabouco:4, fragmentoEscolha:1, relíquia:null, essencia:{par:'mares',tamanho:'menor',qtd:5}}},
    { ok:false, premio:{ouro:999,diamantes:999}},
  ]);
  assert.deepEqual(Object.fromEntries(linhas.filter(i=>['ouro','diamantes','tickets','calabouco','arma'].includes(i.tipo)).map(x=>[x.nome,x.qtd])), {
    'Ouro':50,'Diamantes':20,'Tickets Permanentes':2,'Tickets Semanais':3,'Moedas de Calabouço':4,'Escolha de Arma Única':1,
  });
  assert.deepEqual(linhas.filter(i=>i.tipo==='essencia').map(x=>x.qtd),[3,5]);
  assert.equal(linhas.find(i=>i.tipo==='pocao').qtd,2);
  assert.equal(linhas.find(i=>i.tipo==='reliquia').nome,'Anel');
});

test('Coletar tudo registra uma única vez e o recibo corresponde ao saldo real', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save, 10_000);
  save.idle.equipe = ['Brasinha','Gotalume','Sementil'].map((especie,i)=>({uid:'u'+i,especie,nivel:100,tier:4,estrelas:1}));
  registrarMarco(save, 'social_guilda');
  const possiveis = listarMarcos(save).filter(x=>x.pronto);
  assert.ok(possiveis.length >= 3);
  const antes = { gold:save.recompensas.gold, diamantes:save.recompensas.diamantes, tickets:expDe(save).tickets };
  let salvo=0,renderizado=0,recibo,mensagens=[];
  const ctx={save,salvar:()=>salvo++,render:()=>renderizado++,mostrarToast:x=>mensagens.push(x),mostrarReciboMarcos:r=>{recibo=r}};
  assert.equal(tratarCliqueMissoes({misColetarTudo:'1'},ctx),true);
  assert.equal(salvo,1); assert.equal(renderizado,1);
  assert.equal(recibo.titulo,`${possiveis.length} marcos coletados`);
  const qtd=(nome)=>recibo.itens.find(x=>x.nome===nome)?.qtd||0;
  assert.equal(qtd('Diamantes'),save.recompensas.diamantes-antes.diamantes);
  assert.equal(qtd('Ouro'),save.recompensas.gold-antes.gold);
  assert.equal(qtd('Tickets Permanentes'),expDe(save).tickets-antes.tickets);
  assert.equal(recibo.itens.filter(x=>x.tipo==='pocao').length,3);
  tratarCliqueMissoes({misColetarTudo:'1'},ctx);
  assert.equal(salvo,1);
  assert.equal(renderizado,1);
  assert.deepEqual(mensagens,['Nenhum prêmio pronto para coletar.']);
});

test('coleta individual informa os diamantes que de fato entraram no saldo', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save, 10_000);
  registrarMarco(save, 'campanha_fase', { faseId: '1-5' });
  assert.ok(listarMarcos(save).some(m => m.id === 'marco_cm_1_5' && m.pronto));
  const antes = save.recompensas.diamantes;
  const avisos = [];
  const ctx = { save, salvar() {}, render() {}, mostrarToast: texto => avisos.push(texto) };
  assert.equal(tratarCliqueMissoes({ misColetar: 'marco_cm_1_5' }, ctx), true);
  assert.equal(save.recompensas.diamantes - antes, 30);
  assert.match(avisos[0], /Marco coletado:.*💎 30/);
  tratarCliqueMissoes({ misColetar: 'marco_cm_1_5' }, ctx);
  assert.equal(save.recompensas.diamantes - antes, 30);
});
