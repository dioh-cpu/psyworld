import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');

test('estrelas não conquistadas ficam apagadas para não parecerem 3★', () => {
  const corpo = src.slice(src.indexOf('function estrelasTxt'), src.indexOf('function estrelasTxt') + 400);
  assert.match(corpo, /<span class="cm-est-vazia">/, 'as ☆ vão num span próprio');
  assert.match(src, /\.cm-est-vazia\s*\{[^}]*opacity\s*:\s*0?\.[0-4]/, 'o span das ☆ fica apagado');
  const fn = new Function(corpo.slice(0, corpo.indexOf('\n}') + 2) + '; return estrelasTxt;')();
  const txt = (n) => fn(n).replace(/<[^>]+>/g, '');
  assert.equal(txt(0), '☆☆☆');
  assert.equal(txt(2), '★★☆');
  assert.equal(txt(3), '★★★');
  assert.doesNotMatch(fn(3), /cm-est-vazia/);
});
