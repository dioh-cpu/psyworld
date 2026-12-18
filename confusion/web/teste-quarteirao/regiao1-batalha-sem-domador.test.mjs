import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarUnidade, criarBatalha } from './regiao1-estrategia-regras.js';

const tela = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');

test('a cena de batalha não tem cartão, retrato nem barra do domador', () => {
  assert.doesNotMatch(tela, /class="tb-domador"/);
  assert.doesNotMatch(tela, /function desenharDomador/);
  assert.doesNotMatch(tela, /tb-domador-bar/);
  assert.doesNotMatch(tela, /avatar-azazel\.webp/);
});

test('a dica "Domador na Arena" não aparece mais sobre a luta', () => {
  assert.doesNotMatch(tela, /renderBalaoTutorialModo\(c\.save, 'domador_batalha'\)/);
  assert.doesNotMatch(tela, /tb-tut-dom/);
});

test('a faixa com o nome do domador não cobre os Oníricos (o efeito nos alvos continua)', () => {
  assert.match(tela, /\.arena \[data-vfx-domador\] \{ display: none !important; \}/);
  assert.doesNotMatch(tela, /\[data-vfx-domador-alvo\][^}]*display: none/);
});

test('os pontos do domador continuam entrando na batalha', () => {
  const chamada = tela.match(/b = criarBatalha\(al, ini, \{([^}]*)\}\)/)?.[1] || '';
  assert.match(chamada, /\bdomador\b/);
  assert.match(chamada, /\batributosDomadorMini\b/);
  assert.match(tela, /const domador = c\.domador \|\| \(c\.save \? criarEstadoDomadorBatalha\(c\.save\) : null\);/);
  const base = { id: 'a0', especie: 'Brasinha', nivel: 10, lado: 'a', curvaNivelMiniPiloto: true, baseClasseMini: true };
  const sem = criarUnidade(base);
  const com = criarUnidade({ ...base, atributosDomadorMini: { hp: 5, def: 5, atk: 5, atkElemental: 5, hpCodexPct: 10, atkCodexPct: 10 } });
  assert.ok(com.hpMax > sem.hpMax && com.atk > sem.atk, 'pontos do domador mudam os atributos da equipe');
  const b = criarBatalha([com], [criarUnidade({ id: 'i0', especie: 'Peninha', nivel: 1, lado: 'i' })], { domador: { id: 'azazel', nome: 'Azazel', nivel: 1, habilidades: [] }, campanhaMini: true, atributosDomadorMini: { atk: 5 } });
  assert.ok(b.domador, 'o motor segue com o domador para as habilidades');
  assert.equal(b.atkDomadorMini, 5);
});
