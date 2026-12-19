import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECIES } from '../species.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { bonusAtributosDomadorMini, criarBatalha, criarUnidade, executar , DOMADOR_BALANCO } from './regiao1-estrategia-regras.js';
// O Domador fica fora da batalha no jogo (DOMADOR_BALANCO.ageNaBatalha = false); aqui o mecanismo dormente segue testado.
DOMADOR_BALANCO.ageNaBatalha = true;

const membro = { uid:'test-gota', especie:'Gotalume', nivel:40, tier:4, estrelas:1, formaFase:1 };
function conta(pontuar, atributos = {}) {
  const nomes = ['Gotalume', ...Object.keys(ESPECIES).filter(n=>n !== 'Gotalume')].slice(0,pontuar ? 20 : 1);
  return {idle:{equipe:[membro], jogador:{atributos},
    codex:{especies:Object.fromEntries(nomes.map(n=>[n,{obtido:true}])),
      areasVisitadas:pontuar ? {a:true,b:true,c:true,d:true,e:true,f:true} : {}}}};
}
function montar(save, op = {}) {
  return criarUnidade({ ...membro,id:'a0',lado:'a',baseClasseMini:true,curvaNivelMiniPiloto:true,atributosDomadorMini:bonusAtributosDomadorMini(save), ...op });
}

test('530 pontos na Mini: +16% HP, +12% ATQ, Ficha igual à Arena e sem alterar equipamento/forma', () => {
  for (const formaFase of [1,2,3]) {
    for (const equip of [null,{vidaFlat:30, vidaPct:.1, ataqueFlat:6, ataquePct:.15}]) {
      const normal = montar(conta(false),{formaFase,equip});
      const comCodex = montar(conta(true),{formaFase,equip});
      assert.equal(comCodex.hpMax,Math.round(normal.hpMax*1.16));
      assert.equal(comCodex.hp,comCodex.hpMax);
      assert.equal(comCodex.atk,Math.round(normal.atk*1.12));
      assert.equal(comCodex.def,normal.def);
      assert.equal(comCodex.velocidadeNivel,normal.velocidadeNivel);
      assert.equal(comCodex.formaFase,formaFase);
      if (!equip) {
        const ficha = fichaOnirico({...membro,formaFase},conta(true));
        assert.deepEqual([ficha.hp,ficha.ataque,ficha.defesa],[comCodex.hpMax,comCodex.atk,comCodex.def]);
      }
    }
  }
});

test('Códex não afeta defesa, inimigos, fora da Mini nem multiplica pontos manuais do Domador', () => {
  for (const op of [{lado:'i'},{baseClasseMini:false}]) {
    assert.deepEqual(montar(conta(true),op),montar(conta(false),op));
  }
  const manual={for:3,vit:2,men:5};
  const deltas = (b) => {
    const a = montar(conta(b,manual)), n = montar(conta(b));
    return [a.hpMax-n.hpMax,a.atk-n.atk,a.def-n.def,a.atkElementalMini];
  };
  assert.deepEqual(deltas(true),deltas(false));
});

test('habilidade ofensiva do Domador auxiliar não reaplica o bônus de ataque do Códex', () => {
  const danoApoio = (b) => {
    const s=conta(b,{for:3});
    const u=montar(s);
    const x=criarUnidade({id:'i0',especie:'Xistolim',lado:'i',nivel:60});
    x.def=0;
    x.elemento='neutro';
    const domador={id:'qa',nome:'QA',elemento:'neutro',stats:{poderApoio:1},habilidades:[{nome:'Apoio',tipo:'dano',mult:1,cd:1,alvo:'todos'}]};
    const batalha=criarBatalha([u],[x],{campanhaMini:true,domador,atributosDomadorMini:bonusAtributosDomadorMini(s)});
    batalha.domador.recargas[0]=0;
    batalha.fila=[u.id];
    executar(batalha,{tipo:'atacar'},()=>.5);
    return batalha.eventoDomador.alvos[0].valor;
  };
  assert.equal(danoApoio(true),danoApoio(false));
});
