import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARTE_SHINY_BRASINHA_R2, urlArteR2, trocarArtesR2 } from './regiao1-iniciais-visuais.js';

const R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/05a6ffd6-e047-4e9c-9194-004dd31042f7.png';

test('arte do Brasinha shiny aponta para o recorte transparente no R2', () => {
  assert.equal(ARTE_SHINY_BRASINHA_R2, R2);
  for (const src of [
    '../../../assets/confusion/interface/iniciais-novos/brasinha-shiny.webp',
    'https://dioh-cpu.github.io/psyworld/assets/confusion/interface/iniciais-novos/brasinha-shiny.webp',
    'https://confusion-waves-lab-assets.pages.dev/preview/media/abc/assets/confusion/interface/iniciais-novos/brasinha-shiny.webp',
  ]) assert.equal(urlArteR2(src), R2);
  for (const src of ['../../../assets/confusion/interface/iniciais-novos/brasinha-normal.webp', '', null, R2])
    assert.equal(urlArteR2(src), null);
});

test('troca o src das imagens já na tela e das que entram depois', () => {
  const imgs = [];
  const mk = src => { const im = { _src: src, getAttribute: () => im._src, set src(v) { im._src = v; } }; imgs.push(im); return im; };
  const a = mk('../../../assets/confusion/interface/iniciais-novos/brasinha-shiny.webp');
  const b = mk('../../../assets/confusion/interface/iniciais-novos/gotalume-shiny.webp');
  const raiz = { querySelectorAll: () => imgs };
  trocarArtesR2(raiz);
  assert.equal(a._src, R2);
  // O palco da Equipe mede o alfa num canvas: sem CORS a arte fica sem enquadramento.
  assert.equal(a.crossOrigin, 'anonymous');
  assert.equal(b.crossOrigin, undefined);
  assert.equal(b._src, '../../../assets/confusion/interface/iniciais-novos/gotalume-shiny.webp');
});

test('o guarda da publicação revisa o recorte pelo tamanho e pelo conteúdo', () => {
  const guarda = readFileSync(new URL('../../../ops/pages-release/build-lab-pages.py', import.meta.url), 'utf8');
  assert.match(guarda, /05a6ffd6-e047-4e9c-9194-004dd31042f7\.png/);
  assert.match(guarda, /export const ARTE_SHINY_BRASINHA_R2 = /);
  assert.match(guarda, /image\/png/);
});

test('no celular deitado o painel da direita da Equipe deixa mais palco para o Onírico', () => {
  const css = readFileSync(new URL('./regiao1-menus-celular.js', import.meta.url), 'utf8');
  assert.match(css, /grid-template-columns:minmax\(0,1fr\) clamp\(220px,38vw,340px\);/);
});
