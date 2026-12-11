import test from 'node:test';
import assert from 'node:assert/strict';
import { caixaDoClipe, criarLoopAnimacao, resolverAnimacaoArena } from './regiao1-poses.js';

function fixture(validar) {
  const base={style:{visibility:'visible'}};
  const v=new EventTarget(), attrs=new Map();
  const style={setProperty(){},removeProperty(){}};
  Object.assign(v,{style, classList:{add(){},remove(){}}, dataset:{}, readyState:2,
    setAttribute(k,val){attrs.set(k,val)}, getAttribute:k=>attrs.get(k),
    removeAttribute:k=>attrs.delete(k), toggleAttribute(){}, pause(){}, remove(){}, load(){},
    play(){return Promise.resolve()}
  });
  const fig={append(){},dataset:{},querySelectorAll:()=>[base]};
  globalThis.document={createElement(tag){
    if(tag==='video')return v;
    assert.equal(tag,'canvas');
    return {getContext(){return {drawImage(){},getImageData(){return {data:[0,0,0,validar(v.getAttribute('src'))? 0:255,0,0,0,255,0,0,0,255,0,0,0,255]}}}}};
  }};
  return {v,fig,base};
}
test('Hortinha e Manguito só F1 idle lateral, mesma caixa e espelhamento, demais clipes intactos',()=>{
  for(const nome of ['Hortinha','Manguito']) for(const lado of ['esquerda','direita']){
    const r=resolverAnimacaoArena(nome,'idle',lado,1);
    assert(r.url.endsWith('/idle-direita-matte-20261211.webm'));
    assert(r.fallbackOriginal.endsWith('/idle-direita.webm'));
    assert.equal(r.espelhar,lado==='esquerda');
    assert.deepEqual(caixaDoClipe(r.url),caixaDoClipe(r.fallbackOriginal));
    assert.equal(resolverAnimacaoArena(nome,'idle',lado,2),null);
  }
  assert(!resolverAnimacaoArena('Mentinho','idle','direita',1).fallbackOriginal);
  assert(!resolverAnimacaoArena('Manguito','andar','direita',1).fallbackOriginal);
});
test('fallback de vídeo ou alfa sem espelhar adicionalmente; falha dupla volta à arte',()=>{
  for(const nome of ['Hortinha','Manguito']) for(const lado of ['a','i']) for(const evento of ['error','canplay']){
    const d=fixture((src)=>!src.includes('matte-20261211'));
    const m=criarLoopAnimacao({...d,especie:nome,forma:1,lado});
    m.definirAcao();
    const transform=d.v.style.transform;
    d.v.dispatchEvent(new Event(evento));
    assert.match(d.v.getAttribute('src'),/\/idle-direita\.webm$/);
    assert.equal(d.base.style.visibility,'visible');
    assert.equal(d.v.style.transform,transform);
    d.v.dispatchEvent(new Event('playing'));
    assert.equal(m.ativo(),true);
    d.v.dispatchEvent(new Event('error'));
    assert.equal(m.ativo(),false);
    assert.equal(d.base.style.visibility,'visible');
    m.destruir();
  }
});
