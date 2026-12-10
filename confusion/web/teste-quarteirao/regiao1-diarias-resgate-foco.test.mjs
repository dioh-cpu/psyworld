import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');

test('resgates movem o foco apenas de um botão focado que não poderá ser usado novamente', () => {
  assert.match(fonte, /data-temp-reputacao-titulo tabindex="-1"/);
  const marco = fonte.slice(fonte.indexOf("querySelectorAll('[data-marco-diario]')"), fonte.indexOf("querySelectorAll('[data-resg-dm]')"));
  assert.match(marco, /const tinhaFoco = document.activeElement === b/);
  assert.match(marco, /abrirTemporada\(true\);\s*if \(tinhaFoco\)/);
  assert.match(marco, /\[data-marco-diario\]:not\(:disabled\).*\|\|\s*diarias\.querySelector\('\[data-temp-reputacao-titulo\]'\)\)\?\.focus\(\{ preventScroll: true \}\)/);
  const login = fonte.slice(fonte.indexOf("$('btn-login-7d-coletar')?.addEventListener"), fonte.indexOf("$('btn-passe-coletar')?.addEventListener"));
  assert.match(login, /const tinhaFoco = document.activeElement === ev.currentTarget/);
  assert.match(login, /renderizarPainelLogin7d\(\);\s*if \(r\.ok && tinhaFoco\) \{\s*\(\$\('btn-login-7d-voltar'\)/);
});
