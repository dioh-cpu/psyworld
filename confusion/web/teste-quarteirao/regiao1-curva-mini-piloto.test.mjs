import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atributosBaseNivelPiloto, velocidadeNivelPiloto, criarUnidade, criarBatalha, atorAtual, statsDoNivel, NIVEL_MAX_CURVA_MINI_PILOTO} from './regiao1-estrategia-regras.js';
import {FASES_CAMPANHA_POR_ID} from './regiao1-campanha-mini-regras.js';

const quase=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(1,Math.abs(b))*1e-10,`${a} != ${b}`);
const base=(n,p='mago')=>atributosBaseNivelPiloto(n,p);
test('piso preserva avanço fixo maior e só compõe depois, sem arredondar', ()=>{
 assert.deepEqual(base(20),{hp:318,atk:65,def:32.0});
 for(const n of [20,50,100,200,288,600])for(const classe of ['mago','guerreiro','tanque','suporte','assassino']){
   const a=base(n-1,classe), b=base(n,classe);
   for (const [k,passo] of Object.entries({hp:13,atk:2.8,def:1.4})){
     const taxa=({hp:'suporte',atk:'guerreiro',def:'tanque'})[k]===classe ? 0.04:0.02;
     quase(b[k] - a[k],Math.max(passo,a[k]*taxa));
   }
   const v=velocidadeNivelPiloto(n,classe), ant=velocidadeNivelPiloto(n-1,classe);
   quase(v - ant,Math.max(1.2,ant*(classe==='assassino'?.04:.02)));
 }
});
test('Assassino acelera VEL, jamais ATQ; Guerreiro acelera ATQ, jamais VEL', ()=>{
 for(const n of [50,100,200]){
  assert.deepEqual(base(n,'assassino'),base(n,'mago'));
  assert.equal(base(n,'guerreiro').hp,base(n,'mago').hp);
  assert.equal(base(n,'guerreiro').def,base(n,'mago').def);
  assert.ok(base(n,'guerreiro').atk>base(n,'mago').atk);
  quase(velocidadeNivelPiloto(n,'guerreiro')/velocidadeNivelPiloto(n-1,'guerreiro'),1.02);
  quase(velocidadeNivelPiloto(n,'assassino')/velocidadeNivelPiloto(n-1,'assassino'),1.04);
 }
});
test('Mini mantém tier, estrelas, lados, efeito de relíquia e CD; modo normal não recebe VEL do piloto', ()=>{
 const m={especie:'Vaelirion',nivel:100,tier:5,estrelas:2,formaFase:3,equip:{velocidadePct:0.5,vidaFlat:10}};
 const a=criarUnidade({id:'a',lado:'a',...m,curvaNivelMiniPiloto:true});
 const i=criarUnidade({id:'i',lado:'i',...m,curvaNivelMiniPiloto:true});
 const n=criarUnidade({id:'n',lado:'a',...m});
 assert.equal(a.hpMax,i.hpMax);assert.equal(a.def,i.def);
 assert.equal(a.tier,n.tier);assert.equal(a.estrelas,n.estrelas);
 assert.equal(a.velBonus,n.velBonus);assert.deepEqual(a.cd,n.cd);
 assert.equal(n.velocidadeNivel,undefined);assert.ok(a.hpMax>n.hpMax);
 assert.deepEqual(statsDoNivel(20,'ataque'),statsDoNivel(20,'ataque','mago'));
});
test('a maior velocidade age primeiro somente quando opt-in; o limite do piloto cobre todos os níveis de fases', ()=>{
 const par=(p)=>[
  criarUnidade({id:'p',especie:'Abyssar',lado:'a',nivel:50,curvaNivelMiniPiloto:p}),
  criarUnidade({id:'i',especie:'Vaelirion',lado:'i',nivel:51,curvaNivelMiniPiloto:p}),
 ];
 assert.equal(atorAtual(criarBatalha([par(false)[0]],[par(false)[1]])).id,'i');
 assert.equal(atorAtual(criarBatalha([par(true)[0]],[par(true)[1]])).id,'p');
 const max=Math.max(...Object.values(FASES_CAMPANHA_POR_ID).flatMap(f=>(f.ondas||[f.inimigos]).flatMap(l=>l.map(u=>u[1]))));
 assert.ok(max<=NIVEL_MAX_CURVA_MINI_PILOTO);
 for(const classe of ['assassino','guerreiro','tanque','suporte','mago']){
  for(const x of [...Object.values(base(NIVEL_MAX_CURVA_MINI_PILOTO,classe)),velocidadeNivelPiloto(NIVEL_MAX_CURVA_MINI_PILOTO,classe)])
   assert.ok(x>0&&Number.isSafeInteger(Math.round(x)));
 }
});
test('opt-in é explícito, somente no seletor Mini e não guarda a preferência no save', ()=>{
 const page=readFileSync(new URL('./regiao1-campanha-mini.js',import.meta.url),'utf8');
 assert.match(page,/data-cm-curva-piloto aria-pressed="false"/);
 assert.match(page,/sessionStorage\.setItem\(CHAVE_CURVA_MINI_PILOTO/);
 assert.match(page,/const curvaNivelMiniPiloto = usarCurvaPiloto && niveis\.every/);
 const adapt=readFileSync(new URL('./regiao1-batalha-tela.js',import.meta.url),'utf8');
 assert.equal((adapt.match(/curvaNivelMiniPiloto: c\.curvaNivelMiniPiloto === true/g)||[]).length,2);
});
