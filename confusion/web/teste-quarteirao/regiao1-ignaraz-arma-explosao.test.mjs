import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from './regiao1-estrategia-regras.js';
import {CATALOGO_ARMAS_UNICAS} from './regiao1-reliquias-regras.js';
const rng=()=>0;
const bcase=()=>{
 const fonte=M.criarUnidade({id:'s',especie:'Ignaraz',nivel:30,lado:'a',formaFase:3,equip:{armaUnica:CATALOGO_ARMAS_UNICAS.ignavor}});
 const m=['a','b','c','d'].map(id=>M.criarUnidade({id,especie:'Sementil',nivel:10,lado:'i'}));
 for (const a of m) a.hp=a.hpMax=10000;
 return [M.criarBatalha([fonte],m),fonte,...m];
};
const queim=(s,turnos=1)=>({fonte:s.id,turnos,valor:37,duracaoOriginal:2});
test('reaplicar 3/2 turnos ao fogo próprio acrescenta duração inteira sem dobrar o tick',()=>{
 for (const [antes,base,soma] of [[1,3,4],[3,3,6],[1,2,3],[0,2,2]]) {
  const [b,s,a]=bcase();
  if(antes)a.efeitos.queimadura=queim(s,antes);
  s.kit[0]={id:'teste',nome:'Teste',tipo:'dano',alvo:'um',mult:.1,cd:0,efeitos:[{id:'queimadura',turnos:base,chance:1}]};
  M.executar(b,{tipo:'habilidade',idx:0,alvo:a.id},rng);
  assert.equal(a.efeitos.queimadura.turnos,soma);
  assert.equal(a.efeitos.queimadura.duracaoOriginal,base);
  assert.equal(a.efeitos.queimadura.valor,Math.max(3,Math.round(s.atk*.6)));
 }
});
test('AoE dá explosão a cada morto pré-queimado, transferência só depois e pula invulnerável',()=>{
 const [b,s,a,p,c,d]=bcase();
 a.hp=p.hp=1;a.efeitos.queimadura=queim(s,9);p.efeitos.queimadura=queim(s,5);
 d.efeitos.invencivel={turnos:3};
 s.kit[0]={id:'teste',nome:'Teste',tipo:'dano',alvo:'todos',mult:.1,cd:0};
 M.executar(b,{tipo:'habilidade',idx:0},rng);
 const x=b.antes.filter(z=>z.tipo==='explosaoIgnaraz');
 assert.deepEqual(x.map(z=>z.origem),['a','b']);
 assert(x.every(z=>z.alvos.some(t=>t.id==='c'&&t.valor>0)));
 assert(x.every(z=>z.alvos.some(t=>t.id==='d'&&!t.valor)));
 assert.equal(c.efeitos.queimadura.turnos,2);
 assert.equal(d.efeitos.queimadura,undefined);
});
test('explosão mata alvo não marcado mas não encadeia queimadura recém-transferida',()=>{
 const [b,s,a,p,c]=bcase();
 a.hp=p.hp=1;a.efeitos.queimadura=queim(s,9);
 M.executar(b,{tipo:'atacar',alvo:a.id},rng);
 assert.equal(p.hp,0);
 assert.equal(p.efeitos.queimadura,undefined);
 assert.equal(c.efeitos.queimadura.turnos,2);
 const x=b.antes.filter(z=>z.tipo==='explosaoIgnaraz');
 assert.equal(x.length,1); assert.equal(x[0].origem,'a');
});
