import test from 'node:test';
import assert from 'node:assert/strict';
import { criarExtrasMini, dialogoExtraMini } from './regiao1-mini-historias-extras.js';
import { FASES_CAMPANHA_POR_ID as catalogo, caminhoPanoramaCapitulo as panorama }
  from './regiao1-campanha-mini-regras.js';

const antes=structuredClone(catalogo);
const extras=criarExtrasMini(catalogo,panorama);
test('12 cenas opcionais; fontes e chaves isoladas, mídia reaproveitada, dados congelados',()=>{
  assert.equal(Object.keys(extras).length,12);
  const titulos=new Set();
  assert.deepEqual(criarExtrasMini(catalogo,panorama),extras);
  for(const [id,extra] of Object.entries(extras)){
    const {capitulo}=extra;
    assert.equal(id,`extra:C${capitulo}`);
    assert.ok(!Object.hasOwn(catalogo,id));
    assert.equal(extra.opcional,true);
    assert.ok(!Object.hasOwn(extra,'energia'));
    assert.ok(!Object.hasOwn(extra,'premios'));
    assert.equal(extra.arena,panorama(capitulo));
    assert.ok(catalogo[extra.aposFase]?.capitulo===capitulo);
    assert.notEqual(catalogo[extra.aposFase]?.tipo,'chefe');
    assert.ok(Object.isFrozen(extra.ondas[0][0][3]));
    assert.notStrictEqual(extra.ondas[0][0][3],catalogo[extra.aposFase].ondas[0][0][3]);
    titulos.add(extra.nome);
  }
  assert.equal(titulos.size,12);
  assert.deepEqual(catalogo,antes);
});
test('cada dupla+trio combina fontes distintas do mesmo território e não copia uma fase inteira',()=>{
  for(const extra of Object.values(extras)){
    const {capitulo,aposFase,ondas}=extra;
    const faseB=catalogo[aposFase];
    const faseA=catalogo[`${capitulo}-${faseB.numero-1}`];
    assert.deepEqual(ondas.map(x=>x.length),[2,3]);
    const id=e=>JSON.stringify(e.slice(0,3));
    assert.deepEqual(ondas[0].map(id),faseA.ondas[0].slice(0,2).map(id));
    assert.deepEqual(ondas[1].slice(0,2).map(id),faseB.ondas[0].slice(0,2).map(id));
    assert.ok(faseA.ondas[1].map(id).includes(id(ondas[1][2])));
    assert.equal(new Set(ondas[1].map(x=>x[0])).size,3);
    for(const e of ondas.flat()) {
      assert.ok(!e[3].chefe&&!e[3].elite&&!e[3].visitaMini);
      assert.ok(e[0]!=='Mortálio');
    }
    for(const fase of Object.values(catalogo).filter(f=>f.capitulo===capitulo)){
      assert.notDeepEqual(ondas.map(w=>w.map(id)),fase.ondas.map(w=>w.map(id)));
    }
  }
});
test('cenas têm ação acessível, variação por inicial e desfecho; entradas inválidas não desbloqueiam nada',()=>{
  const elenco=['Brasinha','Gotalume','Sementil'];
  for(const extra of Object.values(extras)){
    const alternativas=[];
    for(const inicial of elenco){
      const linhas=dialogoExtraMini(extra,'antes',inicial);
      assert.match(linhas[0].texto,/^\[[^\]]+\]$/);
      assert.equal(linhas.filter(l=>elenco.includes(l.quem)).length,1);
      assert.equal(linhas.at(-1).quem,inicial);
      alternativas.push(linhas.at(-1).texto);
      assert.ok(dialogoExtraMini(extra,'depois',inicial).length>0);
    }
    assert.equal(new Set(alternativas).size,3);
    assert.equal(dialogoExtraMini(extra,'antes','__proto__').length,2);
    assert.deepEqual(dialogoExtraMini(extra,'aguarda','Brasinha'),[]);
  }
  assert.deepEqual(criarExtrasMini({},panorama),{});
  assert.deepEqual(criarExtrasMini(catalogo,()=>null),{});
});

test('rota opcional aplica a mesma vida, defesa e ataque da Mini sem carregar save ou UID', async () => {
  const { prepararCombateExtraMini } = await import('./regiao1-campanha-mini.js');
  const { prepararAliadoDaArena } = await import('./regiao1-batalha-tela.js');
  const { prepararEquipeDaMini } = await import('./regiao1-campanha-mini-equipe.js');
  const { concederReliquia, equiparReliquia } = await import('./regiao1-reliquias-regras.js');
  const { domadoresDe } = await import('./regiao1-domadores-regras.js');
  const m = { uid:'a-test', especie:'Brasinha', nivel:50, elemento:'fogo' };
  const save = { idle:{ equipe:[m], formacao:[null,m.uid,null,null], jogador:{ xp:4500, atributos:{ vit:8, for:5 } } } };
  const { reliquia } = concederReliquia(save,{ parte:'coroa', conjunto:'vigor', elemento:'fogo', raridade:'rara', rng:()=>.5 });
  assert.equal(equiparReliquia(save,m.uid,reliquia.id).ok,true);
  const d = domadoresDe(save);
  d.desbloqueados.manipulador = true;
  d.ativo = 'manipulador';
  const antes = structuredClone(save);
  const c = prepararCombateExtraMini(save);
  assert.deepEqual(save,antes);
  assert.equal(c.domador.id,'manipulador');
  assert.ok(c.nivelDomadorJogador > 1);
  assert.equal(c.aliados[0].vaga,1);
  assert.ok(c.aliados[0].equip.vidaFlat > 0);
  assert.ok(!Object.hasOwn(c,'save') && !Object.hasOwn(c.aliados[0],'uid'));
  const isolada = prepararAliadoDaArena(c.aliados[0],0,{...c,campanhaMini:true});
  const normal = prepararAliadoDaArena(prepararEquipeDaMini(m),0,{save:structuredClone(save),campanhaMini:true});
  const antiga = prepararAliadoDaArena(prepararEquipeDaMini(m),0,{campanhaMini:true});
  assert.deepEqual([isolada.hpMax,isolada.atk,isolada.def],[normal.hpMax,normal.atk,normal.def]);
  assert.ok(isolada.hpMax > antiga.hpMax);
  c.domador.recargas[0] = 8;
  c.aliados[0].equip.vidaFlat = 0;
  assert.deepEqual(save,antes);
});
