import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sincronizarSaldosENiveisHud } from './regiao1-recursos-hud.js';

const aqui = dirname(fileURLToPath(import.meta.url));

test('Hunt AFK: o HUD geral também atualiza ouro, diamantes e doces do Refúgio', () => {
  // Hunts, Endless, Halloween e Estratégia chamam atualizarHud ao pagar; o Refúgio só lia o saldo ao renderizar.
  const src = readFileSync(resolve(aqui, 'regiao1.js'), 'utf8');
  const corpo = src.match(/function atualizarHudEstado\(\) \{([\s\S]*?)\n\}/);
  assert.ok(corpo, 'atualizarHudEstado não encontrado');
  assert.match(corpo[1], /sincronizarSaldosENiveisHud\(save\)/);
  assert.match(src, /import \{[^}]*sincronizarSaldosENiveisHud[^}]*\} from '\.\/regiao1-recursos-hud\.js'/);
});

test('sincronizar troca o ouro velho do Refúgio pelo saldo salvo', () => {
  const ouro = { dataset: { cwSaldo: 'ouro' }, textContent: '15.924' };
  const dia = { dataset: { cwSaldo: 'diamante' }, textContent: '20.530' };
  const raiz = { querySelectorAll: (sel) => sel === '[data-cw-saldo]' ? [ouro, dia] : [] };
  sincronizarSaldosENiveisHud({ recompensas: { gold: 17924, diamantes: 20530 }, idle: { equipe: [] } }, raiz);
  assert.equal(ouro.textContent, '17.924');
  assert.equal(dia.textContent, '20.530');
});
