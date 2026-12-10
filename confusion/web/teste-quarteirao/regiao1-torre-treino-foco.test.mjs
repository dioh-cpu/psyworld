import test from 'node:test';
import assert from 'node:assert/strict';
import { destinoFocoAposTreinoTorre, renderizarPainelTorres } from './regiao1-torres-ui.js';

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

test('Treino informa por que está bloqueado sem precisar de tooltip', () => {
  const save = { idle: { campanhaMini: { capitulosConcluidos: { 4: true } } } };
  const st = { andarEl: 1 };
  const botao = () => renderizarPainelTorres(save, 0, st).match(/<button [^>]*data-tor-treino[^>]*>[^<]*<\/button>/)?.[0];
  assert.match(botao(), /disabled[^>]*>💠 Treino · Vença este andar primeiro<\/button>/);
  const id = botao().match(/data-tor-treino="([^:]+):1"/)[1];
  save.idle.torres.elementais[id] = { maiorAndar: 1 };
  assert.match(botao(), />💠 Treino · Essência · Grátis · 3\/3\/dia<\/button>/);
  assert.doesNotMatch(botao(), /disabled/);
  save.idle.torres.treinoDiario = { dia: Math.floor(Date.now() / 86400000), usos: 3 };
  assert.match(botao(), /disabled[^>]*>💠 Treino · Limite de hoje atingido<\/button>/);
});
