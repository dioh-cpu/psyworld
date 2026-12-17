import test from 'node:test';
import assert from 'node:assert/strict';
import { idleCap1R2, criarIdleCap1R2, combinarIdleCap1, temIdleArenaF1, estiloIdleF1 } from './regiao1-idles-cap1-r2.js';
const loc = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html');
const req = { especie: 'Fixture', forma: 1, lado: 'a', miniCap1: true };
const url = 'https://confusion-waves-lab-assets.pages.dev/assets/confusion/animacoes/capitulo-1/cindrapo-f1-idle.webm';
test('padrão inerte e escopo estrito sem interferir nas outras formas', () => {
  const clipes = { Fixture: { direita: url } };
  assert.equal(idleCap1R2(req, { loc }), null);
  assert.deepEqual(idleCap1R2(req,{loc,clipes}), {url,espelhar:false,caixa:undefined});
  assert.equal(idleCap1R2({...req,forma:2},{loc,clipes}), null);
  assert.equal(idleCap1R2({...req,miniCap1:false},{loc,clipes}), null);
  assert.equal(idleCap1R2(req,{loc,clipes,reduzirMovimento:true}), null);
  assert.equal(idleCap1R2(req,{loc:new URL(loc.origin + '/jogar'),clipes}), null);
  assert.equal(idleCap1R2(req,{loc,clipes:{Fixture:{direita:url+'?x=1'}}}), null);
});
test('preferência por esquerda nativa; espelho requer autorização da mídia', () => {
  const r = {...req,lado:'i'}, clipes = {Fixture:{direita:url}};
  assert.equal(idleCap1R2(r,{loc,clipes}),null);
  clipes.Fixture.espelhoAprovado=true;
  assert.deepEqual(idleCap1R2(r,{loc,clipes}),{url,espelhar:true,caixa:undefined});
  clipes.Fixture.esquerda=url.replace('cindrapo','coralico');
  assert.equal(idleCap1R2(r,{loc,clipes}).espelhar,false);
});
function dom(){
  let removido=false;
  const base={style:{visibility:'visible'}};
  const v=new EventTarget();
  Object.assign(v,{style:{setProperty(){}},setAttribute(){},pause(){},load(){},removeAttribute(){},remove(){removido=true},play(){assert.equal(this.crossOrigin,'anonymous');return Promise.resolve()}});
  const fig={dataset:{},ownerDocument:{createElement:()=>v},append(){},querySelectorAll:()=>[base]};
  return {fig,base,v,removido:()=>removido};
}
for(const alfa of [true,false]){
  test('alfa '+alfa+' e fallback estático em erro',()=>{
    const d=dom(), motor=criarIdleCap1R2({...d,clip:{url},validarAlfa:()=>alfa});
    assert.equal(motor.definirAcao('andar'),false);
    assert.equal(motor.definirAcao('idle'),true);
    // Carregando: só a sombra (a arte parada é outra pose e parecia clipe antigo).
    assert.equal(d.base.style.visibility,'hidden');
    d.v.dispatchEvent(new Event('playing'));
    assert.equal(motor.ativo(),alfa);
    d.v.dispatchEvent(new Event('error'));
    assert.equal(d.base.style.visibility,'visible');
    assert.equal(motor.ativo(),false);
    assert.equal(d.removido(),true);
    assert.equal(motor.definirAcao('idle'),false);
  });
}
test('os cinco IDs confirmados apontam exatamente ao próprio clip e espelham o inimigo',()=>{
  for(const [especie,id] of Object.entries({Cindrinha:'cindrapo',Coralito:'coralico',Barrinho:'barropardo',Brasito:'brasastim',Fendita:'fendaz'})){
    const item = {...req, especie};
    const direita = idleCap1R2(item,{loc});
    assert(direita.url.endsWith(`/capitulo-1/${id}-f1-idle.webm`));
    assert.equal(direita.espelhar,false);
    assert.deepEqual(idleCap1R2({...item,lado:'i'},{loc}),{...direita,espelhar:true});
  }
});
test('shiny usa o caminho legado e nenhum vídeo novo',()=>{
  assert.equal(idleCap1R2({...req,especie:'Cindrinha',brilhante:true},{loc}),null);
});
test('a marcha é legada e a pose pode ocultar o idle e retornar sem encadear',()=>{
  const calls=[];
  const idle={definirAcao:a=>calls.push(`novo:${a}`),destruir:()=>calls.push('retira novo'),ativo:()=>false};
  const legado={definirAcao:a=>calls.push(`legado:${a}`),destruir:()=>calls.push('retira legado'),ativo:()=>false};
  const pose={mostrar:(ligar)=>calls.push(`pose:${ligar}`)};
  const ctrl=combinarIdleCap1({idle,legado,pose});
  ctrl.definirAcao('andar');
  ctrl.definirAcao('idle');
  ctrl.pose.mostrar(true);
  ctrl.pose.mostrar(false);
  ctrl.destruir();
  assert.deepEqual(calls,['retira novo','legado:andar','retira legado','novo:idle','retira novo','pose:true','pose:false','retira legado','novo:idle','retira novo','retira legado']);
});

test('8 idles F1 na Arena de Teste e Mini C1 com a mesma mídia exata',()=>{
 const locArena = new URL('https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/arena-teste.html?onirico=Salinho');
 assert.equal(idleCap1R2({...req,especie:'Cindrinha'},{loc:locArena}),null);
 assert.equal(temIdleArenaF1('Carvalhópio',3),false);
 const ids={Salinho:'salinho',Tatuveludo:'tatuveludo',Olarinho:'olarinho',Pexinho:'pexinho',Peninha:'peninha',Nacarito:'nacarito',Mantinha:'mantinha',Magmita:'magmita'};
 for(const [especie,id] of Object.entries(ids)){
  assert.equal(temIdleArenaF1(especie,1),true);
  const r={...req,especie};
  const clipe=idleCap1R2(r,{loc:locArena});
  assert.equal(clipe.url,`https://confusion-waves-salinho-lab.pages.dev/arena/${id}-f1-idle.webm`);
  assert.equal(clipe.espelhar,false);
  assert.deepEqual(idleCap1R2({...r,lado:'i'},{loc:locArena}),{...clipe,espelhar:true});
  assert.deepEqual(idleCap1R2(r,{loc}),clipe);
  assert.deepEqual(idleCap1R2({...r,lado:'i'},{loc}),{...clipe,espelhar:true});
  assert.equal(idleCap1R2({...r,forma:2},{loc}),null);
  assert.equal(idleCap1R2({...r,miniCap1:false},{loc}),null);
  assert.equal(idleCap1R2({...r,brilhante:true},{loc}),null);
  assert.equal(idleCap1R2(r,{loc,reduzirMovimento:true}),null);
  assert.equal(idleCap1R2(r,{loc:new URL('https://example.com'+loc.pathname)}),null);
  assert.equal(idleCap1R2(r,{loc,clipes:{[especie]:{direita:url}}}),null);
  const clipeTrocado = clipe.url.replace(id, id === 'salinho' ? 'tatuveludo' : 'salinho');
  assert.equal(idleCap1R2(r,{loc,clipes:{[especie]:{direita:clipeTrocado}}}),null);
  assert.equal(idleCap1R2(r,{loc:locArena,clipes:{[especie]:{direita:url}}}),null);
  assert.equal(idleCap1R2({...r,forma:2},{loc:locArena}),null);
  assert.equal(idleCap1R2({...r,forma:3},{loc:locArena}),null);
  assert.equal(idleCap1R2({...r,miniCap1:false},{loc:locArena}),null);
  assert.equal(idleCap1R2({...r,brilhante:true},{loc:locArena}),null);
 }
 assert.equal(idleCap1R2({...req,especie:'Salinho'},{loc:locArena}).caixa.proporcao,454/374);
 assert.equal(temIdleArenaF1('Saligarra',1),false);
 assert.equal(temIdleArenaF1('Olarinto',1),false);
});

test('os 13 F1 têm referência fixa, escala uniforme e quadro inteiro em três tipos de vaga', () => {
  const nomes = ['Cindrinha','Coralito','Barrinho','Brasito','Fendita','Salinho','Tatuveludo','Olarinho','Pexinho','Peninha','Nacarito','Mantinha','Magmita'];
  for (const especie of nomes) {
    const a=idleCap1R2({...req,especie},{loc});
    const i=idleCap1R2({...req,especie,lado:'i'},{loc});
    assert.deepEqual(a.encaixe,i.encaixe,especie);
    const [w,h,core,pes,x0,y0,x1,y1]=a.encaixe;
    assert.ok(core>0 && x0>=0 && x1<=w && y0>=0 && y1<=h && pes<=h && pes>y0,especie);
    const est=a.encaixe && estiloIdleF1(a.encaixe);
    const mir=estiloIdleF1(a.encaixe,true);
    assert.equal(mir.transform,est.transform+' scaleX(-1)');
    assert.equal(mir.transformOrigin,est.transformOrigin);
    const b=[...est.width.matchAll(/var\(--(altura-sprite|largura-un)\) \* ([\d.]+)/g)];
    assert.equal(b.length,4);
    for (const [vaga,altura] of [[70,65],[110,105],[155,125]]) {
      const W=Math.min(...b.map(([,k,n])=>Number(n)*(k==='altura-sprite'?altura:vaga)));
      const e=W/w;
      assert.ok((x1-x0)*e<=vaga*1.18+0.001,especie);
      assert.ok((pes-y0)*e<=altura*1.08+0.001,especie);
      assert.ok(core*e<=Math.min(altura*294/414,vaga*294/609)+0.001,especie);
      assert.ok(est.height.startsWith('calc(var(--cw-idle-f1-w) * '));
    }
  }
});
