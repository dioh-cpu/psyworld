import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverAnimacaoArena, resolverAnimacaoOnirico, caixaDoClipe } from './regiao1-poses.js';
const escolhe = { brasinhaNormal: true };
const alias = /brasinha-f1\/idle-normal-lateral-20261209\.webm$/;
test('idle de Brasinha normal F1 só troca na arena quando explicitamente selecionado',()=>{
 for(const lado of ['esquerda','direita']){
   const normal=resolverAnimacaoArena('Brasinha','idle',lado,1,0,escolhe);
   assert.match(normal.url,alias);
   assert.equal(normal.espelhar,lado==='esquerda');
   assert.equal(normal.exigirAlfa,true);
   assert.equal(normal.pilotoVale,true);
   assert.deepEqual(
     resolverAnimacaoArena('Brasinha','idle',lado,1,0,{brasinhaNormal:false}),
     resolverAnimacaoOnirico('Brasinha','idle',lado,1)
   );
   assert.notEqual(resolverAnimacaoOnirico('Brasinha','idle',lado,1).url,normal.url);
   assert.deepEqual(resolverAnimacaoArena('Brasinha','andar',lado,1,0,escolhe),resolverAnimacaoOnirico('Brasinha','andar',lado,1));
 }
 for(const dir of ['frente','costas']){
   assert.deepEqual(resolverAnimacaoArena('Brasinha','idle',dir,1,0,escolhe),resolverAnimacaoOnirico('Brasinha','idle',dir,1));
 }
 for(const [especie,forma] of [['Brasinha',null],['Brasinha',2],['Ignavor',2],['Gotalume',1]]){
   assert.deepEqual(resolverAnimacaoArena(especie,'idle','direita',forma,0,escolhe),resolverAnimacaoArena(especie,'idle','direita',forma));
 }
});
test('caixa nova mantém a união de alfa e apoia patas acima das faíscas',()=>{
 const {url}=resolverAnimacaoArena('Brasinha','idle','direita',1,0,escolhe);
 assert.deepEqual(caixaDoClipe(url),{inset:'inset(4.0179% 2.5% 3.5714% 2.3438%)',proporcao:1.471,ajusteChao:'0 5.7971%'});
 assert.equal(caixaDoClipe(resolverAnimacaoOnirico('Brasinha','idle','direita',1).url).ajusteChao,undefined);
 assert.equal(caixaDoClipe(url+'?cache=0').ajusteChao,'0 5.7971%');
});
