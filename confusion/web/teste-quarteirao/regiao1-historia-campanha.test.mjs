import test from 'node:test';
import assert from 'node:assert/strict';
import { HISTORIA_CAMPANHA_MINI as D } from './regiao1-historia-campanha-dados.js';
import { CAPITULOS_CAMPANHA_MINI as capitulos } from './regiao1-campanha-mini-regras.js';
import { historiaMiniAtiva } from './regiao1-historia-mini-ui.js';

test('todos os encontros regulares têm falas e todo capítulo fecha depois do chefe',()=>{
  assert.equal(capitulos.length,12);
  const fases=capitulos.flatMap(c=>c.fases);
  assert.equal(fases.length,218);
  for(const fase of fases){
    const cena=D.scenes[`mini:${fase.id}:pre`];
    assert.equal(cena?.label,fase.id);
    assert.ok(cena.lines.length>=2);
    assert.ok(cena.lines.every(l=>l.speaker && l.text && !l.audio));
  }
  for(const c of capitulos){
    const fase=c.fases.at(-1);
    assert.ok(D.scenes[`mini:${fase.id}:epilogo`]?.lines.length>=2);
  }
});

test('as histórias exigem endereço de loopback, rota da Mini e duas flags, sem vazamento na Lab',()=>{
  const alvo='/confusion/web/teste-quarteirao/regiao1.html';
  const flags='?testeLocal=1&historiaMini=1';
  for(const loopback of ['http://localhost','http://127.0.0.1:8080','http://[::1]:8080']) {
    assert.ok(historiaMiniAtiva(loopback+alvo+flags));
    assert.ok(historiaMiniAtiva(loopback+'/psyworld'+alvo+flags));
    assert.ok(!historiaMiniAtiva(loopback+alvo+'?historiaMini=1'));
    assert.ok(!historiaMiniAtiva(loopback+'/falso'+alvo+flags));
  }
  for(const host of ['https://dioh-cpu.github.io','https://example.com','https://localhost.example.com','ftp://localhost']) {
    assert.ok(!historiaMiniAtiva(host+'/psyworld'+alvo+flags));
  }
  assert.ok(!historiaMiniAtiva('url-inválida'));
});

test('revisão provisória: nove pré-cenas no roteiro e só o epílogo do chefe', async () => {
  const { cenaProvisoriaC1, historiaProvisoriaC1Ativa } = await import('./regiao1-historia-mini-ui.js');
  for (let numero = 2; numero <= 10; numero++) assert.equal(cenaProvisoriaC1(`mini:1-${numero}:pre`), true);
  assert.equal(cenaProvisoriaC1('mini:1-10:epilogo'), true);
  for (const id of ['mini:1-1:pre', 'mini:1-1:epilogo', 'mini:1-escondida:pre', 'extra:C1:pre', 'mini:2-1:pre', 'mini:1-9:epilogo']) {
    assert.equal(cenaProvisoriaC1(id), false, id);
  }
  const path = '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
  const qs = '?testeLocal=1&historiaProvisoriaC1=1';
  assert.equal(historiaProvisoriaC1Ativa('http://127.0.0.1:8000'+path+qs),true);
  assert.equal(historiaProvisoriaC1Ativa('https://dioh-cpu.github.io'+path+qs),false);
  assert.equal(historiaProvisoriaC1Ativa('http://localhost'+path+'?historiaProvisoriaC1=1'),false);
});
