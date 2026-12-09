import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPANHA_PRINCIPAL_ATIVA, modalCampanhaAtivo, destinoCampanhaAtivo } from './regiao1-acesso-campanha.js';

// N195 — o portão de modais legados bloqueia o Teleporte e o Diário no jogo vivo.
// A campanha principal está desligada na lab; os modais usados pelo jogo vivo
// (Diário, Mapa, Teleporte) não podem estar na lista de modais legados.

test('N195: flag da campanha principal desligada na lab', () => {
  assert.equal(CAMPANHA_PRINCIPAL_ATIVA, false);
});

test('N195: modais vivos não são bloqueados pelo portão', () => {
  assert.equal(modalCampanhaAtivo('modal-diario'), true);
  assert.equal(modalCampanhaAtivo('modal-mapa'), true);
  assert.equal(modalCampanhaAtivo('modal-teleporte'), true);
});

test('N195: modais genuinamente legados seguem bloqueados', () => {
  assert.equal(modalCampanhaAtivo('modal-mundo'), false);
  assert.equal(modalCampanhaAtivo('modal-regioes'), false);
  assert.equal(modalCampanhaAtivo('modal-reinos'), false);
});

test('N195: modal fora da lista legada passa (regressão)', () => {
  assert.equal(modalCampanhaAtivo('modal-batalha'), true);
  assert.equal(modalCampanhaAtivo('modal-dialogo'), true);
});

test('N195: destinos legados seguem bloqueados (regressão)', () => {
  assert.equal(destinoCampanhaAtivo('campanha'), false);
  assert.equal(destinoCampanhaAtivo('mundo'), false);
  assert.equal(destinoCampanhaAtivo('regioes'), false);
  assert.equal(destinoCampanhaAtivo('reinos'), false);
  assert.equal(destinoCampanhaAtivo('missoes'), true);
});

test('Lab oculta cenário e HUD legados no primeiro HTML, antes dos módulos', () => {
  const html = readFileSync(new URL('./regiao1.html', import.meta.url), 'utf8');
  assert.match(html, /<body\b[^>]*class="[^"]*cw-campanha-legada-desativada/);
  assert.match(html, /body\.cw-campanha-legada-desativada :is\(#cena,#hud,[^)]+\) \{ display: none !important; \}/);
  assert.doesNotMatch(html, /id="quest-banner"|Pegadas que não são minhas/);
});
