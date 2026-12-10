import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = nome => readFileSync(new URL(nome, import.meta.url), 'utf8');

test('a navegação de Missões Diárias foca a seção e devolve foco a Marcos sem interferir em outro diálogo', () => {
  const fonte = ler('./regiao1-ui-idle.js');
  const abrir = fonte.match(/  function abrirDiarias\(\) \{[\s\S]+?\n  \}/)?.[0];
  assert.ok(abrir, 'rota Diárias de Marcos');
  assert.match(abrir, /#modal-exp\.aberto \[data-mis-abrir="diarias"\]/);
  assert.match(abrir, /if \(!origem \|\| estavaAberto/);
  assert.match(abrir, /if \(titulo && noTopo\(destino\)\)[\s\S]*titulo\.focus/);
  assert.match(abrir, /if \(visivel\(origem\) && noTopo\(origem\.closest\('\.modal-bg'\)\)\) origem\.focus/);
  assert.match(abrir, /removeEventListener\('keydown', aoTab, true\)/);
});
