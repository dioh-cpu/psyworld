import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmarGastoDiamantes } from './regiao1-confirmar-diamantes.js';

const aguardar = ms => new Promise(r=>setTimeout(r,ms));
class El extends EventTarget {
  constructor(doc, tag) {
    super(); this.doc=doc;this.tag=tag;this.style={};this.dataset={};this.children=[];this.attrs={};
  }
  setAttribute(k,v) {this.attrs[k]=v;}
  append(...els) {for(const e of els){this.children.push(e);e.parent=this;e.isConnected=true;}}
  remove() {if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this);this.isConnected=false;}
  focus() {this.doc.activeElement=this;}
  showModal() {this.open=true;}
  close() {this.open=false;this.dispatchEvent(new Event('close'));}
  click() {if(!this.disabled)this.dispatchEvent(new Event('click'));}
}

test('confirmação de diamantes protege cancelamento, saldo, cotação e cobrança única', async () => {
  const original=globalThis.document;
  const doc={createElement:t=>new El(doc,t)};
  doc.body=doc.createElement('body');const origem=doc.createElement('button');doc.body.append(origem);origem.focus();globalThis.document=doc;
  let saldo=6000,custo=5000,debitos=0,save={};
  const abrir=()=>{
    const q=custo, s=saldo, originalSave=save;
    return confirmarGastoDiamantes({titulo:'Passe Premium',custo:q,saldo:s,botaoOrigem:origem,
      validar:()=>save===originalSave&&custo===q&&saldo===s,aoConfirmar:()=>{saldo-=q;debitos++;}});
  };
  const dlg=()=>doc.body.children.find(e=>e.tag==='dialog');
  const botao=i=>dlg().children.at(-1).children[i];
  try {
    assert.equal(abrir(),true); assert.equal(abrir(),false);
    assert.equal(doc.activeElement,botao(0));assert.equal(botao(1).disabled,true);
    botao(1).click();assert.equal(debitos,0);
    dlg().dispatchEvent(new Event('cancel',{cancelable:true}));
    assert.equal(doc.activeElement,origem);assert.equal(saldo,6000);
    assert.equal(abrir(),true);custo+=1;await aguardar(365);botao(1).click();
    assert.equal(debitos,0);assert.equal(saldo,6000);botao(0).click();
    assert.equal(abrir(),true);await aguardar(365);
    const aceitar=botao(1);aceitar.click();aceitar.click();
    assert.equal(debitos,1);assert.equal(saldo,999);assert.equal(dlg(),undefined);
    assert.equal(abrir(),true);assert.equal(botao(1).disabled,true);botao(0).click();
  } finally {
    if(dlg())dlg().dispatchEvent(new Event('cancel',{cancelable:true}));
    globalThis.document=original;
  }
});
