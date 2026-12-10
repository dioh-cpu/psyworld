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
  assert.match(invocacao, /function fechar\(fichaIndice = null, novoLote = false\) \{\s*if \(encerrado\) return;\s*encerrado = true;\s*teclasModal\?\.abort\(\);\s*if \(modal && P\.el\.open\) P\.el\.close\(\);\s*resize\.disconnect\(\);\s*P\.remover\(\);\s*fim\(/);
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

test('só o Permanente normal habilita o diálogo de revelação, sem engolir a escolha da ficha', () => {
  const fonte = readFileSync(new URL('./regiao1-revelacao.js', import.meta.url), 'utf8');
  const inv = fonte.split('export function revelarInvocacao(')[1].split('export function revelarOvo(')[0];
  const expansao = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const halloween = readFileSync(new URL('./regiao1-halloween.js', import.meta.url), 'utf8');
  assert.match(inv, /^[^\n]*modal = false/);
  assert.match(inv, /if \(modal\) \{[\s\S]*?P\.el\.showModal\(\)/);
  assert.match(inv, /if \(!faltam\(\)\.length\) \{ fechar\(\); return; \}\s*pular\(\);/);
  assert.match(inv, /fechar\(Number\(ficha\.dataset\.rvFicha\)\)/);
  assert.match(expansao, /revelarInvocacao\(\{ titulo: 'Banner de Oníricos', cartas, tutorial: premio, fichas: !premio, modal: !premio,\s*repetirDez: !premio && qtd === 10 \? cotacao : null,\s*\}\)/);
  assert.doesNotMatch(halloween, /revelarInvocacao\(\{[^\n]*modal:/);
});

test('Repetir ×10 exige confirmação atual e usa o mesmo caminho do Permanente, sem tutorial', () => {
  const diretorio = new URL('.', import.meta.url);
  const inv = readFileSync(new URL('regiao1-revelacao.js', diretorio), 'utf8');
  const exp = readFileSync(new URL('regiao1-expansao.js', diretorio), 'utf8');
  assert.match(inv, /n === 10 && !tutorial && typeof repetirDez === 'function'/);
  assert.match(inv, /data-rv-confirmar-repetir.*mostrarCotacao\(\).*fechar\(null, true\)/);
  assert.match(inv, /repetirDez: novoLote/);
  assert.match(exp, /if \(repetirDez && emPermanente\(\) && cotacao\(\)\?\.pode\) \{\s*invocarPermanente\(10, false\)/);
});
