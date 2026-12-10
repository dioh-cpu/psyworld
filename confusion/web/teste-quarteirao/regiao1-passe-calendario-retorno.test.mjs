import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');

test('voltar do Login 7d preserva a ajuda do calendário e a rolagem da trilha', () => {
  const corpo = fonte.match(/function fecharLogin7dParaTrilha\(\) \{([\s\S]*?)\n  \}/)?.[1];
  assert.ok(corpo);
  for (const aberto of [true, false]) {
    let calendario = { open: aberto };
    const trilha = { scrollLeft: 1100 };
    const acoes = [];
    const resumo = { querySelector: seletor => {
      assert.equal(seletor, 'details.passe-info');
      return calendario;
    } };
    runInNewContext(`(() => {${corpo}})()`, {
      $: (id) => ({ 'temp-resumo': resumo, 'temp-trilha': trilha,
        'btn-login-diario': { focus: () => acoes.push('foco') } }[id]),
      mostrarLoginSobrePasse: (visivel) => acoes.push(visivel),
      abrirTemporada: (preservarPosicao) => {
        acoes.push(preservarPosicao);
        calendario = { open: false };
        trilha.scrollLeft = 0;
      },
      trilhaScrollSalvo: 1100,
    });
    assert.deepEqual(acoes, [false, true, 'foco']);
    assert.equal(trilha.scrollLeft, 1100);
    assert.equal(calendario.open, aberto);
  }
});

test('uma abertura nova seleciona a faixa atual sem herdar rolagem de outra faixa', () => {
  const abrir = fonte.split('  function abrirTemporada(preservarPosicao = false) {')[1];
  assert.ok(abrir);
  const bloco = abrir.match(/if \(preservarPosicao && trilhaEl\)[\s\S]*?(?=\n\n    const proxTxt)/)?.[0];
  assert.ok(bloco);
  const posicao = (preservarPosicao) => {
    const ctx = { preservarPosicao, trilhaEl: { scrollLeft: 975 }, trilhaFaixa: 3, trilhaScrollSalvo: 1010, info: { nivel: 2 } };
    runInNewContext(bloco, ctx);
    return [ctx.trilhaFaixa, ctx.trilhaScrollSalvo];
  };
  assert.deepEqual(posicao(false), [0, 0]);
  assert.deepEqual(posicao(true), [3, 975]);
});
