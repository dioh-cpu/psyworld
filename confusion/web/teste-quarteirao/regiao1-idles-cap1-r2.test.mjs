import test from 'node:test';
import assert from 'node:assert/strict';
import { idleCap1R2, criarIdleCap1R2, combinarIdleCap1 } from './regiao1-idles-cap1-r2.js';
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
    assert.equal(d.base.style.visibility,'visible');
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
