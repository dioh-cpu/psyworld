import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));

test('Refúgio em 568×320: o cartão da primeira batalha começa depois do título "Refúgio do Farol"', () => {
  const src = readFileSync(resolve(aqui, 'regiao1-expansao.js'), 'utf8');
  const bloco = src.match(/@media \(orientation:landscape\) and \(max-height:390px\) and \(max-width:640px\) \{([\s\S]*?)\n    \}/);
  assert.ok(bloco, 'falta a regra das telas baixas e estreitas');
  assert.match(bloco[1], /\.ref-cena > \.trilha-interativa:is\(\[data-trilha-interativa="campanha_11"\],\[data-trilha-interativa="campanha"\]\)/);
  const m = bloco[1].match(/margin-inline-start:\s*(\d+)px/);
  assert.ok(m, 'o cartão precisa sair do centro');
  // O título fica em left:10px e "Refúgio do Farol" (16px) termina perto de 150px.
  assert.ok(Number(m[1]) + 10 >= 155, `cartão começa em ${Number(m[1]) + 10}px e ainda cobre o título`);
});

test('Refúgio em 568×320: o cartão deslocado termina antes do botão "Som" no canto direito', () => {
  const src = readFileSync(resolve(aqui, 'regiao1-expansao.js'), 'utf8');
  const bloco = src.match(/@media \(orientation:landscape\) and \(max-height:390px\) and \(max-width:640px\) \{([\s\S]*?)\n    \}/);
  assert.ok(bloco);
  const inicio = Number(bloco[1].match(/margin-inline-start:\s*(\d+)px/)[1]) + 10;
  const m = bloco[1].match(/max-width:\s*min\(([^;]*)\)\s*;/);
  assert.ok(m, 'sem limite de largura o cartão vai até 54vw e passa por baixo do botão "Som"');
  const calc = m[1].match(/calc\(100vw - (\d+)px\)/);
  assert.ok(calc, 'a largura precisa descontar o espaço do botão "Som"');
  // "Som" fica a 10px da borda direita e mede ~93px: começa em 100vw - 103px.
  const fim568 = inicio + (568 - Number(calc[1]));
  assert.ok(fim568 <= 568 - 103 - 4, `em 568px o cartão termina em ${fim568}px e encosta no botão "Som"`);
});
