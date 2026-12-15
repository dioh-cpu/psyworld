import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle, trocarMissaoDiaria, resgatarDiaria, resgatarLoginDiario, resgatarMarcoDiario, infoReputacaoDiaria } from './regiao1-idle.js';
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

test('Diárias fixas: 5 de 8 atividades, mesmas funções e mesmo orçamento sem reroll', () => {
  const s = novo(), itens = s.idle.diarias.itens;
  assert.equal(itens.length, 8);
  assert.equal(new Set(itens.map(m=>m.tipo)).size, 8);
  assert.equal(trocarMissaoDiaria(s,itens[0].id,quando).ok,false);
  assert.equal(resgatarMarcoDiario(s,20,quando),null);
  for (const m of itens.slice(0,5)) m.progresso=m.meta;
  const info = infoReputacaoDiaria(s.idle);
  assert.equal(info.pontos,100);
  assert.equal(info.marcos.reduce((a,m)=>a+m.gold,0),720);
  assert.equal(info.marcos.reduce((a,m)=>a+m.xpPasse,0),1220);
  assert.ok(resgatarMarcoDiario(s,20,quando));
  assert.equal(resgatarMarcoDiario(s,20,quando),null);
  const rec=desserializarEstado(serializarEstado(s));
  assert.equal(infoReputacaoDiaria(rec.idle).marcos[0].resgatado,true);
  for(const m of itens) m.progresso=m.meta;
  assert.equal(infoReputacaoDiaria(s.idle).pontos,100);
  garantirEstadoIdle(s, quando+86400000);
  assert.equal(infoReputacaoDiaria(s.idle).pontos,0);
  assert.deepEqual(s.idle.diarias.itens.map(m=>m.id),itens.map(m=>m.id));
});

test('Login real completa uma atividade sem resgatar o marco automaticamente', () => {
  const s = novo(), antes = s.recompensas.gold;
  assert.equal(resgatarLoginDiario(s,quando).ok,true);
  assert.equal(tarefa(s,'dm_login_1').progresso,1);
  assert.equal(resgatarLoginDiario(s,quando).ok,false);
  assert.equal(infoReputacaoDiaria(s.idle).pontos,20);
  assert.equal(s.recompensas.gold,antes);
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
  assert.equal(infoReputacaoDiaria(s.idle).pontos,20);
  assert.equal(resgatarMarcoDiario(s,20,quando).gold,144);
  assert.equal(s.recompensas.gold,antes+144);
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
  const s=novo();
  const m=tarefa(s,'dm_boss_1');
  assert.equal(m.tipo,'fortalecerReliquia');
  const r=concederReliquia(s,{elemento:'fogo',raridade:'comum',rng:()=>.5}).reliquia;
  s.recompensas.gold=0;
  assert.equal(reforcarReliquia(s,r.id).ok,false);
  assert.equal(m.progresso,0);
  s.recompensas.gold=100000;
  reliquiasDe(s).poReforco=100;
  assert.equal(reforcarReliquia(s,r.id).ok,true);
  assert.equal(m.progresso,1);
});

test('Migração preserva progresso proporcional e marcos Semanais antigos não duplicam prêmio', () => {
  const s=novo(), d=tarefa(s,'dm_areas_5');
  delete s.idle.diarias.modelo;
  Object.assign(d,{ tipo:'areas',titulo:'Explorar 5 áreas diferentes',meta:5,progresso:4 });
  garantirEstadoIdle(s,quando);
  assert.equal(tarefa(s,'dm_areas_5').progresso,1);
  assert.equal(infoReputacaoDiaria(s.idle),null);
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

test('N509/N431: marco diário que falha ao creditar não é marcado e o retry paga uma vez', () => {
  const s = novo();
  s.idle.diarias.itens[0].progresso = s.idle.diarias.itens[0].meta;
  const recompensas = s.recompensas;
  // Carteira que lança ao creditar (mesma premissa do N507): nada pode ser
  // marcado como resgatado antes do crédito.
  s.recompensas = { get gold() { throw new Error('carteira corrompida'); }, diamantes: 0, xp: 0 };
  assert.equal(resgatarMarcoDiario(s, 20, quando), null);
  assert.equal(infoReputacaoDiaria(s.idle).marcos[0].resgatado, false);
  s.recompensas = recompensas;
  const gold0 = s.recompensas.gold;
  const r = resgatarMarcoDiario(s, 20, quando);
  assert.equal(r.gold, 144);
  assert.equal(s.recompensas.gold, gold0 + 144);
  assert.equal(resgatarMarcoDiario(s, 20, quando), null);
  assert.equal(s.recompensas.gold, gold0 + 144);
});

test('N509: diária legada que falha ao creditar não é marcada e o retry paga uma vez', () => {
  const s = novo();
  s.idle.diarias.itens = [{ id: 'dm_legado_n509', titulo: 'Legado', tipo: 'abates', meta: 1, progresso: 1, painel: '', acaoRotulo: 'Ir caçar', gold: 100, xpPasse: 10, resgatada: false }];
  s.idle.diarias.modelo = undefined; // save legado: resgate direto (regra N312)
  const recompensas = s.recompensas;
  s.recompensas = { get gold() { throw new Error('carteira corrompida'); }, diamantes: 0, xp: 0 };
  assert.equal(resgatarDiaria(s, 'dm_legado_n509', quando), null);
  assert.equal(s.idle.diarias.itens[0].resgatada, false);
  s.recompensas = recompensas;
  const gold0 = s.recompensas.gold;
  assert.ok(resgatarDiaria(s, 'dm_legado_n509', quando));
  assert.equal(s.recompensas.gold, gold0 + 100);
  assert.equal(resgatarDiaria(s, 'dm_legado_n509', quando), null);
  assert.equal(s.recompensas.gold, gold0 + 100);
});
