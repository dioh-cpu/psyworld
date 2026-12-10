import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

test('o atalho do Passe no Refúgio entrega foco ao modal da Temporada e registra o retorno ao próprio atalho', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const abrir = fonte.match(/if \(dest === 'passe'\) \{([\s\S]*?)\n      \}/)?.[1];
  assert.ok(abrir);
  let abriu = 0, rota;
  runInNewContext(`(() => {${abrir}})()`, {
    abrirModalPeloRefugio: ({ seletor, focoInicial, retorno, abrirDestino }) => {
      rota = [seletor, focoInicial, retorno];
      abrirDestino();
    },
    window: { regiao1: { idleUI: { abrirTemporada: () => { abriu++; } } } },
  });
  assert.equal(abriu, 1);
  assert.deepEqual(rota, ['#modal-temporada', '.passe-cabecalho .btn-fechar', '.ref-dock[data-desc-ir="passe"]']);
});

test('atalho do Passe preserva origem enquanto escolhe Hunt e só fecha ao entrar numa', () => {
  const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const i = fonte.indexOf("        if (painel === 'idle' && !CAMPANHA_PRINCIPAL_ATIVA");
  const fim = fonte.indexOf(`        fechar('modal-temporada');
        if (painel === 'idle')`, i);
  assert.ok(i >= 0 && fim > i);
  function simular(abrirSeletor) {
    let aberto = false, arenaAtiva = false, fechou = 0, focou = 0, desconectou = 0, observador;
    runInNewContext(`(() => { ${fonte.slice(i, fim)} })()`, {
      painel: 'idle', CAMPANHA_PRINCIPAL_ATIVA: false, window: { regiaoIdleHunts: { abrir() {} } },
      $: () => ({ classList: { contains: () => aberto } }),
      b: { focus() { focou++; } }, escolherAreaTempoReal() { aberto = abrirSeletor; },
      fechar(id) { assert.equal(id, 'modal-temporada'); fechou++; },
      ctx: { tela: { ativa: () => arenaAtiva } },
      MutationObserver: class {
        constructor(callback) { observador = callback; }
        observe() {}
        disconnect() { desconectou++; }
      },
    });
    return {
      dados: () => [fechou, focou, desconectou], eventoAberto: () => observador(),
      sair(batalha) { aberto = false; arenaAtiva = batalha; observador(); },
    };
  }
  const cancelada = simular(true);
  assert.deepEqual(cancelada.dados(), [0, 1, 0]);
  cancelada.eventoAberto();
  cancelada.sair(false);
  assert.deepEqual(cancelada.dados(), [0, 1, 1]);
  const iniciada = simular(true);
  iniciada.sair(true);
  assert.deepEqual(iniciada.dados(), [1, 1, 1]);
  assert.deepEqual(simular(false).dados(), [1, 1, 0]);
});
