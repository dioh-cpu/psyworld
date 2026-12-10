import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');

test('Passe desabilita o resgate antes do crédito e só o libera se houver pendências', () => {
  const handler = fonte.slice(fonte.indexOf("$('btn-passe-coletar')?.addEventListener"), fonte.indexOf("$('btn-passe-comprar')?.addEventListener"));
  assert.match(fonte, /btnColetar.disabled = info.aResgatar <= 0 && info.aResgatarPremium <= 0/);
  assert.match(handler, /if \(botao.disabled\) return;\s+const tinhaFoco = document.activeElement === botao;\s+botao.disabled = true;\s+const save = ctx.getSave\(\);\s+const r = resgatarTudoPasse\(save\)/);
  assert.match(handler, /await revelarOvo\(\{[\s\S]*?modal: true \}\)/);
  assert.match(handler, /abrirTemporada\(true\);\s+if \(tinhaFoco && \(document.activeElement === botao \|\| document.activeElement === document.body\)\)/);
  assert.match(handler, /\(botao.disabled \? \$\('btn-login-diario'\) : botao\)\?\.focus\(\{ preventScroll: true \}\)/);
});
