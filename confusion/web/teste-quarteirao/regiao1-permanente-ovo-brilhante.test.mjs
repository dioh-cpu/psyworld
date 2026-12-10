import test from 'node:test';
import assert from 'node:assert/strict';
import {criarEstadoInicial} from './regiao1-estado.js';
import {garantirEstadoIdle} from './regiao1-idle.js';
import {expDe, invocar, invocarMultiplo, invocarPremioTutorial11, poolBanner} from './regiao1-exp-regras.js';
import {incubarOvo, ovoChocaNaHora} from './regiao1-incubadora-regras.js';
import {CHANCE_OVO_BRILHANTE_PERMANENTE} from './regiao1-banner-chances.js';
import {ORIGEM_OVO_BRILHANTE_PERMANENTE} from './regiao1-ovos-regras.js';
import {renderVitrineAdventurer} from './regiao1-adventurer-vitrine.js';
import {renderResultadoPermanente} from './regiao1-invocacao-resultado-ui.js';
const NOW=Date.UTC(2026,11,10,20), fix=x=>()=>x;
function fixture(tickets=10,gratis=0){
 const s=criarEstadoInicial(); garantirEstadoIdle(s,NOW);
 const e=expDe(s);e.tickets=tickets;e.gratis={saldo:gratis,dia:Math.floor(NOW/86400000)};
 return s;
}
test('0,37% exato, roll separado, prêmio normal e pity idênticos',()=>{
 const a=fixture(), b=fixture();
 let normal=0, bonus=0;
 const hit=invocar(a,()=>{normal++;return 0.2;},NOW,{rngOvo:()=>{bonus++;return 0.00369999;}});
 const miss=invocar(b,fix(0.2),NOW,{rngOvo:fix(0.0037)});
 const {ovoBrilhanteBonus,...rest}=hit;
 assert.equal(CHANCE_OVO_BRILHANTE_PERMANENTE,0.0037); assert(normal>0);assert.equal(bonus,1);
 assert.deepEqual(rest,miss);assert.equal(hit.shiny,false);assert.equal(expDe(a).tickets,9);
 assert.deepEqual(expDe(a).garantias,expDe(b).garantias);
 assert.deepEqual(ovoBrilhanteBonus,{especie:hit.especie,tier:hit.tier,forma:'natural',shiny:true,origem:ORIGEM_OVO_BRILHANTE_PERMANENTE,obtidoEm:NOW});
 assert(poolBanner().some(x=>x.especie===hit.especie&&x.tier===hit.tier));
 assert.equal(a.idle.mochila.ovos.length,b.idle.mochila.ovos.length+1);
});
test('Shiny direto preexistente e ovo podem coexistir; o ovo choca uma vez, sem segunda rolagem',()=>{
 const s=fixture(0,1);s.idle.mochila.ovos='corrompido';
 const r=invocar(s,fix(0),NOW,{rngOvo:fix(0)});
 assert(r.ok&&r.gratis&&r.shiny&&r.ovoBrilhanteBonus);
 assert.equal(expDe(s).gratis.saldo,0);assert.equal(s.idle.mochila.ovos.length,1);
 assert(ovoChocaNaHora(s.idle.mochila.ovos[0]));
 const loaded=JSON.parse(JSON.stringify(s));
 const h=incubarOvo(loaded,0,NOW,()=>assert.fail('ovo já é shiny'));
 assert(h.ok&&h.naHora&&h.onirico.shiny);
 assert.equal(h.onirico.tier,r.tier); assert.equal(h.onirico.especie,r.especie);
 assert(!incubarOvo(loaded,0,NOW).ok);
});
test('lote ×10 rola uma vez por sucesso; sem saldo não consulta bônus',()=>{
 const s=fixture(9,1); let checks=0;
 const r=invocarMultiplo(s,10,fix(.55),{agora:NOW,rngOvo:()=> (++checks===4 ? .003 : .4)});
 assert.equal(checks,10);assert.equal(r.resultados.filter(x=>x.ovoBrilhanteBonus).length,1);
 assert.equal(expDe(s).tickets,0);assert.equal(expDe(s).gratis.saldo,0);
 const no=invocar(s,fix(0),NOW,{rngOvo:()=>assert.fail('sem saldo')});assert(!no.ok);
});
test('tutorial não tem bônus e o rótulo separa as duas chances; recibo mostra o depósito',()=>{
 const s=fixture(); expDe(s).tut.trilha_interativa='invocacao_11'; s.idle.campanhaMini={fases:{'1-1':{vencida:true}}};
 const tutorial=invocarPremioTutorial11(s,fix(.5)); assert(tutorial.ok); assert.equal(tutorial.resultados.length,10);
 assert(!tutorial.resultados.some(r=>r.ovoBrilhanteBonus)); assert.equal(s.idle.mochila.ovos.length,0);
 const html=renderVitrineAdventurer({pool:poolBanner(),progresso:expDe(s),mostrarChances:true});
 assert.match(html,/Onírico Brilhante direto: 0,3%/);
 assert.match(html,/Ovo Brilhante: 0,37%/);
 assert.match(html,/não inclui o prêmio do tutorial/);
 const r=invocar(s,fix(0.5),NOW,{rngOvo:fix(0)});
 const receipt=renderResultadoPermanente({save:s,lote:[r],arteCarta:()=>'',arteIndividuo:()=>''});
 assert.match(receipt,/Ovo Brilhante na Mochila:/);
});
