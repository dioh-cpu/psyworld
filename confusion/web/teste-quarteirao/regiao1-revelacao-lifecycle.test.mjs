import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { removerPalcoRevelacao } from './regiao1-revelacao.js';

test('fechar palco interrompe a fila local de partículas antes de retirar a revelação', () => {
  const campo = { _fx:{ itens:[{ vida:.8 }, { vida:1.3 }] } };
  const outro = { _fx:{ itens:[{ vida:.6 }] } };
  let removido = 0;
  removerPalcoRevelacao({ remove() { assert.equal(campo._fx.itens.length, 0); removido++; } }, campo);
  assert.equal(removido, 1);
  assert.equal(outro._fx.itens.length, 1);
});

test('pode fechar revelação já aberta/sem Canvas', () => {
  let removido = 0;
  removerPalcoRevelacao({ remove() { removido++; } }, {});
  assert.equal(removido, 1);
});

test('invocação e eclosão pelo botão de continuar usam a mesma saída do palco', () => {
  // A interface depende de DOM, Web Animations e Canvas de um navegador.
  const fonte = readFileSync(new URL('./regiao1-revelacao.js', import.meta.url), 'utf8');
  assert.match(fonte, /const remover = \(\) => removerPalcoRevelacao\(el, campo\)/);
  const [invocacao, ovo] = fonte.split('export function revelarOvo(');
  assert.match(invocacao, /function fechar\(fichaIndice = null\) \{\s*resize\.disconnect\(\);\s*P\.remover\(\)/);
  assert.match(ovo, /closest\('\[data-fim\]'\)[^\n]*fechar\(\)/);
  const fecharOvo = ovo.match(/const fechar = \(\) => \{([\s\S]*?)\n    \};/)[1];
  assert.match(fecharOvo, /teclasModal\?\.abort\(\);[\s\S]*P\.remover\(\);\s*fim\(\{ revelado: true \}\)/);
});

test('revelação de ovo é modal somente quando o chamador pede', () => {
  const fonte = readFileSync(new URL('./regiao1-revelacao.js', import.meta.url), 'utf8');
  const [invocacao, ovo] = fonte.split('export function revelarOvo(');
  assert.match(ovo, /^[^\n]*modal = false/);
  assert.match(ovo, /criarPalco\(\{[^\n]*modal \}\)/);
  assert.match(invocacao, /createElement\(modal \? 'dialog' : 'div'\)/);
  assert.match(ovo, /if \(!modal\) return;\s*P\.el\.showModal\(\)/);
  assert.match(ovo, /if \(cartaMostrada \|\| !recompensa\) fechar\(\); else pular\(\)/);
});
