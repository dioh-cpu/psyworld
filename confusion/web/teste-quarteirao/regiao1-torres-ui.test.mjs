import test from 'node:test';
import assert from 'node:assert/strict';
import { renderizarPainelTorres } from './regiao1-torres-ui.js';

const saveComCapitulos = (...capitulos) => ({
  idle: { campanhaMini: { capitulosConcluidos: Object.fromEntries(capitulos.map((n) => [n, true])) } },
});

test('Torres Elementais continuam bloqueadas sem capítulo concluído, inclusive com fase escondida', () => {
  const save = { idle: { campanhaMini: { faseEscondidaConcluida: true, estrelas: 999 } } };
  const html = renderizarPainelTorres(save, 0, {});
  assert.match(html, /Torres Elementais bloqueada/);
  assert.match(html, /Capítulo 4 da Campanha Mini/);
  assert.match(html, /width:min\(460px,calc\(100% - 24px\)\)/);
  assert.doesNotMatch(html, /class="bl torres-bloqueadas"/);
  assert.doesNotMatch(html, /data-tor-lutar-el=/);
});

test('Capítulo 4 libera Elementais e torres de ciclo, mas mantém Torre Única fechada', () => {
  const save = saveComCapitulos(4);
  const elementais = renderizarPainelTorres(save, 0, {});
  assert.match(elementais, /Torres Elementais \(/);
  assert.doesNotMatch(elementais, /data-torres-bloqueadas=/);

  const quinzenal = renderizarPainelTorres(save, 1, { subTorre: 'quinzenal' });
  const mensal = renderizarPainelTorres(save, 1, { subTorre: 'mensal' });
  assert.match(quinzenal, /Torre Quinzenal|Torre.*Quinzenal/);
  assert.match(mensal, /Torre Mensal|Torre.*Mensal/);

  const unicas = renderizarPainelTorres(save, 1, { subTorre: 'unicas' });
  assert.match(unicas, /data-tor-sub="quinzenal"/);
  assert.match(unicas, /data-torres-bloqueadas="10"/);
  assert.match(unicas, /Torre Única bloqueada/);
  assert.doesNotMatch(unicas, /data-tor-lutar-un=/);
});

test('Capítulo 10 libera a Torre Única', () => {
  const html = renderizarPainelTorres(saveComCapitulos(4, 10), 1, { subTorre: 'unicas' });
  assert.match(html, /Torres Únicas \(/);
  assert.doesNotMatch(html, /data-torres-bloqueadas=/);
  assert.match(html, /data-tor-lutar-un=/);
});
