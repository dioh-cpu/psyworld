import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { NOME_ELEMENTO } from '../core.js';
import { temaDeEquipe, retratoEquipe, arteHabilidadeEquipe } from './regiao1-equipe-arte.js';

test('Equipe: todos os elementos têm visual existente e legado normaliza sem mudar tipo', () => {
  for (const id of Object.keys(NOME_ELEMENTO)) {
    const tema = temaDeEquipe(id);
    assert.equal(tema.id, id);
    assert.ok(existsSync(new URL(`../../../${tema.cenario}`, import.meta.url)), tema.cenario);
  }
  assert.equal(temaDeEquipe(' Notúrno ').id, 'trevas');
  assert.equal(temaDeEquipe('ÁGUA').id, 'agua');
  assert.equal(temaDeEquipe('__proto__').id, 'neutro');
  assert.equal(new Set(['fogo', 'agua', 'planta', 'trevas'].map((id) => temaDeEquipe(id).cenario)).size, 4);
});

test('Equipe: retratos oficiais quando disponíveis; arte de habilidade é semântica', () => {
  assert.match(retratoEquipe('Abyssar'), /elenco\/abyssar\.webp$/);
  assert.match(retratoEquipe('Brasinha'), /iniciais\/brasinha\.webp$/);
  assert.equal(retratoEquipe('desconhecido'), null);
  const icones = ['facada', 'perseguicao', 'hora_terror'].map((id) => arteHabilidadeEquipe({ id }, 'trevas'));
  assert.equal(new Set(icones.map((i) => i.svg)).size, 3);
  const arte = arteHabilidadeEquipe({ id: 'jato' }, 'agua').caminho;
  assert.match(arte, /agua\.png$/);
  assert.ok(existsSync(new URL(`../../../${arte}`, import.meta.url)));
});
