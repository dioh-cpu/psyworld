import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
const inicio = fonte.indexOf('    if (d.aba !== undefined) {');
assert.notEqual(inicio, -1);
const trecho = fonte.slice(inicio, fonte.indexOf("    if (painel === 'descanso'", inicio));
const mudarAba = new Function('d', 'painel', 'PAINEIS', 'render', 'modal',
  `let aba = 0, revendo = null, hvEstado = null; ${trecho}`);
const paineis = {
  equipe: { abas: ['Oníricos', 'Domadores'] },
  reliquias: { abas: ['Relíquias', 'Essências'] },
  missoes: { abas: ['Marcos', 'Secundárias', 'Principais'] },
  torres: { abas: ['Elementais', 'Únicas', 'Estrelas', 'Fusão'] },
};

function eventosAoMudarAba(painel, aba) {
  const eventos = [];
  mudarAba({ aba: String(aba) }, painel, paineis, (zerar) => eventos.push(['render', zerar]), {
    querySelector(seletor) { return { focus: (opcoes) => eventos.push(['focus', seletor, opcoes.preventScroll]) }; },
  });
  return eventos;
}
const comFoco = [['render', true], ['focus', '#exp-abas [data-aba][aria-selected="true"]', true]];

test('Relíquias e Essências mantêm a aba ativa no foco após recriar os botões', () => {
  for (const aba of [0, 1]) assert.deepEqual(eventosAoMudarAba('reliquias', aba), comFoco);
});

test('alternar Elementais, Únicas e Estrelas conserva o foco na aba de destino', () => {
  for (const aba of [0, 1, 2]) assert.deepEqual(eventosAoMudarAba('torres', aba), comFoco);
});

test('Marcos, Secundárias e Campanha também refocam a aba ativa de Missões', () => {
  for (const aba of [0, 1, 2]) assert.deepEqual(eventosAoMudarAba('missoes', aba), comFoco);
});

test('alternar Oníricos e Domadores conserva o foco na aba ativa da Equipe', () => {
  for (const aba of [0, 1]) assert.deepEqual(eventosAoMudarAba('equipe', aba), comFoco);
});
