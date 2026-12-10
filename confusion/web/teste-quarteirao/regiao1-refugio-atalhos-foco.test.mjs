import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const codigo = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
const fecharAtalhos = '#ref-atalhos-menu [data-desc-pop=""]';
const gatilhoAtalhos = '[data-ref-atalhos]';

test('refúgio foca o Fechar ao abrir Atalhos e devolve foco à origem ao sair', () => {
  const inicio = codigo.indexOf('    if (d.descPop !== undefined) {');
  const fim = codigo.indexOf('    if (d.invLojaOrbes !== undefined) {', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const trocar = new Function('d', 'descPop', 'render', 'modal', codigo.slice(inicio, fim));
  for (const [anterior, proximo, seletor] of [[null, 'atalhos', fecharAtalhos], ['atalhos', '', gatilhoAtalhos]]) {
    const log = [];
    trocar({ descPop: proximo }, anterior, () => log.push('render'), {
      querySelector: (sel) => ({ focus: () => log.push(sel) }),
    });
    assert.deepEqual(log, ['render', seletor]);
  }
});

test('Escape fecha Atalhos somente se estiver em primeiro plano', () => {
  const antes = codigo.indexOf('  function alternarHudRefugio(');
  const inicio = codigo.indexOf("  window.addEventListener('keydown'", antes);
  const fim = codigo.indexOf("  modal.addEventListener('keydown'", inicio);
  assert.ok(antes >= 0 && inicio > antes && fim > inicio);
  const instalar = new Function('window', 'painel', 'modal', 'descPop', 'refugioEmPrimeiroPlano',
    'tela', 'document', '$', codigo.slice(inicio, fim));
  for (const [primeiroPlano, nativo, esperado] of [
    [true, false, ['prevent', 'stop', fecharAtalhos]], [false, false, []], [true, true, []],
  ]) {
    const log = [];
    let listener;
    instalar({ addEventListener: (_, cb) => { listener = cb; } }, 'descanso',
      { classList: { contains: (cl) => cl === 'aberto' } }, 'atalhos', () => primeiroPlano,
      { aberta: () => false }, { querySelector: () => nativo },
      (sel) => ({ getClientRects: () => [1], click: () => log.push(sel) }));
    listener({ key: 'Escape', preventDefault: () => log.push('prevent'), stopPropagation: () => log.push('stop') });
    assert.deepEqual(log, esperado);
  }
});
