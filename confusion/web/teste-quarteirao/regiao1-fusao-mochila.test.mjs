import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = (nome) => readFileSync(new URL(`./${nome}`, import.meta.url), 'utf8');

test('Fusão é aba da Mochila e saiu das Torres', () => {
  const html = ler('regiao1.html');
  assert.match(html, /data-mochila-cat="fusao"[^>]*>🔮 Fusão<\/button>/);
  assert.match(html, /data-cat-pane="fusao" hidden>\s*<div id="mochila-fusao"><\/div>/);
  const expansao = ler('regiao1-expansao.js');
  assert.match(expansao, /torres: \{ titulo: '🗼 Torres', abas: \['Torres Elementais', 'Torres Únicas', 'Torre de Estrelas'\]/);
  const ui = ler('regiao1-ui-idle.js');
  assert.match(ui, /if \(mochilaCat === 'fusao'\) renderFusaoMochila\(\);/);
  assert.match(ui, /renderFusao\(ctx\.getSave\(\), fusaoUi\)/);
  assert.match(ui, /tratarCliqueFusao\(d, \{ save: ctx\.getSave\(\), salvar: ctx\.salvar, mostrarToast: ctx\.mostrarToast, render: renderFusaoMochila, st: fusaoUi \}\)/);
  // Atalho antigo da missão (torres:3) e o novo caem na Mochila.
  assert.match(ui, /painel === 'mochila-fusao' \|\| \(painel === 'torres' && aba === '3'\)\) abrirMochila\('fusao'\)/);
  assert.match(ler('regiao1-idle.js'), /painel: 'mochila-fusao', acaoRotulo: 'Ir à Fusão'/);
});
