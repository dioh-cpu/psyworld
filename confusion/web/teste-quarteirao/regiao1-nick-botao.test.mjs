import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('escolha do inicial em paisagem: "Escolher nick" cabe inteiro no botão em 1280×720', () => {
  const src = readFileSync(new URL('./regiao1-conta.js', import.meta.url), 'utf8');
  const regras = [...src.matchAll(/#conta-gate \.ini-nick \{([^}]*)\}/g)].map((m) => m[1]);
  const larguras = regras.map((r) => r.match(/max-width:\s*(\d+)px/)?.[1]).filter(Boolean).map(Number);
  assert.ok(larguras.length, 'sem limite de largura no botão');
  // Medido no Chromium: em 1280 o texto pede 104px de conteúdo (14px, negrito) + 12px de respiro + 2px de borda.
  for (const l of larguras) assert.ok(l >= 118, `max-width ${l}px corta "Escolher nick" em reticências`);
});
