import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { resolve, dirname } from 'node:path';
import { LOJA_TORRE, LOJA_VISUAL, arteItemLoja } from './regiao1-halloween-dados.js';
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
test('Loja de Halloween: todo item tem arte própria, nome curto e seção na vitrine', () => {
  const nasSecoes = LOJA_VISUAL.secoes.flatMap((s) => s.itens);
  for (const it of LOJA_TORRE) {
    const arte = arteItemLoja(it.id);
    assert.ok(arte, `${it.id} sem arte`); assert.ok(existsSync(resolve(RAIZ, arte)), `${arte} não existe`);
    assert.ok(LOJA_VISUAL.curto[it.id], `${it.id} sem nome curto`);
    assert.equal(nasSecoes.filter((id) => id === it.id).length, 1, `${it.id} deve aparecer em exatamente uma seção`);
  }
  for (const p of [LOJA_VISUAL.fundo, LOJA_VISUAL.card]) assert.ok(existsSync(resolve(RAIZ, p)), `${p} não existe`);
});
