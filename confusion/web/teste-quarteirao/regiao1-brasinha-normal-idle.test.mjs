import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverAnimacaoArena, resolverAnimacaoOnirico, caixaDoClipe } from './regiao1-poses.js';
const escolhe = { visualInicial: 'normal' };
const alias = /brasinha-f1\/idle-normal-lateral-20261209\.webm$/;
test('idle novo do Brasinha F1 vale em toda a arena; grátis e shiny têm caminho próprio',()=>{
 for(const lado of ['esquerda','direita']){
   const normal=resolverAnimacaoArena('Brasinha','idle',lado,1,0,escolhe);
   assert.match(normal.url,alias);
   assert.equal(normal.espelhar,lado==='esquerda');
   assert.equal(normal.exigirAlfa,true);
   assert.equal(normal.pilotoVale,true);
   assert.match(resolverAnimacaoArena('Brasinha','idle',lado,1).url,alias);
   assert.match(resolverAnimacaoArena('Brasinha','idle',lado,1,0,{visualInicial:'gratis'}).url,/idle-gratis-lateral\.webm$/);
   assert.match(resolverAnimacaoArena('Brasinha','idle',lado,1,0,{visualInicial:'gratis',shiny:true}).url,/idle-gratis-lateral\.webm$/);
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
test('Shiny azul do R2: caixa da união do alfa e fração do corpo do mesmo tamanho do Normal', async ()=>{
 const { fracaoCorpoDoClipe } = await import('./regiao1-porte.js');
 const shiny=resolverAnimacaoArena('Brasinha','idle','direita',1,0,{visualInicial:'shiny',shiny:true});
 assert.equal(shiny.url,'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/brasinha-shiny-idle-20261216.webm');
 assert.deepEqual(caixaDoClipe(shiny.url),{inset:'inset(0% 1.6406% 0% 5.9375%)',proporcao:1.6431,ajusteChao:'0 8.1944%'});
 assert.deepEqual(fracaoCorpoDoClipe(shiny.url),[0.746,0.056]);
 // Só a referência exata: outro objeto do bucket não herda a caixa.
 assert.equal(caixaDoClipe('https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/outro.webm'),null);
 // Normal e Roxinho seguem como estavam.
 const normal=resolverAnimacaoArena('Brasinha','idle','direita',1,0,escolhe).url;
 assert.deepEqual(fracaoCorpoDoClipe(normal),[0.886,0.067]);
 assert.deepEqual(fracaoCorpoDoClipe(resolverAnimacaoArena('Brasinha','idle','direita',1,0,{visualInicial:'gratis'}).url),[0.771,0.077]);
});
