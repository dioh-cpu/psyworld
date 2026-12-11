import test from 'node:test';
import assert from 'node:assert/strict';
import { criarBatalha, criarUnidade, executar, atorAtual } from './regiao1-estrategia-regras.js';
import { armaUnicaDaLinhagem, equiparArmaUnica, perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
const rng=()=>.5;
const make=(id,especie,lado,equip,extras)=>Object.assign(criarUnidade({id,especie,nivel:85,lado,tier:4,equip}),{hp:1e4,hpMax:1e4,atk:100,def:0,...extras});
function preparar({arma=true,especie='Florivel',shiny=false,ondas=false}={}){
  const s=criarEstadoInicial();const idle=garantirEstadoIdle(s);
  idle.equipe=[{uid:'f',especie,nivel:85,tier:4,estrelas:1}];
  idle.armasUnicas={possuidas:{brotavel:{reforco:0}},equipadas:{}};
  if(arma) assert.equal(equiparArmaUnica(s,'f','brotavel').ok,true);
  const e=perfilCombateEquipamento(s,'f');
  const f=make('f',especie,'a',e,{shiny});
  const a=make('a','Gotalume','a'),o=make('o','Brasinha','a'),l=make('l','Velalume','a');
  const i=make('i','Xistolim','i',null,{atk:30000}), j=make('j','Xistolim','i',null,{atk:30000});
  i.kit[0]={id:'t',nome:'Ataque em grupo (fixture)',tipo:'dano',alvo:'todos',mult:1,cd:1,efeitos:[]};
  const b=criarBatalha([f,a,o,l],[i],{campanhaMini:true,ondas:ondas?[[j]]:[]});
  const agir=(ator,acao)=>{b.rodada++;b.fila=[ator.id];executar(b,acao,rng);};
  const h2=(quem=f)=>{quem.cd[1]=0;agir(quem,{tipo:'habilidade',idx:1});};
  const quebrar=()=>{for(const u of b.aliados) if(u.efeitos.escudo)delete u.efeitos.escudo;};
  const matar=(alvo,quem=i)=>agir(quem,{tipo:'atacar',alvo:alvo.id});
  return {s,b,f,a,o,l,i,j,agir,h2,matar,quebrar};
}
test('arma conserva a técnica; usa 25% de vida e escudo 10% por três turnos',()=>{
  const d=armaUnicaDaLinhagem('Florivel');
  assert.equal(d.linhagem,'brotavel');assert.equal(d.efeitoHabilidade.tipo,'escudo_proprio');
  assert.deepEqual(d.efeitoHabilidade.reviverRegeneracaoFlorivel,{vida:.25,escudo:.1,escudoTurnos:3});
});
test('golpe em área: cada outro aliado revive, mas Florivel não pode se reviver',()=>{
  for(const shiny of [false,true]){
    const {b,f,i,h2,agir,quebrar}=preparar({shiny});
    h2();quebrar();
    assert.equal(b.aliados[0],f);
    agir(i,{tipo:'habilidade',idx:0});
    assert.equal(f.hp,0);
    assert.deepEqual(b.revividosRegeneracaoFlorivel,b.aliados.slice(1).map(u=>u.id));
    for(const u of b.aliados.slice(1)) {
      assert.equal(u.hp,u.hpMax*.25);
      assert.equal(u.efeitos.regeneracao,undefined);
      assert.deepEqual(u.efeitos.escudo,{valor:u.hpMax*.1,turnos:3,fonte:f.id});
      assert.ok(b.evento.alvos.find(a=>a.id===u.id)?.revividoRegeneracao);
    }
    assert.equal(b.fim,null);
  }
});
test('sem regeneração, Regen de outra fonte, regeneração expirada, forma F2 ou arma ausente não revivem',()=>{
  for(const causa of ['sem','outra fonte','expirada','F2','arma ausente']){
    const {b,l,a,h2,matar,quebrar} = preparar(causa==='F2'?{especie:'Brotavel'}:causa==='arma ausente'?{arma:false}:{});
    if(causa!=='sem') h2(causa==='outra fonte'?l:undefined);
    if(causa==='expirada') a.efeitos.regeneracao.turnos=0;
    quebrar();
    matar(a);
    assert.equal(a.hp,0,causa);
    assert.equal(b.revividosRegeneracaoFlorivel,undefined,causa);
  }
});
test('uso por alvo persiste ao avançar de onda; reaplicar Regen não ressuscita o mesmo aliado de novo',()=>{
  const {b,f,i,j,a,o,h2,matar,agir,quebrar}=preparar({ondas:true});
  h2();quebrar();matar(a);assert.equal(a.hp,2500);
  f.atk=30000;agir(f,{tipo:'atacar',alvo:i.id});assert.equal(b.onda,2);
  h2();quebrar();matar(a,j);assert.equal(a.hp,0);
  matar(o,j);assert.equal(o.hp,2500);
  assert.deepEqual(b.revividosRegeneracaoFlorivel,['a','o']);
});
test('DoT letal com Regen válida revive e não executa efeitos que já foram limpos',()=>{
  const {b,a,i,h2,quebrar}=preparar();
  h2();quebrar();
  a.efeitos.queimadura={turnos:2,valor:30000,fonte:i.id};
  a.efeitos.veneno={turnos:2,valor:30000,fonte:i.id};
  b.rodada++;b.fila=[a.id];assert.equal(atorAtual(b),a);
  assert.equal(a.hp,2500);
  assert.deepEqual(a.efeitos,{escudo:{valor:1000,turnos:4,fonte:'f'}});
  assert.deepEqual(b.revividosRegeneracaoFlorivel,['a']);
});
test('o escudo dos 10% absorve dano, expira normalmente e não concede segunda ressurreição',()=>{
  const {b,a,i,h2,quebrar,matar,agir}=preparar();
  h2();quebrar();matar(a);assert.equal(a.hp,2500);
  i.atk=100;matar(a);
  assert.equal(a.hp,2500);assert.ok(a.efeitos.escudo.valor<1000);
  agir(a,{tipo:'defender'});agir(a,{tipo:'defender'});agir(a,{tipo:'defender'});
  assert.equal(a.efeitos.escudo,undefined);
  h2();quebrar();i.atk=30000;matar(a);
  assert.equal(a.hp,0);assert.deepEqual(b.revividosRegeneracaoFlorivel,['a']);
});
