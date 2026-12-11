import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planejarSubirEstrelaComOvos as planejar,subirEstrelaComOvos as pagar,subirEstrela} from './regiao1-criacao-regras.js';
const Neb='Nebulimperatriz';
const ovo=(op={})=>({especie:Neb,tier:6,origem:'banner-semanal-nebulimperatriz',...op});
const membro=(uid,op={})=>({uid,especie:Neb,tier:6,estrelas:4,nivel:63,xp:1234,...op});
const criar=(ovos,equipe=[membro('p')])=>({idle:{equipe,formacao:['p'],mochila:{ovos},fragmentosMiticos:{6:33},incubadora:{chocando:[]}},recompensas:{diamantes:90,gold:12}});
test('T6 4→5 usa somente 1 ovo resolvido sem nascer, preserva o principal e os outros ovos',()=>{
 const bom=ovo(), resto=[ovo({shiny:true}),ovo({brilhante:true}),ovo({tier:5}),ovo({especie:'Abyssar'}),ovo({elenco:['Abyssar']})];
 const s=criar([...resto,bom,ovo()]);
 const corpo=structuredClone(s);const p=planejar(s,0);
 assert.deepEqual(s,corpo);assert.equal(p.ovos.length,1);assert.equal(p.ovos[0],bom);assert.equal(p.copias.length,0);
 assert.equal(subirEstrela(s,0).ok,false,'fluxo normal não consome ovos automaticamente');
 const r=pagar(s,p);assert.equal(r.ok,true);assert.equal(r.ovosConsumidos,1);
 assert.deepEqual(s.idle.equipe,[membro('p',{estrelas:5,raridade:6})]);assert.equal(s.idle.mochila.ovos.length,6);
 for(const e of resto)assert.ok(s.idle.mochila.ovos.includes(e));assert.deepEqual(s.recompensas,corpo.recompensas);
 assert.equal(s.idle.fragmentosMiticos[6],33);assert.equal(pagar(s,p).ok,false);
 assert.equal(planejar(s,0).ok,false,'5★+ usa só fragmentos');
});
test('Ovo legado normal resolvido sim; shiny de origem sem flag, genérico, fila e referências duplicadas não',()=>{
 const legado=ovo({tier:undefined});assert.equal(planejar(criar([legado]),0).ovos[0],legado);
 const q=ovo(), duas=ovo(), s=criar([q,duas,duas,{tipo:'ovoT5',tier:6},ovo({origem:'banner-semanal-nebulimperatriz-shiny'}),ovo({temporada:true}),ovo({tier:5})]);
 s.idle.incubadora.chocando.push({ovo:q});
 const antes=structuredClone(s);assert.equal(planejar(s,0).ok,false);assert.deepEqual(s,antes);
});
test('T1–5 mistura ovo mesmo tier com cópia livre e não consome unidade equipada, inicial ou Shiny',()=>{
 const alvo=membro('p',{especie:'Noctarn',tier:4,estrelas:6});
 const eq=[alvo,...['formacao','arma','ini','shiny','livre'].map(x=>({...alvo,uid:x,estrelas:1, ...(x==='ini'?{inicial:true}:x==='shiny'?{shiny:true}:{})}))];
 const errado={especie:'Noctarn',tier:3},bom={especie:'Noctarn',tier:4},s=criar([errado,bom],eq);
 s.idle.formacao.push('formacao'); s.idle.armasUnicas={equipadas:{arma:'noctarn'}};
 const p=planejar(s,0);assert.equal(p.custo,2);assert.equal(p.ovos[0],bom);assert.equal(p.copias[0].uid,'livre');
 assert.equal(pagar(s,p).ok,true);assert.deepEqual(eq.map(x=>x.uid),['p','formacao','arma','ini','shiny']);
 assert.deepEqual(s.idle.mochila.ovos,[errado]);assert.equal(alvo.estrelas,7);
});
test('Confirmação antiga rejeita reordenação que mudaria o ovo, chegada na fila, remoção, troca de alvo e estrela',()=>{
 for(const manip of [s=>s.idle.mochila.ovos.unshift(ovo()),s=>s.idle.incubadora.chocando.push({ovo:s.idle.mochila.ovos[0]}),s=>s.idle.mochila.ovos.shift(),s=>s.idle.equipe[0]=membro('p'),s=>s.idle.equipe[0].estrelas=3]){
  const s=criar([ovo()]);const p=planejar(s,0);manip(s);const antes=structuredClone(s);
  assert.equal(pagar(s,p).ok,false);assert.deepEqual(s,antes);
 }
});

test('Ovo da forma inicial vale na mesma linhagem, mas nunca de outro tier ou linhagem', () => {
 const alvo = membro('p', { especie: 'Ignaraz', tier: 4, estrelas: 5 });
 const bom = { especie: 'Brasinha', tier: 4 };
 const extras = [{ especie: 'Brasinha', tier: 3 }, { especie: 'Sementil', tier: 4 }];
 const s = criar([...extras, bom], [alvo]);
 const plano = planejar(s, 0);
 assert.deepEqual(plano.ovos, [bom]);
 assert.equal(pagar(s, plano).ok, true);
 assert.deepEqual(s.idle.mochila.ovos, extras);
 assert.equal(alvo.estrelas, 6);
});
