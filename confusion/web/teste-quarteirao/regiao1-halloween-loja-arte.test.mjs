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

// N361: o nome curto cabe na plaquinha do card (no máximo 2 linhas no card mais estreito:
// plaquinha com 72% da largura do card mínimo de 118 px, a 11 px, ≈ 13 caracteres/linha).
test('nome curto de todo item da loja cabe na plaquinha; o do ticket é curto e difere do nome completo', () => {
  for (const [id, curto] of Object.entries(LOJA_VISUAL.curto)) {
    assert.ok(curto.length <= 26, `${id}: curto '${curto}' tem ${curto.length} caracteres (máx 26)`);
  }
  assert.equal(LOJA_VISUAL.curto.ticket_torre_diario, 'Batalha Rápida');
  assert.notEqual(LOJA_VISUAL.curto.ticket_torre_diario, LOJA_TORRE.find((it) => it.id === 'ticket_torre_diario').nome);
});
