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

test('a grade rolável do Login 7 Dias faz parte da ordem de Tab do Passe', () => {
  const html = readFileSync(new URL('./regiao1.html', import.meta.url), 'utf8');
  const grade = html.match(/<div id="login-7d-grade"[^>]*>/)?.[0];
  assert.ok(grade);
  assert.match(grade, /\btabindex="0"/);
  assert.match(grade, /\brole="region"/);
  assert.match(grade, /\baria-label="[^"]+"/);
});
