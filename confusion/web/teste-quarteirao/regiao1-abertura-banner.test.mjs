import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ABERTURA_BANNER_HW, deveTocarAbertura, tocarAberturaBanner } from './regiao1-abertura-banner.js';

const aqui = dirname(fileURLToPath(import.meta.url));

test('abertura toca só na aba Banner, com evento ativo e na primeira vez', () => {
  assert.equal(deveTocarAbertura({ aba: 0, liberado: true, jaVista: false }), true);
  assert.equal(deveTocarAbertura({ aba: 0, liberado: true, jaVista: true }), false);
  assert.equal(deveTocarAbertura({ aba: 0, liberado: false, jaVista: false }), false);
  assert.equal(deveTocarAbertura({ aba: 2, liberado: true, jaVista: false }), false); // Torre
  assert.equal(deveTocarAbertura({ aba: 0, liberado: true, jaVista: false, rapido: true }), false);
});

test('clipe da abertura existe no caminho que a página usa', () => {
  const arq = resolve(aqui, ABERTURA_BANNER_HW.clip);
  assert.ok(existsSync(arq), arq);
  assert.ok(statSync(arq).size < 4 * 1024 * 1024, 'clipe leve para celular');
  assert.ok(ABERTURA_BANNER_HW.limiteMs > ABERTURA_BANNER_HW.duracaoMs);
});

test('banner de Halloween liga a abertura ao abrir e no botão Ver abertura', () => {
  const src = readFileSync(resolve(aqui, 'regiao1-halloween.js'), 'utf8');
  assert.match(src, /from '\.\/regiao1-abertura-banner\.js'/);
  assert.match(src, /deveTocarAbertura\(\{ aba, liberado: liberado\(\), jaVista: aberturaVista \}\)/);
  assert.equal((src.match(/data-hw-abertura="1"/g) || []).length, 2, 'botão no banner liberado e no bloqueado');
  assert.match(src, /d\.hwAbertura\) \{ aberturaVista = true; tocarAberturaBanner\(\)/);
});

test('sem DOM, a abertura resolve sem travar', async () => {
  assert.equal(await tocarAberturaBanner(), 'sem-dom');
});
