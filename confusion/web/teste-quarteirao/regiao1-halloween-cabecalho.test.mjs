import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (f) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');

test('Banner do Halloween não repete ← Refúgio, ouro e diamantes do cabeçalho', () => {
  const js = ler('regiao1-halloween.js');
  assert.doesNotMatch(js, /data-hw-refugio="1"/);
  assert.doesNotMatch(js, /hw-pill">🪙/);
  assert.match(js, /tickets\/halloween\.png/);
});

test('título do Halloween fica inteiro em 568px e os recursos quebram linha', () => {
  const css = ler('regiao1-menus-celular.js');
  assert.match(css, /#modal-hw \.modal-head > h3 \{ flex:none; \}/);
  assert.match(css, /#modal-hw \.modal-head > \.modal-recursos \{[^}]*min-width:0;[^}]*flex-wrap:wrap/);
});
