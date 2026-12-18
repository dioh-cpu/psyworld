// Bug da lab: um save antigo sem inicial escolhido (ainda com o Penumbrio
// provisório) mas com algum progresso deixava de ser "novo". A entrada da lab
// pulava a escolha (ou ignorava a escolha feita) e entrava com o Penumbrio.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { precisaEscolherInicialLab, prepararInicialLocal, saveNovo } from './regiao1-conta.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fonte = fs.readFileSync(path.join(__dirname, 'regiao1-conta.js'), 'utf8');

function saveAntigoProvisorio() {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s);
  s.recompensas.gold = 120;
  return s;
}

test('save antigo com o Penumbrio provisório e progresso ainda precisa escolher o inicial', () => {
  const s = saveAntigoProvisorio();
  assert.equal(saveNovo(s), false);
  assert.equal(s.idle.equipe[0].especie, 'Penumbrio');
  assert.equal(precisaEscolherInicialLab(s), true);
});

test('save novo precisa escolher; save com inicial escolhido não precisa', () => {
  const novo = criarEstadoInicial(); garantirEstadoIdle(novo);
  assert.equal(precisaEscolherInicialLab(novo), true);
  const escolhido = prepararInicialLocal(saveAntigoProvisorio(), 'Brasinha', 1760000000000);
  assert.equal(precisaEscolherInicialLab(escolhido), false);
});

test('aplicar a escolha num save antigo troca o Penumbrio pelo inicial escolhido e mantém o progresso', () => {
  const s = prepararInicialLocal(saveAntigoProvisorio(), 'Brasinha', 1760000000000);
  assert.equal(s.conta.inicial, 'Brasinha');
  assert.ok(!s.idle.equipe.some((m) => m?.especie === 'Penumbrio'));
  assert.equal(s.idle.equipe.find((m) => m?.inicial)?.especie, 'Brasinha');
  assert.equal(s.idle.formacao[0], s.idle.equipe.find((m) => m?.inicial).uid);
  assert.equal(s.recompensas.gold, 120);
});

test('a entrada da lab usa a mesma regra na tela, no botão de começar e na volta liberada', () => {
  assert.match(fonte, /function entrarLocal\(\)[\s\S]{0,300}precisaEscolher\(getSave\(\)\)/);
  assert.match(fonte, /a === 'comecar-local'[\s\S]{0,300}precisaEscolher\(getSave\(\)\)\) \{ prepararInicialLocal/);
  assert.match(fonte, /jaLiberado[^\n]*!precisaEscolher\(getSave\(\)\)/);
});
