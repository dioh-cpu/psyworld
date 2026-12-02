import test from 'node:test';
import assert from 'node:assert/strict';
import { criarUnidade, statsDoNivel } from './regiao1-estrategia-regras.js';
import { bonusDoMembro } from './regiao1-halloween-regras.js';
import { concederReliquia, equiparReliquia, perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';

const congelar=(o)=>{if(o&&typeof o==='object'){ Object.values(o).forEach(congelar); Object.freeze(o); }return o;};
const ab={uid:'aby',especie:'Abyssar',elemento:'trevas',formaFase:3,tier:5,nivel:60,estrelas:1,cadencia:'sazonal'};
const va={uid:'vae',especie:'Vaelirion',elemento:'agua',formaFase:3,tier:5,nivel:60,estrelas:1};
const opts=[['coroa','vida_flat','muralha'],['amuleto','ataque_flat','furia'],['anel','ataque_pct','furia'],['talisma','defesa_pct','muralha']];
function preparar(save,membro,pecas){
 for(const [parte, principalAttr, conjunto] of pecas){
  const {reliquia}=concederReliquia(save,{parte,principalAttr,conjunto,elemento:membro.elemento,raridade:'comum',rng:()=>0.5});
  assert.ok(equiparReliquia(save,membro.uid,reliquia.id).ok);
 }
}
test('sem relíquias nem arma retorna ausência, sem normalizar o save', ()=>{
 const s=congelar({idle:{equipe:[{...ab},{...va}]}});
 assert.equal(previaEquipamentoMini(s,ab),null);
 assert.equal(previaEquipamentoMini(s,va),null);
 assert.deepEqual(Object.keys(s.idle),['equipe']);
});
test('Abyssar e Vaelirion usam os totais e diferenças do motor Mini normal sem mutação aninhada', ()=>{
 const s={idle:{equipe:[{...ab},{...va}]}};
 preparar(s,ab,opts); preparar(s,va,opts);
 const runner=structuredClone(s), antes=structuredClone(s);
 for(const m of s.idle.equipe){
  const equip=perfilCombateEquipamento(runner,m.uid,statsDoNivel(m.nivel));
  const argumentos={id:m.uid,especie:m.especie,nivel:m.nivel,lado:'a',bonus:bonusDoMembro(m)};
  const limpo=criarUnidade(argumentos);
  const arena=criarUnidade({...argumentos,equip});
  const x=previaEquipamentoMini(congelar(s),m);
  assert.deepEqual(x,{hp:{total:arena.hpMax,delta:arena.hpMax-limpo.hpMax},atk:{total:arena.atk,delta:arena.atk-limpo.atk},def:{total:arena.def,delta:arena.def-limpo.def}});
  assert.deepEqual(Object.values(x).map(z=>z.total),m===s.idle.equipe[0]?[2008,569,238]:[1757,497,207]);
  assert.deepEqual(s,antes);
 }
});
test('relíquia legal de velocidade não inventa diferença nas três métricas', ()=>{
 const s={idle:{equipe:[{...ab}]}};
 preparar(s,ab,[['talisma','velocidade','cacador']]);
 const x=previaEquipamentoMini(congelar(s),ab);
 assert.deepEqual(Object.values(x).map(z=>z.delta),[0,0,0]);
});
