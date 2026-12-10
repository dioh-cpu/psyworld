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
