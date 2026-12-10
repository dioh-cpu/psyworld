import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

test('o trap de Tab de Configurações cede ao resultado da Hunt acima dele', () => {
  const fonte = readFileSync(new URL('./regiao1.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('  const modalNoTopo = pilhaModais.at(-1);');
  const fim = fonte.indexOf('  const alvo = e.target instanceof Element', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  let resultadoVisivel = true, foco, impedido = false;
  const botao = () => ({ tabIndex: 0, getClientRects: () => [{}], focus() { foco = this; } });
  const primeiro = botao(), ultimo = botao();
  const document = {
    get activeElement() { return foco; },
    getElementById(id) {
      if (id === 'modal-config') return { querySelectorAll: () => [primeiro, ultimo] };
      if (id === 'res-batalha-overlay') return { getClientRects: () => resultadoVisivel ? [{}] : [] };
      return null;
    },
    querySelector: () => null,
  };
  const tecla = vm.runInNewContext(`(e) => { ${fonte.slice(inicio, fim)} }`, { document, pilhaModais: ['modal-config'] });
  const tab = { key: 'Tab', preventDefault() { impedido = true; } };
  foco = ultimo;
  tecla(tab);
  assert.equal(impedido, false);
  assert.equal(foco, ultimo);
  resultadoVisivel = false;
  tecla(tab);
  assert.equal(impedido, true);
  assert.equal(foco, primeiro);
  tecla({ ...tab, shiftKey: true });
  assert.equal(foco, ultimo);
});

test('uma cópia atrasada não abre campo nem rouba foco ao reabrir Configurações', async () => {
  const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('  let versaoExportacaoManual');
  const abrir = fonte.indexOf('  function abrirConfig()', inicio);
  const exportar = fonte.indexOf("  $('btn-exportar-save')?.addEventListener", abrir);
  const fim = fonte.indexOf('  // ---- Modal de Recompensa Offline', exportar);
  assert.ok(inicio >= 0 && abrir > inicio && exportar > abrir && fim > exportar);
  const fila = [], avisos = [];
  let copiar, focos = 0;
  const campo = { value:'', focus() { focos++; }, select() {} };
  const area = { hidden: true };
  const elementos = {
    'modal-config': { classList: { contains: () => true } },
    'cfg-save-manual': area,
    'cfg-save-json': campo,
    'btn-exportar-save': { addEventListener(_nome, fn) { copiar = fn; } },
  };
  const fixture = {}, retorno = vm.runInNewContext(`(() => {
    ${fonte.slice(inicio, abrir)}${fonte.slice(exportar, fim)}
    return limparExportacaoManual;
  })()`, {
    $: id => elementos[id],
    ctx: { getSave: () => fixture, exportarSaveJson: () => '{"teste":true}', mostrarToast: msg => avisos.push(msg) },
    navigator: { clipboard: { writeText: () => new Promise((resolve, reject) => fila.push({ resolve, reject })) } },
  });
  const atrasada = copiar();
  retorno();
  fila.shift().reject();
  await atrasada;
  assert.equal(area.hidden, true);
  assert.equal(focos, 0);
  const atual = copiar();
  fila.shift().reject();
  await atual;
  assert.equal(area.hidden, false);
  assert.equal(campo.value, '{"teste":true}');
  assert.equal(focos, 1);
  assert.equal(avisos.length, 1);
});
