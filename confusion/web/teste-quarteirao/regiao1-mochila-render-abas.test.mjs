import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Mochila só monta a categoria ativa e atualiza a leitura ao selecioná-la', () => {
  const ui=readFileSync(new URL('./regiao1-ui-idle.js',import.meta.url),'utf8');
  const selecionar=ui.slice(ui.indexOf('  function selecionarCatMochila('),ui.indexOf('  function mostrarDetalheMochila('));
  const abrir=ui.slice(ui.indexOf('  function abrirMochila('),ui.indexOf('  function renderDomadorMochila('));
  for(const [aba,funcao] of [['domador','Domador'],['fragmentos','Fragmentos'],['chefes','Chefes']]) {
    assert.match(selecionar,new RegExp(`if \\(mochilaCat === '${aba}'\\) render${funcao}Mochila\\(ctx.getSave\\(\\)\\);`));
  }
  assert.doesNotMatch(abrir,/calcularStatusDetalhado|fragmentosSonhoDe|CHEFES_REVANCHE_CATALOGO/);
  assert.match(abrir,/selecionarCatMochila\(/);
});
