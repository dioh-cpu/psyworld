import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle, trocarMissaoDiaria, resgatarDiaria } from './regiao1-idle.js';
import { concluirFaseCampanhaMini } from './regiao1-campanha-mini-regras.js';
import { concluirCalaboucoNivel, batalhaRapidaCalabouco } from './regiao1-calaboucos-regras.js';
import { concederReliquia, reforcarReliquia, reliquiasDe } from './regiao1-reliquias-regras.js';
import { coletarMarco, missoesDe } from './regiao1-missoes-regras.js';
import { expDe } from './regiao1-exp-regras.js';

const quando = 1796302800000;
const novo = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, quando);
  return s;
};
const tarefa = (s, id) => s.idle.diarias.itens.find((m) => m.id === id);
const vitoria = { venceu:true, todosVivos:true, classes:{}, elementos:{}, supremasUsadas:1 };
const opts = (id) => ({ batalhaId:id, agoraMs:quando, rng:()=>.8 });

test('Diárias do Passe: mantém 6 objetivos, 720 Ouro, 1220 XP e atalhos para modos ativos', () => {
  const s = novo(), itens = s.idle.diarias.itens;
  assert.equal(itens.length,6);
  assert.equal(itens.reduce((a,m)=>a+m.gold,0),720);
  assert.equal(itens.reduce((a,m)=>a+m.xpPasse,0),1220);
  assert.deepEqual(itens.map(m=>m.painel), ['idle','idle','campanhaMini','calaboucos','torres:2','oniricos:0']);
});

test('Vitória real de Mini contabiliza uma vez; derrota e id repetido não contam', () => {
  const s=novo(), m=tarefa(s,'dm_batalhas_3');
  assert.equal(concluirFaseCampanhaMini(s,'1-1',{ venceu:false },opts('perdeu')).venceu,false);
  assert.equal(m.progresso,0);
  for(let i=1;i<=3;i++) {
    assert.equal(concluirFaseCampanhaMini(s,'1-1',vitoria,opts(`ganhou${i}`)).venceu,true);
    assert.equal(concluirFaseCampanhaMini(s,'1-1',vitoria,opts(`ganhou${i}`)).jaPago,true);
    assert.equal(m.progresso,i);
  }
  const antes=s.recompensas.gold;
  assert.equal(resgatarDiaria(s,m.id,quando).gold,120);
  assert.equal(s.recompensas.gold,antes+120);
  assert.equal(resgatarDiaria(s,m.id,quando),null);
});

test('Derrota de calabouço não soma; vitória e rápida já desbloqueada somam', () => {
  const s=novo(), m=tarefa(s,'dm_areas_5'), id='forja-rubra';
  concluirCalaboucoNivel(s,id,1,{venceu:false},opts('perdeu'));
  assert.equal(m.progresso,0);
  concluirCalaboucoNivel(s,id,1,vitoria,opts('ganhou'));
  concluirCalaboucoNivel(s,id,1,vitoria,opts('ganhou'));
  assert.equal(m.progresso,1);
  assert.equal(batalhaRapidaCalabouco(s,id,1,opts('rapida')).ok,true);
  assert.equal(m.progresso,2);
});

test('Objetivo de reforço só registra quando realmente fortalece; preserva orçamento', () => {
  const s=novo(), dst=tarefa(s,'dm_abates_15');
  assert.equal(trocarMissaoDiaria(s,dst.id,quando).ok,true);
  // Simula uma diária de chefe já ativa em um save anterior.
  s.idle.diarias.itens[0] = {id:'dm_boss_1',tipo:'boss',meta:1,progresso:0,resgatada:false};
  garantirEstadoIdle(s,quando);
  const m=tarefa(s,'dm_boss_1');
  assert.equal(m.tipo,'fortalecerReliquia');
  assert.deepEqual([m.gold,m.xpPasse],[220,360]);
  const r=concederReliquia(s,{elemento:'fogo',raridade:'comum',rng:()=>.5}).reliquia;
  s.recompensas.gold=0;
  assert.equal(reforcarReliquia(s,r.id).ok,false);
  assert.equal(m.progresso,0);
  s.recompensas.gold=100000;
  reliquiasDe(s).poReforco=100;
  assert.equal(reforcarReliquia(s,r.id).ok,true);
  assert.equal(m.progresso,1);
});

test('Troca preserva progresso proporcional e marcos Semanais antigos não duplicam prêmio', () => {
  const s=novo(), d=tarefa(s,'dm_areas_5');
  Object.assign(d,{ tipo:'areas',titulo:'Explorar 5 áreas diferentes',meta:5,progresso:4 });
  garantirEstadoIdle(s,quando);
  assert.equal(tarefa(s,'dm_areas_5').progresso,1);
  const m=missoesDe(s), e=expDe(s);
  m.marcosColetados.marco_3_nv_100=true; // Save já pago pela versão anterior.
  m.progresso.oniricosNv100=3;
  m.progresso.estrelasMax=6;
  e.ticketsSemanais=4; e.tickets=5;
  assert.equal(coletarMarco(s,'marco_3_nv_100').jaColetado,true);
  assert.deepEqual(coletarMarco(s,'marco_6_estrelas').premio,{ticketsPermanentes:1});
  const rec=desserializarEstado(serializarEstado(s));
  assert.equal(expDe(rec).ticketsSemanais,4);
  assert.equal(expDe(rec).tickets,6);
  assert.equal(coletarMarco(rec,'marco_6_estrelas').jaColetado,true);
});
