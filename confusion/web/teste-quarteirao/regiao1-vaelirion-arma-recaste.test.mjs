import test from 'node:test';
import assert from 'node:assert/strict';
import { criarBatalha, criarUnidade, executar, atorAtual, decidir } from './regiao1-estrategia-regras.js';
import { armaUnicaDaLinhagem, equiparArmaUnica, perfilCombateEquipamento } from './regiao1-reliquias-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
const rng=()=>.5;
const make=(id,especie,lado,equip,extras)=>Object.assign(criarUnidade({id,especie,nivel:85,lado,tier:4,equip}),{hp:1e4,hpMax:1e4,atk:300,def:0,elemento:'neutro',elementoSecundario:null,...extras});
function perfil(especie,uid,arma){
  const s=criarEstadoInicial(), d=garantirEstadoIdle(s);
  d.equipe=[{uid,especie,nivel:85,tier:4,estrelas:1}];
  d.armasUnicas={possuidas:{[arma]:{reforco:0}},equipadas:{}};
  assert.equal(equiparArmaUnica(s,uid,arma).ok,true);
  return perfilCombateEquipamento(s,uid);
}
function preparar({especie='Vaelirion',arma=true,hps=[1,1,10000],onda=false,revive=false}={}){
  const v=make('v',especie,'a',arma?perfil(especie,'v','vaelith'):null);
  const inimigos=hps.map((hp,i)=>make('i'+i,'Xistolim','i',null,{hp}));
  if(revive) inimigos.push(make('f','Florivel','i',perfil('Florivel','f','brotavel')));
  const proxima=make('proxima','Xistolim','i',null,{hp:1});
  const b=criarBatalha([v],inimigos,{campanhaMini:true,ondas:onda?[[proxima]]:[]});
  const prepararTurno=(ator=v)=>{ b.rodada++; b.fila=[ator.id]; };
  const agir=(acao,ator=v)=>{prepararTurno(ator);executar(b,acao,rng);};
  return {b,v,i:inimigos[0],j:inimigos[1],k:inimigos[2],f:inimigos.at(-1),proxima,agir,prepararTurno};
}
test('H1: repete manualmente uma vez no próximo válido, ainda que a cópia também mate',()=>{
  const {b,v,i,j,k,agir}=preparar();
  assert.equal(armaUnicaDaLinhagem('Vaelirion').efeitoHabilidade.tipo,'espalhar_dano');
  agir({tipo:'habilidade',idx:0,alvo:i.id});
  assert.equal(v.kit[0].id,'arco_ciano');assert.equal(b.evento.hab,v.kit[0]);
  assert.deepEqual(b.evento.recasteVaelirion,{idx:0,inicioAlvos:1});
  assert.deepEqual(b.evento.alvos.map(a=>[a.id,a.morreu]),[[i.id,true],[j.id,true]]);
  assert.equal(k.hp,k.hpMax);assert.equal(b.turnos,1);
  assert.equal(v.cd[0],1);assert.equal(v.supremaMini.ataques,1);assert.equal(v.turnosJogados,1);
});
test('H3 e Suprema em área: vários abates disparam um recaste, cooldown e uso de Suprema não dobram',()=>{
  for(const idx of [2,3]){
    const {b,v,i,j,k,agir}=preparar({hps:[1,1,10000,10000]});
    if(idx===3) v.supremaMini.ataques=2;
    agir({tipo:'habilidade',idx});
    assert.deepEqual(b.evento.recasteVaelirion,{idx,inicioAlvos:4});
    assert.deepEqual(b.evento.alvos.slice(4).map(a=>a.id),[k.id,'i3']);
    assert.equal(i.hp,0);assert.equal(j.hp,0);assert.equal(b.turnos,1);
    assert.equal(v.supremaMini.recarga,idx===3?4:0);
    assert.equal(b.supremas?.a||0,idx===3?1:0);
    if(idx===2) assert.equal(v.cd[2],5);
  }
});
test('sem alvos na mesma onda, não atinge a próxima; alvo invulnerável sozinho também não força recaste',()=>{
  const {b,i,proxima,agir}=preparar({hps:[1],onda:true});
  agir({tipo:'habilidade',idx:0,alvo:i.id});
  assert.equal(b.evento.recasteVaelirion,undefined);
  assert.equal(b.onda,2);assert.equal(proxima.hp,1);
  const inv=preparar({hps:[1,1]});
  inv.j.efeitos.invencivel={turnos:3,fonte:inv.j.id};
  inv.agir({tipo:'habilidade',idx:0,alvo:inv.i.id});
  assert.equal(inv.b.evento.recasteVaelirion,undefined);
});
test('auto escolhe habilidade elegível; desligar a habilidade, cancelar, estarem em recarga ou faltar a arma não gera repetição indevida',()=>{
  for(const teste of ['auto','bloqueada','cancelada','recarga','sem arma','F2','H2']){
    const {b,v,i,agir,prepararTurno}=preparar(teste==='sem arma'?{arma:false}:teste==='F2'?{especie:'Vaelith'}:{});
    v.autoHabilidadesBloqueadas=new Set(v.kit.slice(teste==='bloqueada'?0:1).map(h=>h.id));
    if(teste==='auto'||teste==='bloqueada'){
      prepararTurno();
      executar(b,decidir(b,atorAtual(b),rng),rng);
    } else {
      if(teste==='recarga') v.cd[0]=2;
      agir(teste==='cancelada'?{tipo:'esperar'}:{tipo:'habilidade',idx:teste==='H2'?1:0,alvo:i.id});
    }
    assert.equal(Boolean(b.evento.recasteVaelirion),teste==='auto',teste);
  }
});
test('morte por regeneração revertida ou por dano periódico não é abate direto do Vaelirion',()=>{
  {
    const {b,v,i,f,agir}=preparar({hps:[10000,10000],revive:true});
    agir({tipo:'habilidade',idx:1},f); // Espora Verde do Guardião equipado, como inimigo.
    assert.equal(i.efeitos.regeneracao.fonte,f.id);
    i.hp=1;delete i.efeitos.escudo;
    agir({tipo:'habilidade',idx:0,alvo:i.id},v);
    assert.equal(i.hp,2500);
    assert.equal(b.evento.alvos[0].revividoRegeneracao,true);
    assert.equal(b.evento.recasteVaelirion,undefined);
  }
  {
    const {b,v,i,j,agir,prepararTurno}=preparar({hps:[1,10000]});
    i.efeitos.queimadura={turnos:2,valor:10,fonte:v.id};
    prepararTurno(i); atorAtual(b); assert.equal(i.hp,0);
    agir({tipo:'habilidade',idx:0,alvo:j.id});
    assert.equal(b.evento.recasteVaelirion,undefined);
  }
});
