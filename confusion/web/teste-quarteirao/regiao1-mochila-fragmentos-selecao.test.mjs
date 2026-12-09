import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('a troca de categoria limpa o destaque de Fragmentos junto da ficha', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const trecho = tela.slice(tela.indexOf('function selecionarCatMochila('), tela.indexOf('function mostrarDetalheMochila('));
  assert.match(trecho, /\$\('mochila-fragmentos'\)\?\.querySelector\('\.mv1-slot\.ativo'\)\?\.classList\.remove\('ativo'\)/);
  assert.match(trecho, /if \(det\) det\.style\.display = 'none'/);
});
