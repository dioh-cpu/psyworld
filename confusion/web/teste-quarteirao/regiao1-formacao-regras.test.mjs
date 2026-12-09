import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicarPresetFormacao, autoFormarEquipe, criarPresetFormacao, excluirPresetFormacao, LIMITE_PRESETS, presetsFormacao } from './regiao1-formacao-regras.js';

function estado() {
  return {
    equipe: [['f1','fogo',20],['f2','fogo',12],['p1','planta',11],['p2','planta',3],['a1','agua',99],['p3','planta',1]]
      .map(([uid,elemento,nivel]) => ({ uid, elemento, nivel, tier:2 })),
    formacao: ['a1',null,null,null],
  };
}
test('Autoformar atende dois mínimos e não escolhe a mesma unidade duas vezes', () => {
  const idle = estado(); idle.equipe.unshift({...idle.equipe[0]});
  const r = autoFormarEquipe(idle, [{ elemento:'fogo', quantidade:2 }, { elemento:'planta', quantidade:2 }]);
  assert.deepEqual(r, { ok:true, ocupadas:4 });
  assert.deepEqual(idle.formacao, ['f1','f2','p1','p2']);
  autoFormarEquipe(idle);
  assert.deepEqual(idle.formacao, ['a1','f1','f2','p1']);
});
test('Autoformar com mínimo impossível ou acima do limite não altera a formação', () => {
  const idle = estado();
  const f = [...idle.formacao];
  assert.deepEqual(autoFormarEquipe(idle,[{elemento:'fogo',quantidade:3}]).falta,{elemento:'fogo',quantidade:3,disponiveis:2});
  assert.equal(autoFormarEquipe(idle,[{elemento:'fogo',quantidade:4},{elemento:'fogo',quantidade:1}]).ok,false);
  assert.deepEqual(idle.formacao,f);
});
test('Times salvos não sobrescrevem nomes repetidos e são instantâneos quando aplicados', () => {
  const idle = estado();
  assert.deepEqual(presetsFormacao(idle),[]);
  assert.equal(criarPresetFormacao(idle,'  Missão  ').ok,true);
  idle.formacao = ['f1','p2',null,null];
  assert.equal(criarPresetFormacao(idle,'missao').ok,false);
  assert.equal(criarPresetFormacao(idle,'Outra').ok,true);
  aplicarPresetFormacao(idle,'Missão');
  assert.deepEqual(idle.formacao,['a1',null,null,null]);
  aplicarPresetFormacao(idle,'Outra');
  assert.deepEqual(idle.formacao,['f1','p2',null,null]);
  excluirPresetFormacao(idle,'Outra');
  assert.deepEqual(idle.formacao,['f1','p2',null,null]);
  assert.equal(idle.equipe.length,6);
});
test('Presets inválidos do save legado não duplicam membros nem esvaziam o time ativo', () => {
  const idle = estado();
  idle.formacoesSalvas = [{nome:'Legado',vagas:['f1','antigo','f1','p2']},{nome:'Vazio',vagas:['apagado']},{nome:42,vagas:['f1']},null];
  assert.equal(aplicarPresetFormacao(idle,'Legado').ok,true);
  assert.deepEqual(idle.formacao,['f1',null,null,'p2']);
  assert.equal(aplicarPresetFormacao(idle,'Vazio').ok,false);
  assert.deepEqual(idle.formacao,['f1',null,null,'p2']);
});
test('Limita a oito times sem perder um preset anterior', () => {
  const idle = estado();
  for (let i=0;i<LIMITE_PRESETS;i++) assert.equal(criarPresetFormacao(idle,`Time ${i}`).ok,true);
  assert.equal(criarPresetFormacao(idle,'Excesso').ok,false);
  assert.equal(presetsFormacao(idle).length,LIMITE_PRESETS);
});

test('Autoformar pode usar os atributos atuais para ordenar dentro do elemento', () => {
  const idle = estado();
  autoFormarEquipe(idle,[{elemento:'fogo',quantidade:2}],(m) => ({ elemento:m.elemento, hp:80, ataque:m.uid === 'f2' ? 1000 : 20, defesa:10, velocidade:10 }));
  assert.deepEqual(idle.formacao.slice(0,2),['f2','f1']);
});

test('N371: painel do Autoformar não promete selecionar apenas por força', async () => {
  const { readFile } = await import('node:fs/promises');
  const ui = await readFile(new URL('./regiao1-formacao-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /Sem mínimos\. Até 4 vagas livres, com prioridade para Brilhantes\./);
  assert.match(ui, /qualquer elemento, com prioridade para Brilhantes/);
  assert.doesNotMatch(ui, /vagas livres por força/);
});
