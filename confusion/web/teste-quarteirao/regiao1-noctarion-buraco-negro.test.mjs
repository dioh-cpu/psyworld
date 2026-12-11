import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from './regiao1-estrategia-regras.js';
const make=(arma)=>{
 const u=M.criarUnidade({id:'n',especie:'Noctarion',nivel:20,lado:'a',formaFase:3});
 u.equip={passivaArma:arma};
 const alvos=['i1','i2','i3','i4'].map(id=>M.criarUnidade({id,especie:'Sementil',nivel:10,lado:'i'}));
 for(const a of alvos)a.hp=a.hpMax=9000;
 return [M.criarBatalha([u],alvos),u,...alvos];
};
const arma={tipo:'buraco_negro_ataque',multDano:.5};
test('sem valor de dano, sem novo sorteio ou efeito',()=>{
 const [b]=make({tipo:arma.tipo}),[c]=make(null);
 const agir=b=>{let n=0;M.executar(b,{tipo:'atacar',alvo:'i1'},()=>{n++;return 0;});return n;};
 assert.equal(agir(b),agir(c));
 assert.equal(b.evento.buracoNegro,undefined);
 assert.deepEqual(b.inimigos.map(x=>x.hp),c.inimigos.map(x=>x.hp));
});
test('um roll de 10% por ataque, não por acerto; defesa não dispara',()=>{
 const [b]=make(arma);
 M.executar(b,{tipo:'atacar',alvo:'i1'},()=>.10);
 assert.equal(b.evento.buracoNegro,undefined);
 const [c]=make(arma);
 M.executar(c,{tipo:'defender'},()=>0);
 assert.equal(c.evento.buracoNegro,undefined);
});
test('buraco negro acerta vivos, preserva imunidades, 1 turno e nenhuma ação extra',()=>{
 const [b,u,a1,a2,a3,a4]=make(arma);
 a3.equip={imunidadeTurnos:3}; a4.efeitos.invencivel={turnos:3,valor:0};
 M.executar(b,{tipo:'atacar',alvo:'i1'},()=>0);
 assert.equal(b.evento.buracoNegro.alvos.length,4);
 assert.equal(a1.efeitos.atordoamento?.turnos,1);
 assert.equal(a2.efeitos.atordoamento?.turnos,1);
 assert.equal(a3.efeitos.atordoamento,undefined);
 assert.equal(a4.efeitos.atordoamento,undefined);
 assert.equal(a4.hp,9000);
 assert.equal(b.turnos,1);assert.equal(u.turnosJogados,1);
 assert.equal(b.log.filter(x=>x.includes('abriu um Buraco')).length,1);
 M.atorAtual(b);
 assert.equal(a1.efeitos.atordoamento,undefined);
 assert.equal(a2.efeitos.atordoamento,undefined);
});

test('a Adaga conserva crítico e perfuração da Suprema; passiva independente do reforço',async()=>{
 const {CATALOGO_ARMAS_UNICAS,perfilCombateEquipamento} = await import('./regiao1-reliquias-regras.js');
 const def=CATALOGO_ARMAS_UNICAS.noctarn;
 assert.equal(def.attr,'critico');assert.equal(def.efeitoHabilidade.tipo,'ignorar_defesa');
 assert.equal(def.efeitoPassivo.multDano,.5);
 const save={idle:{armasUnicas:{possuidas:{noctarn:{reforco:5}},equipadas:{n:'noctarn'}}}};
 const q=perfilCombateEquipamento(save,'n');
 assert.equal(q.armaUnica.efeitoPassivo.tipo,'buraco_negro_ataque');
 assert.equal(q.armaUnica.efeitoPassivo.multDano,.5);
 assert.equal(q.armaUnica.efeitoHabilidade.valor,.25);
});
