import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from './regiao1-estrategia-regras.js';
import { CATALOGO_ARMAS_UNICAS } from './regiao1-reliquias-regras.js';
const rng=()=>0;
const make=(arma=CATALOGO_ARMAS_UNICAS.ignavor.efeitoHabilidade)=>{
 const i=M.criarUnidade({id:'i',especie:'Ignaraz',nivel:15,lado:'a',formaFase:3});
 i.equip={arma};
 const inimigos=['a','b','c'].map(id=>M.criarUnidade({id,especie:'Sementil',nivel:11,lado:'i'}));
 const b=M.criarBatalha([i],inimigos);
 return {b,i,alvos:b.inimigos};
};
test('abate real propaga só queimadura própria e recupera duração 2/3',()=>{
 for(const duracaoOriginal of [2,3]){
  const {b,i,alvos:[a,p,c]}=make();
  a.hp=1; a.efeitos={queimadura:{valor:37,turnos:1,fonte:i.id,duracaoOriginal},veneno:{valor:5,turnos:2,fonte:i.id}};
  assert.equal(M.atorAtual(b).id,i.id);
  M.executar(b,{tipo:'atacar',alvo:a.id},rng);
  assert.equal(a.hp,0);
  assert.deepEqual(p.efeitos,{queimadura:{valor:37,turnos:duracaoOriginal,fonte:i.id,duracaoOriginal}});
  assert.equal(c.efeitos.queimadura,undefined);
  assert.equal(b.log.filter(x=>x.includes('se espalhou')).length,1);
 }
});
test('não sobrescreve outra fonte, não copia sem arma nem muda atributos base',()=>{
 for(const cenario of ['sem arma','fonte alheia','destino protegido']){
  const {b,i,alvos:[a,p,c]}=make(cenario==='sem arma'?null:undefined);
  const burn={valor:22,turnos:1,fonte:cenario==='fonte alheia'?'outro':i.id,duracaoOriginal:3};
  a.hp=1;a.efeitos.queimadura=burn;
  if(cenario==='destino protegido')p.efeitos.queimadura={...burn,fonte:'outro'};
  const antes=structuredClone(p.efeitos), stats=[i.hpMax,i.atk,i.def];
  M.executar(b,{tipo:'atacar',alvo:a.id},rng);
  assert.deepEqual(p.efeitos,antes);
  assert.deepEqual([i.hpMax,i.atk,i.def],stats);
  if(cenario==='destino protegido') assert.equal(c.efeitos.queimadura?.fonte,i.id);
  else assert(!b.log.some(x=>x.includes('se espalhou')));
 }
});
test('morte pelo tick propaga; não se repete em leitura/reexecução do cadáver',()=>{
 const {b,i,alvos:[a,p]}=make();
 a.hp=1;a.efeitos.queimadura={valor:30,turnos:1,fonte:i.id,duracaoOriginal:3};
 M.executar(b,{tipo:'defender'},rng);
 M.atorAtual(b);
 assert.equal(a.hp,0);
 assert.equal(p.efeitos.queimadura?.turnos,3);
 M.atorAtual(b); M.atorAtual(b);
 assert.equal(b.log.filter(x=>x.includes('se espalhou')).length,1);
});
