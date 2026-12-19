import test from 'node:test';
import assert from 'node:assert/strict';
import { retratoDomadorResultado } from './regiao1-domadores-regras.js';
import { estatisticasComArte } from './regiao1-calaboucos-ui.js';
import { estatisticasComArteMissao } from './regiao1-missoes-ui.js';
import { estatisticasComArteHunt } from './regiao1-idle-hunts-ui.js';

const AZAZEL = '../../../assets/confusion/interface/descanso-v1/avatar-azazel.webp';
const stats = [{ id: 'a0', nome: 'Brasinha' }, { id: 'dom_azazel', nome: 'Azazel', domador: true }];

test('retrato do Domador no placar usa o avatar, não um sprite que não existe', () => {
  assert.equal(retratoDomadorResultado('dom_azazel'), AZAZEL.slice(9));
});

test('Calabouço, Missões e Caçadas mostram o retrato do Domador no resultado', () => {
  const aliados = [{ arte: 'x/brasinha.png' }];
  for (const lista of [estatisticasComArte({ estatisticas: stats }, aliados), estatisticasComArteMissao({ estatisticas: stats }, aliados), estatisticasComArteHunt(stats, aliados)]) {
    assert.equal(lista[0].arte, '../../../x/brasinha.png');
    assert.equal(lista[1].arte, AZAZEL);
  }
});
