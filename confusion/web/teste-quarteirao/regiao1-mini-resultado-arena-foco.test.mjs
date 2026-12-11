import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = arq => readFileSync(new URL(arq, import.meta.url), 'utf8');
test('Próxima e Repetir transferem o foco do resultado da Mini ao HUD sem mudar o avanço', () => {
  const mini = ler('./regiao1-campanha-mini.js');
  const resultado = ler('./regiao1-resultado-ui.js');
  assert.match(resultado, /if \(b\.dataset\.rbProx\) \{ fecharResultadoBatalha\(\); op\.onProxima\?\.\(\{ manual: true \}\); \}/);
  assert.match(resultado, /if \(segRestantes <= 0\) \{\s*const opMini = op\.origem === \'campanha-mini\';\s*const focoDoResultado = opMini && el\.contains\(document\.activeElement\);\s*pararTimer\(\);\s*fecharResultadoBatalha\(\);\s*if \(opMini\) op\.onProxima\?\.\(\{ focoDoResultado \}\);\s*else op\.onProxima\?\.\(\)/);
  assert.match(mini, /onProxima: \(\{ manual = false, focoDoResultado = false \} = \{\}\) => \{[\s\S]*?else if \(manual \|\| focoDoResultado\) focarControlesDaArenaMini\(\);/);
  assert.match(mini, /const focoDoResultado = overlay\.contains\(document\.activeElement\);\s*fecharResultadoBatalha\(\);\s*if \(!iniciarLuta\(fase\.id, \{ repetirAuto: true \}\)\) pararRepeticao\(\);\s*else if \(focoDoResultado\) focarControlesDaArenaMini\(\);/);
  assert.match(mini, /onRepetir: \(\) => \{\s*if \(res\.rapida\) executarRapida\(fase\.id\);\s*else if \(iniciarLuta\(fase\.id\)\) focarControlesDaArenaMini\(\);/);
  const focar = mini.slice(mini.indexOf('  function focarControlesDaArenaMini'), mini.indexOf('  function mostrarResultado('));
  assert.match(focar, /dialog\[open\], #res-batalha-overlay/);
  assert.match(focar, /atual\?\.closest\('\.modal-bg\.aberto'\)\) return/);
  assert.match(focar, /arena\?\.querySelector\('\[data-auto\]:enabled'\)/);
});
