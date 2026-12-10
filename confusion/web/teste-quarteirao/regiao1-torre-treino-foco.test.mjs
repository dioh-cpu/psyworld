import test from 'node:test';
import assert from 'node:assert/strict';
import { destinoFocoAposTreinoTorre } from './regiao1-torres-ui.js';

test('treino foca novamente a mesma ação disponível ou o andar selecionado quando o limite acabou', () => {
  const repeticao = { dataset: { torTreino: 'raiz:1' } };
  const outro = { dataset: { torTreino: 'chama:1' } };
  const andar = { dataset: { torAndarEl: '1' } };
  const aba = {};
  const painel = (treinos, andares) => ({
    querySelectorAll: s => s.includes('data-tor-treino') ? treinos : andares,
    querySelector: () => aba,
  });
  assert.equal(destinoFocoAposTreinoTorre(painel([outro, repeticao], [andar]), 'raiz:1'), repeticao);
  assert.equal(destinoFocoAposTreinoTorre(painel([outro], [andar]), 'raiz:1'), andar);
  assert.equal(destinoFocoAposTreinoTorre(painel([], []), 'raiz:1'), aba);
});
