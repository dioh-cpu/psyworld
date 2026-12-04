import test from 'node:test';
import assert from 'node:assert/strict';
import { formaDoEncontro, spriteVisualArena } from './regiao1-batalha-tela.js';
import { resolverEncontroCatalogo } from './regiao1-encontros-regras.js';
import { resolverAnimacaoArena } from './regiao1-poses.js';
import { FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';

test('Tatuveludo usa a mesma F1 no mapa e na arena, inclusive sem forma explícita', () => {
  const mapa = resolverEncontroCatalogo({ especie: 'Tatuveludo', nivel: 1 });
  const { arte, forma } = formaDoEncontro('Tatuveludo');
  assert.equal(arte, mapa.arteForma);
  assert.equal(forma, null); // fallback visual, sem mudança mecânica
  assert.match(arte, /tatuveludo\/01\.png$/);
  assert.equal(formaDoEncontro('Tatuveludo', 1, { forma: 1 }).arte, arte);
  const sprite = spriteVisualArena({ especie: 'Tatuveludo', lado: 'i', arte });
  assert.equal(sprite.forma, 1);
  assert.ok(sprite.src.endsWith(arte));
  assert.equal(resolverAnimacaoArena('Tatuveludo', 'idle', 'esquerda', sprite.forma), null);
});

test('Tatuveludo mantém evoluções e arte explícita', () => {
  for (const forma of [2, 3]) {
    const r = formaDoEncontro('Tatuveludo', 45, { forma }, 2);
    assert.equal(r.forma, forma);
    assert.ok(r.arte.endsWith(`/0${forma}.png`));
  }
  assert.equal(formaDoEncontro('Tatuveludo', 1, { forma: 1, arte: 'personalizada.webp' }).arte, 'personalizada.webp');
});

test('Salinho e Nacarito F1 da Mini 1-7 encaram o outro lado da arena', () => {
  const artes = {
    Salinho: 'assets/confusion/interface/estrategia/reinos/04/oniricos/saligarra/01.png',
    Nacarito: 'assets/confusion/interface/estrategia/reinos/12/oniricos/madrepulso/01.png',
  };
  const onda = FASES_CAMPANHA_POR_ID['1-7'].ondas[1];
  assert.deepEqual(onda.map(([especie]) => especie), Object.keys(artes));
  for (const [especie, nivel, , op] of onda) {
    const { arte } = formaDoEncontro(especie, nivel, op || {});
    assert.equal(arte, artes[especie]);
    for (const [lado, escalaX] of [['i', -1], ['a', 1]]) {
      const sprite = spriteVisualArena({ especie, lado, arte });
      assert.equal(sprite.escalaX, escalaX);
      assert.equal(sprite.src, `../../../${arte}`);
      assert.equal(sprite.forma, 1);
    }
  }
});
