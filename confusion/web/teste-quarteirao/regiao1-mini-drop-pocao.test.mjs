import test from 'node:test';
import assert from 'node:assert/strict';
import { chancesPocaoVitoriaMini, sortearPocaoVitoriaMini, campanhaMiniDe, concluirFaseCampanhaMini, CAPITULOS_CAMPANHA_MINI } from './regiao1-campanha-mini-regras.js';
import { hwDe } from './regiao1-halloween-regras.js';

const vitoria = { venceu:true, classes:{}, elementos:{}, todosVivos:true };
const agoraMs = Date.UTC(2026, 1, 22);
const novo = () => ({idle:{},recompensas:{gold:0,diamantes:0,xp:0}});
const rolagens = (...fila) => () => fila.shift() ?? .99999;
test('todas as etapas somam 25% com Média só do capítulo 4 e Grande só do 8', () => {
  for (const capitulo of [1,2,3,4,5,6,7,8,9,10,11,12]) for (const tipo of ['normal','elite','chefe','escondida']) {
    const fase={capitulo,tipo}, c=chancesPocaoVitoriaMini(fase);
    assert.equal(Object.values(c).reduce((a,b)=>a+b,0),25);
    assert.equal(c.pocao_xp_m > 0,capitulo>=4);
    assert.equal(c.pocao_xp_g > 0,capitulo>=8);
    assert.equal(sortearPocaoVitoriaMini(fase,()=>.2499),capitulo>=8?'pocao_xp_g':c.pocao_xp_m?'pocao_xp_m':'pocao_xp_p');
    assert.equal(sortearPocaoVitoriaMini(fase,()=>.25),null);
  }
});
test('primeira vitória mantém prêmio garantido e pode ganhar extra; repetir também pode', () => {
  const s=novo();
  const jogar=(batalhaId,rng)=>concluirFaseCampanhaMini(s,'1-1',vitoria,{agoraMs,batalhaId,rng});
  assert.equal(jogar('primeira',rolagens(.99,.99,0)).premios.pocoes.pocao_xp_p,2);
  assert.equal(jogar('repete',rolagens(.99,.99,0)).premios.pocoes.pocao_xp_p,1);
  assert.equal(jogar('repete',()=>{throw Error('não rola de novo');}).jaPago,true);
  assert.equal(jogar('sem-drop',()=>.99).premios.pocoes.pocao_xp_p,undefined);
  assert.equal(hwDe(s).pocoes.pocao_xp_p,3);
});
test('derrota e fuga não rolam poções',()=>{
  const s=novo();
  for(const r of [{derrota:true},{motivoFim:'fuga'}]){
    const out=concluirFaseCampanhaMini(s,'1-1',r,{agoraMs,rng:()=>{throw Error('não deve rolar');}});
    assert.equal(out.venceu,false);
    assert.equal(out.premios.pocoes,undefined);
  }
  assert.equal(hwDe(s).pocoes.pocao_xp_p || 0,0);
});

test('prêmio fixo na primeira vitória de chefes e fases escondidas respeita o capítulo', () => {
  for (const { capitulo, fases } of CAPITULOS_CAMPANHA_MINI) {
    const s = novo(), cm = campanhaMiniDe(s);
    for (const f of CAPITULOS_CAMPANHA_MINI.flatMap(c=>c.fases)) {
      cm.fases[f.id] = { vencida: true, estrelas: 3, concluidas: 1 };
    }
    for (const f of fases.filter(f=>['chefe','escondida'].includes(f.tipo))) {
      const out = concluirFaseCampanhaMini(s,f.id,vitoria,{agoraMs,rng:()=>.99});
      assert.equal(out.venceu,true,f.id);
      assert.deepEqual(out.premios.pocoes,{ [capitulo>=4?'pocao_xp_m':'pocao_xp_p']: 1 },f.id);
    }
  }
});
