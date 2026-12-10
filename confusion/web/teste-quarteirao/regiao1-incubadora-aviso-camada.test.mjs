import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');

test('aviso de nascimento aparece no diálogo de eclosão nativo e sobrevive ao fechamento', () => {
  const trecho = fonte.match(/const revelacaoOvo = [\s\S]*?(?=\n    aviso.textContent =)/)?.[0];
  assert.ok(trecho);
  const aviso = { parentNode: null };
  let aoFechar, escutas = 0;
  function painel() { return { append(el) { el.parentNode = this; } }; }
  const revelacao = { ...painel(), addEventListener(tipo, fn, opts) {
    assert.equal(tipo, 'close');
    assert.equal(opts.once, true);
    aoFechar = fn;
    escutas++;
  } };
  const fazenda = painel(), body = painel();
  let noTopo = revelacao;
  const document = { body, querySelector(seletor) {
    if (seletor === 'dialog.rv:modal') return noTopo;
    if (seletor === '#cw-fazenda-visita[open]') return fazenda;
    return null;
  } };
  const mostrar = () => runInNewContext(`(() => {${trecho}})()`, { aviso, document });
  mostrar();
  mostrar();
  assert.equal(aviso.parentNode, revelacao);
  assert.equal(escutas, 1);
  aoFechar();
  assert.equal(aviso.parentNode, body);
  noTopo = null;
  mostrar();
  assert.equal(aviso.parentNode, fazenda);
});

test('nascimento atualiza apenas a coleção da Equipe aberta e preserva o filtro ativo', () => {
  const liquidacao = fonte.slice(fonte.indexOf('const nascimentos = chocarProntosIncubadora('), fonte.indexOf("let aviso = $('nascimento-incubadora');"));
  assert.match(liquidacao, /ctx\.salvar\(\);[\s\S]*atualizarColecaoAposNascimento/);
  const exp = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const trecho = exp.match(/function atualizarColecaoAposNascimento\(\) \{[\s\S]*?(?=\n\n  modal\.addEventListener)/)?.[0];
  assert.ok(trecho);
  const nodes = new Map(['#exp-corpo', '.eq-sheet-left', '.eq-sheet-roster-list', '.eq-filtros'].map(s => [s, { scrollLeft: 4, scrollTop: 17 }]));
  nodes.set('.eq-filtros-menu', { open: true });
  const ativo = { hasAttribute: a => a === 'data-eq-filtro', getAttribute: () => 'elemento' };
  let focado = 0, renders = 0;
  const selector = '[data-eq-filtro="elemento"]';
  nodes.set(selector, { focus(opts) { assert.equal(opts.preventScroll, true); focado++; } });
  const modal = { classList: { contains: () => true }, querySelector: s => nodes.get(s), contains: el => el === ativo };
  const render = () => {
    renders++;
    nodes.set('.eq-filtros-menu', { open: false });
    nodes.set('.eq-sheet-roster-list', { scrollLeft: 0, scrollTop: 0 });
  };
  const executar = (painel, fichaUid = null) => runInNewContext(`${trecho}; atualizarColecaoAposNascimento()`, {
    painel, aba: 0, fichaUid, modal, render, CSS: { escape: x => x }, document: { activeElement: ativo },
  });
  executar('descanso');
  executar('equipe', 'uma-ficha');
  assert.equal(renders, 0);
  executar('equipe');
  assert.equal(renders, 1);
  assert.equal(focado, 1);
  assert.equal(nodes.get('.eq-filtros-menu').open, true);
  assert.deepEqual(nodes.get('.eq-sheet-roster-list'), { scrollLeft: 4, scrollTop: 17 });
});
