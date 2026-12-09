import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { pref } from './regiao1-sfx.js';

test('N329: preferência por aparelho vem desligada, persiste ligada e pode ser desligada', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const mapa = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: k => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, v) },
  });
  try {
    assert.equal(pref.pular, false);
    pref.pular = true;
    assert.equal(mapa.get('cw_fx_pular'), 'true');
    assert.equal(pref.pular, true);
    pref.pular = false;
    assert.equal(mapa.get('cw_fx_pular'), 'false');
    assert.equal(pref.pular, false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('N329: interface de Configurações carrega e salva a preferência já lida pela revelação', () => {
  const ler = nome => readFileSync(new URL(nome, import.meta.url), 'utf8');
  const html = ler('./regiao1.html');
  const tela = ler('./regiao1-ui-idle.js');
  const revelacao = ler('./regiao1-revelacao.js');
  const controle = html.match(/<input\b[^>]*id="cfg-pular-revelacoes"[^>]*>/)?.[0];
  assert.match(controle, /type="checkbox"/);
  assert.doesNotMatch(controle, /\bchecked\b/);
  assert.match(tela.slice(tela.indexOf('function abrirConfig()')), /pularRevelacoes\.checked = preferenciasFx\.pular/);
  assert.match(tela.slice(tela.indexOf("$('btn-cfg-salvar')")), /preferenciasFx\.pular = pularRevelacoes\.checked/);
  assert.match(revelacao, /if \(pref\.pular && !tutorial\).*abrirSemEfeito/);
});
