import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = arq => readFileSync(new URL(arq, import.meta.url), 'utf8');
test('Próxima manual e Repetir focam HUD da Mini sem mudar o avanço pelo timer', () => {
  const mini = ler('./regiao1-campanha-mini.js');
  const resultado = ler('./regiao1-resultado-ui.js');
  assert.match(resultado, /if \(b\.dataset\.rbProx\) \{ fecharResultadoBatalha\(\); op\.onProxima\?\.\(\{ manual: true \}\); \}/);
  assert.match(resultado, /if \(segRestantes <= 0\) \{\s*pararTimer\(\);\s*fecharResultadoBatalha\(\);\s*op\.onProxima\?\.\(\)/);
  assert.match(mini, /onProxima: \(\{ manual = false \} = \{\}\) => \{[\s\S]*?else if \(manual\) focarControlesDaArenaMini\(\);/);
  assert.match(mini, /onRepetir: \(\) => \{\s*if \(iniciarLuta\(fase\.id\)\) focarControlesDaArenaMini\(\);/);
  const focar = mini.slice(mini.indexOf('  function focarControlesDaArenaMini'), mini.indexOf('  function mostrarResultado('));
  assert.match(focar, /dialog\[open\], #res-batalha-overlay/);
  assert.match(focar, /atual\?\.closest\('\.modal-bg\.aberto'\)\) return/);
  assert.match(focar, /arena\?\.querySelector\('\[data-auto\]:enabled'\)/);
});
