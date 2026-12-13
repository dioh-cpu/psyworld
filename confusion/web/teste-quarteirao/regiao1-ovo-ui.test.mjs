import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTOS } from '../core.js';
import { renderIconeOvo, visualOvo } from './regiao1-ovo-ui.js';
import { ORIGEM_OVO_BRILHANTE_COMBATE } from './regiao1-ovos-regras.js';

test('cor de ovo segue o elemento primário da espécie, independentemente de tier e origem', () => {
  const ovo = { especie: 'Gotalume', elemento: 'fogo', tier: 5, origem: 'banner' };
  assert.equal(visualOvo(ovo).elemento, 'agua');
  assert.equal(visualOvo(ovo).nomeElemento, 'Água');
  assert.notEqual(visualOvo(ovo).cor, visualOvo({ especie:'Brasinha' }).cor);
  assert.equal(visualOvo({ especie:'Hortinha' }).elemento, 'agua');
  assert.equal(visualOvo({ especie:'Cobrabúfalo' }).elemento, 'neutro');
  assert.equal(visualOvo({ especie:'ignorado', elemento:'Água' }).elemento, 'agua');
  assert.equal(visualOvo({}).elemento, null);
  assert.match(renderIconeOvo({}), /Elemento desconhecido/);
  assert.equal(new Set(ELEMENTOS.map(elemento => visualOvo({ elemento }).cor)).size, 19);
});

test('aro Brilhante só com flag real, sem depender de origem, raridade ou falso preview', () => {
  const salvo = { especie:'Gotalume', origem:ORIGEM_OVO_BRILHANTE_COMBATE, shiny:true };
  for (const origem of [ORIGEM_OVO_BRILHANTE_COMBATE, 'reproducao','banner']) {
    assert.match(renderIconeOvo({ ...salvo, origem }), /data-cw-ovo-shiny.*role="img".*Ovo Brilhante · Água/);
  }
  assert.match(renderIconeOvo(salvo, { decorativo: true }), /aria-hidden="true"/);
  for (const normal of [ { ...salvo, shiny:false }, { tier:5 }, { shiny:'true' }, { previewShiny:true } ]) {
    assert.doesNotMatch(renderIconeOvo(normal), /data-cw-ovo-shiny/);
  }
});

test('N151: ovo dos dinossauros do Passe mostra o elemento real, não "desconhecido"', () => {
  // Os 4 dinossauros do ovo do Passe não estão em ELEMENTO_DA_ESPECIE;
  // o elemento vem do catálogo do Passe (mesmo fallback de criarUnidade).
  assert.equal(visualOvo({ especie: 'Tiranox' }).elemento, 'fogo');
  assert.equal(visualOvo({ especie: 'Tricerax' }).elemento, 'terra');
  assert.equal(visualOvo({ especie: 'Veloxar' }).elemento, 'eletrico');
  assert.equal(visualOvo({ especie: 'Pteronox' }).elemento, 'voador');
  assert.equal(visualOvo({ especie: 'Tiranox' }).nomeElemento, 'Fogo');
});
