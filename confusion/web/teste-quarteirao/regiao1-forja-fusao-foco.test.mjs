import test from 'node:test';
import assert from 'node:assert/strict';
import { destinoFocoFusao } from './regiao1-fusao-reliquias-ui.js';

const botao = (atributo, { ligado = true, visivel = true, desativado = false, oculto = false } = {}) => ({
  isConnected: ligado, disabled: desativado, closest: () => oculto ? {} : null,
  getClientRects: () => visivel ? [{}] : [], matches: s => s === atributo,
});
const painelDe = (...elementos) => ({
  isConnected: true, contains: alvo => elementos.includes(alvo),
  querySelectorAll: selector => elementos.filter(el => el.matches(selector)),
});

test('Forja volta ao acionador ou ao novo botão quando a Bolsa redesenha após fusão', () => {
  const antes = botao('[data-rel-fundir]');
  const depois = botao('[data-rel-fundir]');
  const fechar = botao('#exp-fechar');
  assert.equal(destinoFocoFusao(antes, painelDe(fechar, antes)), antes);
  assert.equal(destinoFocoFusao(antes, painelDe(fechar, depois)), depois);
});

test('Forja volta à ação do mesmo painel se a fusão liberar espaço e o atalho sumir', () => {
  const antigo = botao('[data-cm-liberar-vagas]', { ligado:false });
  const invisivel = botao('[data-cm-liberar-vagas]', { visivel:false });
  const desativado = botao('[data-cm-lutar]', { desativado:true });
  const oculto = botao('[data-cm-lutar]', { oculto:true });
  const acao = botao('[data-cm-lutar]');
  const voltar = botao('[data-cm-voltar]');
  assert.equal(destinoFocoFusao(antigo, painelDe(invisivel, desativado, oculto, voltar, acao)), acao);
  assert.equal(destinoFocoFusao(antigo, painelDe(invisivel, desativado, voltar)), voltar);
  assert.equal(destinoFocoFusao(antigo, null), null);
});
