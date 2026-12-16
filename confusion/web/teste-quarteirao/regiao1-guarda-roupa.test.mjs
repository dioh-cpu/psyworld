import test from 'node:test';
import assert from 'node:assert/strict';
import { definirVisualInicial, elementoDaRoupaInicial, guardaRoupaInicial, normalizarGuardaRoupaInicial, varianteInicialDe } from './regiao1-iniciais-visuais.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { prepararAliadoDaArena } from './regiao1-batalha-tela.js';

test('guarda-roupa: normal e grátis de todos; shiny só depois de ter um shiny da espécie', () => {
  const save = { idle: { equipe: [{ uid: 'a', especie: 'Sementil', nivel: 5 }] } };
  assert.deepEqual(guardaRoupaInicial(save, 'Sementil'), ['normal', 'gratis']);
  const m = save.idle.equipe[0];
  assert.equal(definirVisualInicial(m, 'shiny', save), false);
  save.idle.equipe.push({ uid: 'b', especie: 'Brotavel', nivel: 20, shiny: true });
  assert.deepEqual(guardaRoupaInicial(save, 'Sementil'), ['normal', 'gratis', 'shiny']);
  assert.equal(definirVisualInicial(m, 'shiny', save), true);
  assert.equal(varianteInicialDe(m), 'shiny');
  assert.equal(m.shiny, undefined);
  // Registrada, a roupa shiny fica mesmo sem o shiny na equipe.
  normalizarGuardaRoupaInicial(save);
  save.idle.equipe.pop();
  assert.ok(guardaRoupaInicial(save, 'Brotavel').includes('shiny'));
  assert.deepEqual(guardaRoupaInicial(save, 'Gotalume'), ['normal', 'gratis']);
});

test('guarda-roupa: shiny pode vestir outra roupa e continua shiny', () => {
  const save = { idle: { equipe: [{ uid: 's', especie: 'Sementil', nivel: 5, shiny: true }] } };
  const m = save.idle.equipe[0];
  assert.equal(varianteInicialDe(m), 'shiny');
  assert.equal(definirVisualInicial(m, 'gratis', save), true);
  assert.equal(varianteInicialDe(m), 'gratis');
  assert.equal(m.shiny, true);
});

test('save antigo: shiny com roupa marcada continua aparecendo de shiny, uma vez só', () => {
  const save = { idle: { equipe: [{ uid: 's', especie: 'Gotalume', shiny: true, visualInicial: 'gratis' }, { uid: 'n', especie: 'Gotalume', visualInicial: 'gratis' }] } };
  normalizarGuardaRoupaInicial(save);
  assert.equal(save.idle.equipe[0].visualInicial, 'shiny');
  assert.equal(save.idle.equipe[1].visualInicial, 'gratis');
  assert.deepEqual(save.idle.guardaRoupa.Gotalume, ['shiny']);
  save.idle.equipe[0].visualInicial = 'normal';
  normalizarGuardaRoupaInicial(save);
  assert.equal(save.idle.equipe[0].visualInicial, 'normal');
});

test('a roupa define o elemento da F1 (lista aprovada em 16/12/2026)', () => {
  const casos = [
    ['Brasinha', 'gratis', 'trevas'], ['Brasinha', 'shiny', 'eletrico'],
    ['Gotalume', 'gratis', 'fogo'], ['Gotalume', 'shiny', 'trevas'],
    ['Sementil', 'gratis', 'terra'], ['Sementil', 'shiny', 'fada'],
  ];
  for (const [especie, visualInicial, elemento] of casos) {
    const m = { uid: 'x', especie, nivel: 10, visualInicial };
    assert.equal(elementoDaRoupaInicial(m), elemento, `${especie} ${visualInicial}`);
    assert.equal(fichaOnirico(m).elemento, elemento);
    assert.equal(prepararAliadoDaArena(m, 0, {}).elemento, elemento);
  }
  for (const especie of ['Brasinha', 'Gotalume', 'Sementil']) {
    assert.equal(elementoDaRoupaInicial({ especie, visualInicial: 'normal' }), null);
  }
  // Forma evoluída sem arte da roupa mantém o elemento natural.
  assert.equal(elementoDaRoupaInicial({ especie: 'Brotavel', formaFase: 2, visualInicial: 'gratis' }), null);
  assert.equal(prepararAliadoDaArena({ especie: 'Brotavel', nivel: 20, formaFase: 2, visualInicial: 'gratis' }, 0, {}).elemento, 'planta');
});
