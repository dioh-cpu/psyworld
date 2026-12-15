import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');

test('consultar outra receita preserva foco quando a receita foi ativada pelo controle focado', () => {
  const bloco = fonte.match(/(    if \(d\.rec\) \{[\s\S]*?\n    \})\n    if \(d\.qtd\)/)?.[1];
  assert.ok(bloco);
  for (const focado of [false, true]) {
    const botao = {};
    const acoes = [];
    const ctx = {
      d: { rec: 'pao' }, t: botao, loteRec: 'leite',
      document: { activeElement: focado ? botao : null },
      CSS: { escape: s => s },
      render() { acoes.push('render'); },
      modal: { querySelector(sel) {
        assert.equal(sel, 'button[data-rec="pao"]');
        return { focus() { acoes.push('foco'); } };
      } },
    };
    runInNewContext(`(() => {${bloco}})()`, ctx);
    assert.equal(ctx.loteRec, 'pao');
    assert.deepEqual(acoes, focado ? ['render', 'foco'] : ['render']);
  }
  assert.match(fonte, /data-rec="\$\{r\.id\}" aria-pressed="\$\{r\.id === loteRec\}"/);
});

test('Fabricar e Repetir voltam ao botão ativo ou ao recibo quando o botão fica indisponível', () => {
  const bloco = fonte.match(/(    if \(d\.fabricar \|\| d\.repetir\) \{[\s\S]*?\n    \})\n    if \(d\.reinos\)/)?.[1];
  assert.ok(bloco);
  assert.match(fonte, /data-oficina-resumo tabindex="-1"/);
  for (const repetir of [false, true]) for (const habilitado of [false, true]) for (const focado of [false, true]) {
    const t = {}, acoes = [];
    const ctx = {
      d: repetir ? { repetir: '1' } : { fabricar: '1' }, t, loteRec: 'tonico', loteQtd: 1, FAB: {},
      document: { activeElement: focado ? t : null },
      fab: () => ({}), save: () => ({}), processar: () => {}, travaConsumoFicha: () => true,
      fabricarLote: () => ({ ok: false, motivo: 'faltam insumos' }),
      repetirUltimoLote: () => ({ ok: false, motivo: 'faltam insumos' }),
      resumosOficina: new Map(),
      salvar: () => acoes.push('salvar'), render: () => acoes.push('render'),
      modal: { querySelector(sel) {
        if (sel === '[data-oficina-resumo]') return { focus() { acoes.push('recibo'); } };
        assert.equal(sel, repetir ? '[data-repetir]:enabled' : '[data-fabricar]:enabled');
        return habilitado ? { focus() { acoes.push('origem'); } } : null;
      } },
    };
    runInNewContext(`(() => {${bloco}})()`, ctx);
    assert.deepEqual(acoes, focado ? ['salvar', 'render', habilitado ? 'origem' : 'recibo'] : ['salvar', 'render']);
  }
});

test('duplo clique em Fabricar/Repetir lote não fabrica duas vezes', async () => {
  const { criarTravaAcaoRepetida } = await import('./regiao1-criacao-regras.js');
  const bloco = fonte.match(/(    if \(d\.fabricar \|\| d\.repetir\) \{[\s\S]*?\n    \})\n    if \(d\.reinos\)/)?.[1];
  assert.ok(bloco);
  let fabricacoes = 0;
  const ctx = {
    d: { fabricar: '1' }, t: {}, loteRec: 'tonico', loteQtd: 1, FAB: { gestao: { itens: {} }, materiais: {} },
    document: { activeElement: null },
    fab: () => ({}), save: () => ({}), processar: () => {},
    travaConsumoFicha: criarTravaAcaoRepetida(),
    fabricarLote: () => { fabricacoes += 1; return { ok: false, motivo: 'x' }; },
    repetirUltimoLote: () => { fabricacoes += 1; return { ok: false, motivo: 'x' }; },
    resumosOficina: new Map(), salvar: () => {}, render: () => {},
    modal: { querySelector: () => null },
  };
  runInNewContext(`(() => {${bloco}})()`, ctx);
  runInNewContext(`(() => {${bloco}})()`, ctx); // 2º clique do duplo clique, mesma receita
  assert.equal(fabricacoes, 1);
  ctx.loteRec = 'racao'; // outra receita não é afetada
  runInNewContext(`(() => {${bloco}})()`, ctx);
  assert.equal(fabricacoes, 2);
  ctx.d = { repetir: '1' };
  runInNewContext(`(() => {${bloco}})()`, ctx);
  runInNewContext(`(() => {${bloco}})()`, ctx); // duplo clique em Repetir idem
  assert.equal(fabricacoes, 3);
});
