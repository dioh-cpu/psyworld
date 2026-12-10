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
