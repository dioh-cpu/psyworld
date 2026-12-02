import test from 'node:test';
import assert from 'node:assert/strict';
import { deslocarDomadorAguaQA,membrosAguaQA,visualAguaQA,prepararApresentacaoAguaQA,CAIXA_PEDRA_PILOTO } from './regiao1-idle-agua-equipe.mjs';

test('o Domador só anda dentro da praça central de pedra', () => {
  let p={x:20,z:12};
  for(let i=0;i<100;i++) p=deslocarDomadorAguaQA(p,'ArrowRight');
  assert.deepEqual(p,{x:26,z:12,quadro:2});
  for(let i=0;i<100;i++) p=deslocarDomadorAguaQA(p,'ArrowUp');
  assert.deepEqual(p,{x:26,z:8,quadro:3});
  assert.deepEqual(deslocarDomadorAguaQA(p,'B'),p);
});
test('segue UIDs da Formação, ignora inválidos, dupes e quinto membro; não altera estado', () => {
  const idle={equipe:['a','b','c','d','e','f'].map(uid=>({uid})),formacao:['f','a','f','x','b','c','d',null]};
  const antes=structuredClone(idle);
  assert.deepEqual(membrosAguaQA(idle).map(u=>u.uid),['f','a','b','c']);
  assert.deepEqual(idle,antes);
});
test('prefere a pose da forma correta, oferece fallback estático quando pede menos movimento', () => {
  const u={especie:'Ignavor',formaFase:2};
  assert.match(visualAguaQA(u).video,/ignavor-f2\/idle-direita\.webm$/);
  assert.equal(visualAguaQA(u,true).video,null);
  assert.ok(visualAguaQA(u,true).sprite);
});

test('a Formação inteira mantém distância e permanece na pedra no limite', () => {
  const equipe=['a','b','c','d'].map(uid=>({uid}));
  const piloto=prepararApresentacaoAguaQA({equipe,formacao:equipe.map(u=>u.uid)},[]);
  let vista;
  const tela={atualizar:nova=>{vista=nova;}};
  piloto.mostrar(tela,{aliados:equipe});
  const dist=()=>vista.aliados.map(u=>Math.hypot(u.x-vista.lider.x,u.z-vista.lider.z));
  const centro=dist();
  const b=CAIXA_PEDRA_PILOTO;
  for(const [lateral,vertical] of [['ArrowRight','ArrowUp'],['ArrowLeft','ArrowDown']]){
    for(let i=0;i<60;i++) {piloto.mover(lateral);piloto.mover(vertical);}
    piloto.mostrar(tela,{aliados:equipe});
    assert.equal(vista.aliados.length,4);
    for(const u of vista.aliados){
      assert.ok(u.x>=b.minX-1e-9&&u.x<=b.maxX+1e-9);
      assert.ok(u.z>=b.minZ-1e-9&&u.z<=b.maxZ+1e-9);
    }
    assert.ok(dist().every((d,i)=>Math.abs(d-centro[i])<1e-9));
  }
});
