import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from './regiao1-estrategia-regras.js';
import {CATALOGO_ARMAS_UNICAS} from './regiao1-reliquias-regras.js';
const def=CATALOGO_ARMAS_UNICAS.solarin;
const rng=()=>0;
function partida(armado=true){
 const h=M.criarUnidade({id:'h',especie:'Helíssio',lado:'a',nivel:30,formaFase:3,equip:armado?{armaUnica:def}:{}});
 const a=M.criarUnidade({id:'a',especie:'Sementil',lado:'a',nivel:12});
 const d=M.criarUnidade({id:'d',especie:'Penumbrio',lado:'a',nivel:11});d.hp=0;
 const e=M.criarUnidade({id:'e',especie:'Brasinha',lado:'i',nivel:14}); e.hpMax=e.hp=1500;
 const f=M.criarUnidade({id:'f',especie:'Sementil',lado:'i',nivel:9}); f.hpMax=f.hp=3000;
 return {b:M.criarBatalha([h,a,d],[e,f]),h,a,d,e,f};
}
test('ataque em área pega só primeiro acerto válido e não troca escudo mais forte',()=>{
 const {b,h,a,d,e,f}=partida();
 assert.equal(def.attr,'bonus_cura');assert.equal(def.efeitoHabilidade.tipo,'purificar_aliados');
 h.kit[0]={id:'fixture_areal',nome:'Fixture em área',alvo:'todos',tipo:'dano',mult:.1,cd:0};
 a.efeitos.escudo={turnos:2,valor:999,fonte:'a'};
 M.executar(b,{tipo:'habilidade',idx:0},rng);
 assert.equal(b.evento.alvos.length,2);
 assert.deepEqual(b.evento.escudoAlvorada,{protegidos:['h'],valor:225,fonte:'h'});
 assert.equal(h.efeitos.escudo.turnos,3);assert.equal(h.efeitos.escudo.valor,225);
 assert.equal(a.efeitos.escudo.valor,999);assert.equal(d.efeitos.escudo,undefined);
 assert.equal(e.efeitos.escudo,undefined);assert.equal(f.efeitos.escudo,undefined);
});
test('dano periódico revive full uma vez, escuda vivos; morte seguinte é definitiva',()=>{
 const {b,h,a,d}=partida();
 h.hp=1;h.efeitos.veneno={fonte:'e',turnos:3,valor:10};
 M.atorAtual(b);
 assert.equal(h.hp,h.hpMax);
 assert.equal(h.efeitos.escudo.valor,h.hpMax);
 assert.equal(a.efeitos.escudo.valor,h.hpMax);
 assert.equal(d.hp,0);
 assert.equal(b.antes.filter(x=>x.tipo==='renascerHelissio').length,1);
 delete h.efeitos.escudo; h.hp=1;
 M.executar(b,{tipo:'defender'},rng);
 for(let k=0;k<4&&h.hp>0;k++)M.executar(b,{tipo:'defender'},rng);
 assert.equal(h.hp,0);
 assert.equal(b.log.filter(x=>x.includes('renasceu')).length,1);
});
test('sem arma: nenhuma ressurreição; defender armado não escuda',()=>{
 const {b,h}=partida(false);
 h.hp=1;h.efeitos.veneno={fonte:'e',turnos:3,valor:10};
 M.atorAtual(b);
 assert.equal(h.hp,0);
 const c=partida();M.executar(c.b,{tipo:'defender'},rng);
 assert.equal(c.h.efeitos.escudo,undefined);
});
