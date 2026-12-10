import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Batalha Rápida desabilitada informa as três estrelas no rótulo, não só no tooltip', () => {
  const fonte = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const html = fonte.match(/(<button class="cm-btn" data-cm-rapida=.*?<\/button>)/)?.[1];
  assert.ok(html);
  const botao = new Function('podeRapida', 'saldoRapida', 'gateVagas', 'faseSel', 'return `' + html + '`;');
  const fase = { id: '1-2' };
  assert.match(botao(false, 0, { ok: true }, fase), /disabled[^>]*>⏩ Batalha rápida · Requer 3★<\/button>/);
  assert.match(botao(true, 0, { ok: true }, fase), /title="Compre tickets para usar nesta fase">Comprar tickets<\/button>/);
  assert.match(botao(true, 4, { ok: true }, fase), />⏩ Batalha rápida \(4\)<\/button>/);
  assert.match(botao(true, 4, { ok:false }, fase), /disabled[^>]+Mantenha 5 vagas livres/);
});
