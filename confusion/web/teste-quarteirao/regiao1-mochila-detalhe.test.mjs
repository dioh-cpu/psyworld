import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Ficha de um item da Mochila fica presa ao topo da rolagem, com altura limitada', () => {
  const ler = caminho => readFileSync(new URL(caminho, import.meta.url), 'utf8');
  const html = ler('./regiao1.html');
  assert.match(html, /id="mochila-corpo"[^>]*>\s*<div id="mochila-detalhe"/);
  const css = ler('./regiao1-mochila-arte.css');
  const regra = css.match(/#modal-mochila #mochila-corpo > #mochila-detalhe\s*\{([^}]+)\}/)?.[1];
  assert.ok(regra, 'a ficha é presa dentro da própria área de rolagem da Mochila');
  assert.match(regra, /position:\s*sticky/);
  assert.match(regra, /inset-block-start:\s*0/);
  assert.match(regra, /max-block-size:\s*min\(40dvh,\s*9rem\)/);
  assert.match(regra, /overflow:\s*auto/);
});
