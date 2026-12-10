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

test('Fragmentos e Itens conservam a seleção visível abaixo da ficha fixa', () => {
  const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const helper = fonte.slice(fonte.indexOf('function manterItemMochilaVisivel'), fonte.indexOf("$('hud-card-domador')?.addEventListener"));
  assert.match(helper, /Math\.max\(moldura\.top, ficha\.getBoundingClientRect\(\)\.bottom\)/);
  assert.match(helper, /item\.top < topoUtil[\s\S]*corpo\.scrollTop \+= item\.top - topoUtil/);
  assert.match(helper, /item\.bottom > fimUtil\) corpo\.scrollTop \+= item\.bottom - fimUtil/);
  for (const [inicio, fim] of [
    ['function renderFragmentosMochila', 'function renderChefesMochila'],
    ['function renderItensMochila', '// ---- Temporada'],
  ]) {
    const secao = fonte.slice(fonte.indexOf(inicio), fonte.indexOf(fim, fonte.indexOf(inicio)));
    assert.match(secao, /mostrarDetalheMochila\(\{[^}]+\}\);\s*manterItemMochilaVisivel\(btn\)/);
  }
});
