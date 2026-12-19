import test from 'node:test';
import assert from 'node:assert/strict';
import { xpTotal, fatorRitmoXp } from './regiao1-progressao.js';
import { xpGanhoReal, medirXpDaBatalha } from './regiao1-resultado-xp.js';

test('até o Nv.100 o XP ganho no placar é o mesmo que entrou no save', () => {
  assert.equal(xpGanhoReal(xpTotal(10), xpTotal(10) + 500), 500);
});

test('acima do Nv.100 o placar converte pela taxa do ritmo v2', () => {
  const base = xpTotal(340) + 100;
  assert.equal(xpGanhoReal(base, base + 2), Math.round(2 * fatorRitmoXp(340)));
});

test('subir de nível soma cada trecho com a taxa do seu nível', () => {
  const a = xpTotal(150) - 10, b = xpTotal(150) + 10;
  assert.equal(xpGanhoReal(a, b), Math.round(10 * fatorRitmoXp(149) + 10 * fatorRitmoXp(150)));
});

test('medirXpDaBatalha usa o XP ganho de verdade', () => {
  const m = { uid: 'u1', especie: 'Brasinha', nivel: 340, xp: xpTotal(340) + 102 };
  const [r] = medirXpDaBatalha({ idle: { equipe: [m] } }, [{ uid: 'u1', nome: 'Brasinha', especie: 'Brasinha', xp: xpTotal(340) + 100, nivel: 340, progresso: 0 }]);
  assert.equal(r.ganho, Math.round(2 * fatorRitmoXp(340)));
});
