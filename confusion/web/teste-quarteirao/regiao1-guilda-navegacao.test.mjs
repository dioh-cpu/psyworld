import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');

test('Escape na Guilda volta ao Refúgio somente quando veio do atalho e está no topo', () => {
  const trecho = fonte.match(/(const voltaGuilda = [\s\S]*?);\n/)?.[1];
  assert.ok(trecho);
  const voltar = ({ painel = 'guilda', ref = true, noTopo = true, batalha = false, dialogo = null } = {}) =>
    runInNewContext(`${trecho}; Boolean(voltaGuilda)`, {
      painel,
      origem: { voltarGuildaRefugio: ref },
      refugioEmPrimeiroPlano: () => noTopo,
      tela: { aberta: () => batalha },
      document: { querySelector: () => dialogo },
    });
  assert.equal(voltar(), true);
  assert.equal(voltar({ ref: false }), false);
  assert.equal(voltar({ painel: 'descanso' }), false);
  assert.equal(voltar({ noTopo: false }), false);
  assert.equal(voltar({ batalha: true }), false);
  assert.equal(voltar({ dialogo: {} }), false);
});

test('Aceitar ou Entregar devolve ao cartão do contrato, sem focar o próximo botão de ação', () => {
  const bloco = fonte.match(/(    if \(d\.aceitar \|\| d\.entregar\) \{[\s\S]*?\n    \})\n    if \(d\.rec\)/)?.[1];
  assert.ok(bloco);
  assert.equal(fonte.match(/data-guilda-contrato=.*? tabindex="-1"/g)?.length, 2);
  for (const acao of ['aceitar','entregar','expirado']) {
    const t = {}, acoes = [];
    const alvo = acao === 'expirado' ? '#exp-abas [data-aba="0"][aria-selected="true"]' : '[data-guilda-contrato="g1"]';
    const ctx = {
      d: acao === 'expirado' ? { aceitar:'g1', contratoDia:'anterior' } : { [acao]: 'g1' }, t,
      document: { activeElement: t }, CSS: { escape: id => id },
      R: { aceitarContrato() { acoes.push('aceitar'); },
        entregarContrato() { acoes.push('entregar'); return {ok:true,contrato:{fim:'concluído'}}; },
        contratosDiariosDoDia() { return [{data:'atual'}]; } },
      save: () => ({}), salvar: () => {}, render: () => acoes.push('render'), mostrarToast: () => {},
      modal: { querySelector: sel => sel === alvo ? {focus: () => acoes.push(alvo)} : null },
    };
    runInNewContext(`(() => {${bloco}})()`, ctx);
    assert.deepEqual(acoes, acao === 'expirado' ? ['render', alvo] : [acao, 'render', alvo]);
  }
});
