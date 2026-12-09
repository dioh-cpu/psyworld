import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { destinoTabMochila } from './regiao1-mochila-foco.js';

test('Mochila mantém Tab e Shift+Tab no diálogo sem capturar a navegação intermediária', () => {
  const botoes = [{nome:'Fechar'},{nome:'Itens'},{nome:'Último item'}];
  assert.equal(destinoTabMochila(botoes,botoes[0],true),botoes[2]);
  assert.equal(destinoTabMochila(botoes,botoes[2],false),botoes[0]);
  assert.equal(destinoTabMochila(botoes,botoes[1],false),null);
  assert.equal(destinoTabMochila(botoes,botoes[1],true),null);
});

test('Mochila tem nome de diálogo e recebe o foco depois de aparecer', () => {
  const ler = f => readFileSync(new URL(f,import.meta.url),'utf8');
  assert.match(ler('./regiao1.html'), /id="modal-mochila"[^>]*>\s*<div[^>]+role="dialog" aria-modal="true" aria-labelledby="mochila-titulo"/);
  assert.match(ler('./regiao1-ui-idle.js'), /abrir\('modal-mochila'\);\s*focarAoAbrir\(\)/);
  assert.match(ler('./regiao1-expansao.js'), /abrirMochila\?\.\('domador', \{ devolverFoco:/);
});
