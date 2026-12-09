import test from 'node:test';
import assert from 'node:assert/strict';
import { valorPrincipalNoNivel, valorPrincipalReliquia, concederReliquia, equiparReliquia,
  equiparReliquiasRecomendadas, perfilCombateEquipamento, reliquiasDe } from './regiao1-reliquias-regras.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';
import { criarUnidade, statsDoNivel } from './regiao1-estrategia-regras.js';
import { bonusDoMembro } from './regiao1-halloween-regras.js';
import { bonusFarmReliquias } from './regiao1-reliquias-farm.js';
import { concluirFaseCampanhaMini } from './regiao1-campanha-mini-regras.js';

const membro = { uid:'fogo', especie:'Brasinha', elemento:'fogo', nivel:1, tier:4, estrelas:1, formaFase:1 };
const novo = () => ({ recompensas:{gold:1000}, idle:{ equipe:[{...membro},{...membro,uid:'outro'}], formacao:['fogo','outro',null,null] } });
function dar(s, conjunto, raridade='comum', parte='amuleto') {
  return concederReliquia(s,{ parte, conjunto, raridade, elemento:'fogo', rng:()=>.95 }).reliquia;
}
test('principal dos Amuletos e degraus de raridade: somente ATQ fixo muda', () => {
  const valores = { comum:4.2, incomum:15, rara:19.5, epica:27.3, lendaria:40.95, mitica:65.52 };
  for (const [rar, esperado] of Object.entries(valores)) {
    assert.equal(valorPrincipalNoNivel('ataque_flat',rar),esperado);
    assert.equal(valorPrincipalNoNivel('ataque_flat',rar,1),Number((esperado*1.02).toFixed(8)));
  }
  assert.equal(valorPrincipalNoNivel('vida_flat','incomum'),26.88);
  assert.equal(valorPrincipalNoNivel('velocidade','incomum'),1.68);
});
test('reproduz Comum Fúria 4,2 x Incomum Caçador 5,04 legado, aplica +15 efetivos sem alterar peça',()=>{
  const s=novo(), comum=dar(s,'furia'), incomum=dar(s,'cacador','incomum');
  const deOutro=dar(s,'furia','rara');
  assert.ok(equiparReliquia(s,'outro',deOutro.id).ok);
  assert.ok(equiparReliquia(s,'fogo',comum.id).ok);
  incomum.principal.valor=5.04;
  assert.equal(valorPrincipalReliquia(comum),4.2);
  assert.equal(valorPrincipalReliquia(incomum),15);
  const original=structuredClone(incomum);
  assert.equal(equiparReliquiasRecomendadas(s,'fogo').equipadas[0].id,incomum.id);
  assert.equal(reliquiasDe(s).equipadas.outro.amuleto,deOutro.id);
  for (const nivel of [1,50,100]) {
    const u=s.idle.equipe[0];u.nivel=nivel;
    const cmd={id:u.uid,especie:u.especie,nivel,lado:'a',curvaNivelMiniPiloto:true,baseClasseMini:true,bonus:bonusDoMembro(u)};
    const q=perfilCombateEquipamento(s,u.uid,statsDoNivel(nivel));
    assert.equal(q.ataqueFlat,15);
    const a=criarUnidade({...cmd,equip:q});
    assert.equal(a.atk-criarUnidade(cmd).atk,15);
    assert.deepEqual(previaEquipamentoMini(s,u).atk,{total:a.atk,delta:15});
  }
  assert.deepEqual(incomum,original);
});
test('Auto equipar mede força dos atributos e só depois prefere o conjunto da classe, sem mudar empates', () => {
  const s=novo(), cacador=dar(s,'cacador','incomum'), furia=dar(s,'furia','incomum');
  assert.equal(equiparReliquiasRecomendadas(s,'fogo').equipadas[0].id,furia.id);
  cacador.secundarios[0].valor=.05;
  furia.secundarios[0].valor=.03;
  assert.equal(equiparReliquiasRecomendadas(s,'fogo').equipadas[0].id,cacador.id);
  assert.equal(equiparReliquiasRecomendadas(s,'fogo').equipadas[0].id,cacador.id);
});
test('Caçador: bônus cumulativos por limiar, média da formação e drop raro separado', () => {
  const s=novo();
  const base=concluirFaseCampanhaMini(structuredClone(s),'1-1',{fim:'vitoria'},{rng:()=>.99,agoraMs:10}).premios;
  for (const [i,parte] of ['amuleto','anel','coroa','talisma'].entries()) {
    const p=dar(s,'cacador','comum',parte);
    p.secundarios=[{attr:'critico',valor:.01},{attr:'dano_critico',valor:.1}];
    assert.ok(equiparReliquia(s,'fogo',p.id).ok);
    const ouro = i >= 2 ? .15 : 0;
    const xp = i >= 3 ? .15 : 0;
    assert.deepEqual(bonusFarmReliquias(s,{incluirCacador:true}),{ouro,xp,drop:0,dropRaroExtra:i >= 1 ? .05 : 0});
    assert.deepEqual(bonusFarmReliquias(s),{ouro:0,xp:0,drop:0,dropRaroExtra:0});
    const { premios } = concluirFaseCampanhaMini(structuredClone(s),'1-1',{fim:'vitoria'},{rng:()=>.99,agoraMs:10});
    assert.equal(premios.ouro,Math.round(base.ouro*(1+ouro)));
    assert.equal(premios.xpFormacao,Math.round(base.xpFormacao*(1+xp)));
  }
});
