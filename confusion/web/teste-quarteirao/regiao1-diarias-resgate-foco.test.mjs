import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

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

test('resgate de marco renderizado antes da virada não executa o resgate do dia novo', () => {
  const trecho = fonte.match(/querySelectorAll\('\[data-marco-diario\]'\)\.forEach\(b => \{\s*b.onclick = \(\) => \{([\s\S]*?)\n      \};/)?.[1];
  assert.ok(trecho);
  for (const dia of [4,5]) {
    const b = {dataset:{marcoDiario:'20'}}, save = {};
    const acoes = [];
    const ctx = {
      b, save, document: {activeElement:b}, diaDasDiarias:4,
      Date: { now: () => 9000 },
      garantirEstadoIdle: (alvo, agora) => {
        assert.equal(alvo, save); assert.equal(agora, 9000);
        return {diarias:{dia}};
      },
      resgatarMarcoDiario: (alvo, marco, agora) => {
        assert.equal(alvo, save); assert.equal(marco, 20); assert.equal(agora, 9000);
        acoes.push('resgatou');
        return {gold:144,xpPasse:244};
      },
      ctx: {mostrarToast: txt => acoes.push(txt), salvar: () => acoes.push('salvou')},
      atualizarHudIdle: () => {},
      abrirTemporada: manter => { assert.equal(manter, true); acoes.push('atualizou tela'); },
      $: () => ({querySelector: sel => sel === '[data-temp-reputacao-titulo]' ? {focus: () => acoes.push('foco')} : null}),
    };
    runInNewContext(`(() => {${trecho}})()`, ctx);
    assert.deepEqual(acoes, dia === 4 ? ['resgatou', '+144g · +244 XP do Passe', 'salvou', 'atualizou tela', 'foco'] :
      ['As missões diárias viraram. Confira a lista de hoje.', 'atualizou tela', 'foco']);
  }
});
