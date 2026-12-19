import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (f) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');

test('chip do perfil no Refúgio não cobre "Região 1" em 568px', () => {
  assert.match(ler('regiao1-expansao.js'), /#modal-exp \.ref-perfil small \{[^}]*white-space:\s*nowrap/);
});

test('cabeçalho do Passe em celular deitado mantém o ✕ na linha do título', () => {
  const css = ler('regiao1-passe-trilha.css');
  assert.match(css, /#modal-temporada > \.modal-card > \.passe-cabecalho\.modal-head \{[^}]*flex-wrap:nowrap/);
  assert.match(css, /#modal-temporada \.passe-cabecalho \.modal-recursos \{[^}]*min-width:0;[^}]*flex-wrap:wrap/);
});

test('contador de invocações grátis não fica por baixo do ← Refúgio', () => {
  assert.match(ler('regiao1-interface.css'), /#modal-exp\[data-tela="invocacao"\] \.inv-topo[^{]*\{[^}]*padding-right:\s*130px/);
});

test('recursos das Configurações quebram linha e o ✕ fica dentro da tela em 568px', () => {
  const css = ler('regiao1-configuracoes.css');
  assert.doesNotMatch(css, /:is\(\.modal-recursos,\.btn-fechar,\.btn-sec\) \{ flex-shrink:0/);
  assert.match(css, /#modal-config > \.cfg-cartao > \.modal-head \.modal-recursos \{[^}]*min-width:0;[^}]*flex-wrap:wrap/);
});

test('seta do tutorial não pousa sobre a última linha do texto', () => {
  assert.match(ler('regiao1-interface.css'), /#modal-tutorial #tut-texto \{ margin-bottom: 24px !important; \}/);
});
