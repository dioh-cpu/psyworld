import test from 'node:test';
import assert from 'node:assert/strict';
import { escudoDoElemento, sincronizarEscudoIdle, pulsarEscudoIdle, ESCUDO_FADA_R2, ESCUDO_NOTURNO_R2, ESCUDO_FOGO_R2, ESCUDO_LUZ_R2 } from './regiao1-vfx-escudos.js';

test('cada elemento com escudo animado usa o arquivo certo do R2', () => {
  assert.equal(escudoDoElemento('fada').src, ESCUDO_FADA_R2);
  assert.equal(escudoDoElemento('fogo').src, ESCUDO_FOGO_R2);
  assert.equal(escudoDoElemento('trevas').src, ESCUDO_NOTURNO_R2);
  for (const e of ['agua', 'fada', 'fogo', 'luz', 'planta', 'trevas', 'psiquico', 'fantasma', 'terra', 'pedra']) assert.match(escudoDoElemento(e).src, /^https:\/\/pub-[0-9a-f]+\.r2\.dev\/escudo-[a-z]+\.webm$/);
});

test('Psíquico usa o escudo de fada em rosa neon e Fantasma o noturno desfocado', () => {
  const psi = escudoDoElemento('psiquico'), fan = escudoDoElemento('fantasma');
  assert.equal(psi.src, ESCUDO_FADA_R2);
  assert.match(psi.filtro, /hue-rotate\(-\d+deg\) saturate/);
  assert.equal(fan.src, ESCUDO_NOTURNO_R2);
  assert.match(fan.filtro, /^blur\(/);
});

test('Terra usa o escudo de luz puxado para bronze', () => {
  const t = escudoDoElemento('terra');
  assert.equal(t.src, ESCUDO_LUZ_R2);
  assert.match(t.filtro, /^sepia\(/);
  assert.notEqual(t.filtro, escudoDoElemento('luz').filtro);
});

test('elemento sem escudo próprio volta para a bolha desenhada', () => {
  assert.equal(escudoDoElemento('eletrico'), null);
  assert.equal(escudoDoElemento(''), null);
  const un = { dataset: {}, querySelector: () => null };
  assert.equal(sincronizarEscudoIdle(un, true, 'eletrico'), false);
  assert.equal(pulsarEscudoIdle(un), false);
});
