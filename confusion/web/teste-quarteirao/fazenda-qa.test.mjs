import test from 'node:test';
import assert from 'node:assert/strict';
import { novaFazendaQA, designarQA, retirarQA, produzirQA, rendimentoQA, vagasOcupadas, pilotoDisponivelQA } from './fazenda-qa-modelo.mjs';
test('os três postos começam vazios e produzem tudo direto para a mochila',()=>{
  const s=novaFazendaQA();
  assert.deepEqual(vagasOcupadas(s),[]);
  produzirQA(s);assert.deepEqual(s.mochila,{fornalha:1,madeireira:1,mina:1});
});
test('mesmo UID não ocupa duas vagas; o teto de cinco é global e parametrizável',()=>{
  const s=novaFazendaQA();
  for(const [p,u] of [['fornalha','b1'],['fornalha','i1'],['madeireira','s1'],['madeireira','f1'],['mina','c1']]) assert.equal(designarQA(s,p,u),null);
  assert.match(designarQA(s,'fornalha','b1'),/já tem/);
  assert.match(designarQA(s,'mina','c2'),/ocupadas/);
  assert.match(designarQA(s,'mina','b1'),/compatível/);
  assert.equal(novaFazendaQA({maxVagas:6}).maxVagas,6);
});
test('bônus somam por quantidade e tier; retirar remove só a contribuição daquela unidade',()=>{
  const s=novaFazendaQA();
  designarQA(s,'fornalha','b1');assert.equal(rendimentoQA(s,'fornalha'),4);
  designarQA(s,'fornalha','i1');assert.equal(rendimentoQA(s,'fornalha'),9);
  designarQA(s,'madeireira','s1');produzirQA(s);
  assert.equal(retirarQA(s,'fornalha','b1'),true);
  assert.equal(retirarQA(s,'fornalha','b1'),false);
  assert.equal(rendimentoQA(s,'fornalha'),6);
  assert.equal(rendimentoQA(s,'madeireira'),4);
  produzirQA(s);assert.deepEqual(s.mochila,{fornalha:15,madeireira:8,mina:2});
});

test('só abre no caminho exato da Lab ou no servidor local com opt-in explícito',()=>{
  const p='/confusion/web/teste-quarteirao/fazenda-qa.html';
  const lab='https://dioh-cpu.github.io/psyworld'+p;
  const local='http://localhost:8940'+p;
  const permite=(url)=>pilotoDisponivelQA(new URL(url));
  for(const x of [lab,local]) {
    assert.equal(permite(x+'?piloto=1'),true);
    for(const fim of ['', '?piloto=0', '?piloto=1&piloto=1', '/?piloto=1']) assert.equal(permite(x+fim),false);
  }
  for(const base of ['https://cwdp-lake.vercel.app','https://exemplo.github.io/psyworld','https://dioh-cpu.github.io/outro','http://dioh-cpu.github.io/psyworld','https://dioh-cpu.github.io:8443/psyworld']) {
    assert.equal(permite(base+p+'?piloto=1'),false);
  }
});
