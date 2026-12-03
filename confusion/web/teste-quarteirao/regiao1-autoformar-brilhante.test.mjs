import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFormarEquipe } from './regiao1-formacao-regras.js';
import { autoFormarParaFase } from './regiao1-exp-regras.js';

const m = (uid, elemento, nivel = 20, flags = {}) => ({ uid, elemento, nivel, ...flags });

test('Formação prioriza Brilhantes reais dentro das cotas e preenche o resto normalmente', () => {
  const idle = { equipe: [m('fogo-normal','fogo',99), m('fogo-brilhante','fogo',12,{brilhante:true}),
    m('agua-normal','agua',8), m('terra-shiny','terra',16,{shiny:true}), m('planta-normal','planta',60)] };
  const cota = [{elemento:'fogo',quantidade:1},{elemento:'agua',quantidade:1}];
  assert.ok(autoFormarEquipe(idle,cota).ok);
  assert.deepEqual(idle.formacao,['fogo-brilhante','agua-normal','terra-shiny','fogo-normal']);
  const antes = [...idle.formacao];
  assert.equal(autoFormarEquipe(idle,[{elemento:'agua',quantidade:2}]).ok,false);
  assert.deepEqual(idle.formacao,antes);
});

test('Mini/Calabouço preferem Brilhante equivalente, mantendo vantagem forte e UID único', () => {
  const idle = { equipe: [m('normal','agua'),m('real','agua',20,{shiny:true}),
    m('contrariado','fogo',20,{brilhante:true}),m('normal','agua',99),m(undefined,'agua',2),m('o4','agua',1)] };
  const save = { idle };
  globalThis.window = { location:{search:'?brilhante=1'} };
  try {
    const antes = structuredClone(save);
    const r = autoFormarParaFase(save,{ondas:[[['inimigo',5,'fogo']]]},{aplicar:false});
    assert.deepEqual(r.formacao,['real','normal','contrariado','o4-1']);
    assert.equal(r.selecionados.find(c=>c.uid==='normal').brilhante,false);
    assert.deepEqual(save,antes);
    assert.deepEqual(autoFormarParaFase(save,{elementos:['fogo']}).formacao,r.formacao);
  } finally { delete globalThis.window; }
});
