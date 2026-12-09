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
  const argumentos={id:m.uid,especie:m.especie,nivel:m.nivel,lado:'a',curvaNivelMiniPiloto:true,baseClasseMini:true,bonus:bonusDoMembro(m)};
  const limpo=criarUnidade(argumentos);
  const arena=criarUnidade({...argumentos,equip});
  const x=previaEquipamentoMini(congelar(s),m);
  assert.deepEqual(x,{hp:{total:arena.hpMax,delta:arena.hpMax-limpo.hpMax},atk:{total:arena.atk,delta:arena.atk-limpo.atk},def:{total:arena.def,delta:arena.def-limpo.def}});
  assert.deepEqual(s,antes);
 }
});
test('relíquia legal de velocidade não inventa diferença nas três métricas', ()=>{
 const s={idle:{equipe:[{...ab}]}};
 preparar(s,ab,[['talisma','velocidade','cacador']]);
 const x=previaEquipamentoMini(congelar(s),ab);
 assert.deepEqual(Object.values(x).map(z=>z.delta),[0,0,0]);
});

test('N373: abrir a prévia calcula relíquias legadas sem copiar normalização ao save', () => {
  const save = { idle: { equipe: [{ ...va }] } };
  preparar(save, va, opts);
  const avulsa = concederReliquia(save, { parte: 'coroa', elemento: 'agua', raridade: 'rara', rng: () => 0.5 });
  assert.ok(avulsa.ok);
  for (const item of save.idle.reliquias.bolsa) {
    delete item.versaoAtributos;
    item.secundarios = [];
  }
  const antes = structuredClone(save);
  const descartavel = structuredClone(save);
  perfilCombateEquipamento(descartavel, va.uid, statsDoNivel(va.nivel));
  const esperado = previaEquipamentoMini(descartavel, va);
  assert.ok(esperado.hp.delta > 0);
  assert.deepEqual(previaEquipamentoMini(congelar(save), va), esperado);
  assert.deepEqual(save, antes);
});

test('abrir Equipe pode ler crítico sem tocar nos objetos antigos da Bolsa', async () => {
  const { estadoEquipamentoParaPrevia } = await import('./regiao1-ficha-equip-mini.js');
  const save = { idle: { equipe: [{ ...va }] } };
  preparar(save, va, [['amuleto','ataque_flat','furia']]);
  assert.ok(concederReliquia(save, { parte: 'coroa', elemento: 'agua', raridade: 'rara', rng: () => 0.5 }).ok);
  for (const item of save.idle.reliquias.bolsa) {
    delete item.versaoAtributos;
    item.secundarios = [];
  }
  const antes = structuredClone(save);
  const antigo = perfilCombateEquipamento(structuredClone(save), va.uid).critico;
  const leitura = estadoEquipamentoParaPrevia(congelar(save), va.uid);
  assert.equal(leitura.idle.reliquias.bolsa.length, 1);
  assert.equal(perfilCombateEquipamento(leitura, va.uid).critico, antigo);
  assert.deepEqual(save, antes);
});
