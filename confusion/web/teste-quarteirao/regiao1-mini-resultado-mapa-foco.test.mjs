import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Voltar do resultado refoca a fase selecionada sem interromper o tutorial', () => {
  const mini = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const evento = mini.slice(mini.indexOf('      onVoltar: () => {'), mini.indexOf('    if (liberarRepeticao) montarRepeticaoNoResultado'));
  assert.match(evento, /pararRepeticao\(\);\s*if \(!abrirPendenciaTutorial\(\{ atalhoEquipe:true \}\)\) \{\s*renderMapa\(\);/);
  assert.match(evento, /if \(!mostrarLicaoDomadorMini\(getSave\(\), salvar\) && modal.classList.contains\('aberto'\)\) \{\s*body.querySelector\('\[data-cm-fase\]\[aria-pressed="true"\]'\)\?\.focus\(\)/);
});
