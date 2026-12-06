import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTE_DA_ESPECIE, ARTE_PENDENTE_ONIRICO } from '../species.js';
import { NEBULIMPERATRIZ_ARTE } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { spriteNoCampo } from './regiao1-batalha-tela.js';
import { entradasCodex } from './regiao1-codex-ui.js';
import { poolBanner } from './regiao1-exp-regras.js';

const sprite = especie => spriteNoCampo({especie, lado:'a'}).src.slice(9);

test('Escaravéu divide o mesmo retrato no Permanente, Códex e batalha', () => {
  assert.ok(poolBanner().some(p => p.especie === 'Escaravéu'));
  assert.equal(entradasCodex({}).find(e=>e.nome==='Escaravéu').arte, ARTE_DA_ESPECIE.Escaravéu);
  assert.equal(sprite('Escaravéu'), ARTE_DA_ESPECIE.Escaravéu);
  assert.equal(sprite('Brotavel'), ARTE_DA_ESPECIE.Brotavel);
});

test('Nebulimperatriz usa o arquivo transparente oficial do Semanal em todo o catálogo', () => {
  assert.equal(ARTE_DA_ESPECIE.Nebulimperatriz, NEBULIMPERATRIZ_ARTE.transparente);
  assert.equal(sprite('Nebulimperatriz'), NEBULIMPERATRIZ_ARTE.transparente);
  assert.equal(entradasCodex({}).find(e=>e.nome==='Nebulimperatriz').arte, NEBULIMPERATRIZ_ARTE.transparente);
});

test('arte pendente não usa imagem de outra espécie nem caminho inventado', () => {
  for (const n of ['Pugilume','Peçonhito','Mentálio','Dracovelo','Silfélia']) {
    assert.equal(ARTE_DA_ESPECIE[n], undefined);
    assert.equal(sprite(n), ARTE_PENDENTE_ONIRICO);
  }
  for (const n of ['Lumivela','Cristalino','Titã de Cinza','Serpe do Abismo','Coroa Solar']) {
    assert.match(ARTE_DA_ESPECIE[n], /^assets\/monsters\//);
    assert.equal(sprite(n), ARTE_DA_ESPECIE[n]);
  }
});
