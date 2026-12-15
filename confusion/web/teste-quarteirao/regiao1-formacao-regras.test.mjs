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
test('N129: Autoformar conta o elemento secundário na cota, sem reusar a mesma unidade', () => {
  const idle = {
    equipe: [
      { uid: 'dual', elemento: 'agua', elementoSecundario: 'dragao', nivel: 30, tier: 2 },
      { uid: 'f1', elemento: 'fogo', nivel: 20, tier: 2 },
      { uid: 'a1', elemento: 'agua', nivel: 10, tier: 2 },
    ],
    formacao: [null, null, null, null],
  };
  // Só o dual tem dragão (secundário): a cota precisa ser atendida por ele.
  const r = autoFormarEquipe(idle, [{ elemento: 'dragao', quantidade: 1 }]);
  assert.equal(r.ok, true);
  assert.equal(idle.formacao[0], 'dual');
  // Dual não conta duas vezes: água + dragão exigem duas unidades distintas.
  const idle2 = { equipe: idle.equipe, formacao: [null, null, null, null] };
  const r2 = autoFormarEquipe(idle2, [{ elemento: 'agua', quantidade: 1 }, { elemento: 'dragao', quantidade: 1 }]);
  assert.equal(r2.ok, true);
  assert.deepEqual(idle2.formacao.slice(0, 2).sort(), ['a1', 'dual']);
});
test('Autoformar: ordem das vagas segue as cotas pedidas, não a cota mais escassa', () => {
  const m = (uid, elemento, nivel, flags = {}) => ({ uid, elemento, nivel, tier: 2, ...flags });
  const idle = { equipe: [m('fogo-normal', 'fogo', 99), m('fogo-brilhante', 'fogo', 12, { brilhante: true }),
    m('agua-normal', 'agua', 8), m('terra-shiny', 'terra', 16, { shiny: true }), m('planta-normal', 'planta', 60)] };
  // Água é a cota mais escassa (1 disponível) e é atendida primeiro por dentro,
  // mas a vaga 1 continua sendo a da primeira cota pedida (fogo, Brilhante).
  assert.ok(autoFormarEquipe(idle, [{ elemento: 'fogo', quantidade: 1 }, { elemento: 'agua', quantidade: 1 }]).ok);
  assert.deepEqual(idle.formacao, ['fogo-brilhante', 'agua-normal', 'terra-shiny', 'fogo-normal']);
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

test('Esc cancela o arraste da Formação sem fechar o modal nem escalar pelo clique ao soltar', async () => {
  const { instalarArrasteFormacao } = await import('./regiao1-formacao-gestos.js');
  const g = {}, local = {};
  const alvo = { dataset: { formVaga:'0' }, marcado: false, closest() { return this; }, setAttribute() { this.marcado = true; }, removeAttribute() { this.marcado = false; } };
  const fonte = { isConnected: true, dataset: { formNome: 'Sementil' }, closest() { return this; }, setPointerCapture() {} };
  const antes = globalThis.document;
  let drop = 0, fantasmas = 0, fechou = false;
  globalThis.document = {
    addEventListener: (nome, fn) => { g[nome] = fn; },
    elementFromPoint: () => alvo,
    createElement: () => ({ style: {}, remove() { fantasmas--; } }),
    body: { append() { fantasmas++; } },
  };
  try {
    instalarArrasteFormacao({ addEventListener: (nome, fn) => { local[nome] = fn; }, contains: () => true }, {
      soltar(o) { assert.equal(o.fonte, fonte); assert.equal(o.alvo, alvo); drop++; },
    });
    const mexer = { pointerId: 7, clientX: 40, clientY: 30 };
    const iniciar = () => local.pointerdown({ ...mexer, clientX: 0, clientY: 0, isPrimary: true, button: 0, pointerType: 'mouse', target: fonte });
    iniciar();
    g.pointermove(mexer);
    assert.equal(fantasmas, 1);
    assert.equal(alvo.marcado, true);
    const esc = { key: 'Escape', barrado: false, preventDefault() {}, stopPropagation() { this.barrado = true; } };
    g.keydown(esc);
    if (!esc.barrado) fechou = true;
    assert.equal(fechou, false);
    assert.equal(fantasmas, 0);
    assert.equal(alvo.marcado, false);
    g.pointermove(mexer);
    assert.equal(fantasmas, 0);
    g.pointerup(mexer);
    const clique = { detail: 1, bloqueado: false, preventDefault() { this.bloqueado = true; }, stopImmediatePropagation() {} };
    local.click(clique);
    assert.equal(clique.bloqueado, true);
    assert.equal(drop, 0);
    iniciar();
    g.pointermove(mexer);
    g.pointerup(mexer);
    assert.equal(drop, 1);
  } finally {
    if (antes === undefined) delete globalThis.document;
    else globalThis.document = antes;
  }
});
