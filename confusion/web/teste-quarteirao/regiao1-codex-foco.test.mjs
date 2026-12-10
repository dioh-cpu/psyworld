import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8')
  .split('// ---- Codex Onírico ----')[1].split('// ---- Mochila')[0];
const configurar = new Function('$','document','MutationObserver','getComputedStyle','ctx',
  'montarCodex','bonusCodex','ORDEM_MAPAS','ENTIDADES_BOSS','abrir', fonte + '\nreturn abrirCodex;');

test('Códex foca o fechamento na entrada e devolve foco à origem ainda visível ou a Coleção', () => {
  let aberto = false, observar, focado;
  const alvo = nome => ({
    isConnected: true, getClientRects() { return this.isConnected ? [{}] : []; },
    focus() { focado = nome; },
  });
  const fechar = alvo('Fechar'), colecao = alvo('Coleção renovada'), outraOrigem = alvo('Outro menu');
  const modal = { classList: { contains: () => aberto }, querySelector: () => fechar, addEventListener() {} };
  const doc = { activeElement: outraOrigem, querySelector: () => colecao };
  const abrirCodex = configurar(() => modal, doc, class {
    constructor(cb) { observar = cb; }
    observe(alvoObservado) { assert.equal(alvoObservado, modal); }
  }, () => ({ visibility: 'visible' }), { getSave: () => ({ idle: {} }) },
  () => {}, () => 0, [], [], () => { aberto = true; observar?.(); });
  function fecharModal() { aberto = false; observar?.(); }

  abrirCodex();
  assert.equal(focado, 'Fechar');
  fecharModal();
  assert.equal(focado, 'Outro menu');

  abrirCodex({ devolverFoco: () => colecao });
  assert.equal(focado, 'Fechar');
  abrirCodex({ devolverFoco: () => outraOrigem }); // abrir já aberto não troca origem
  fecharModal();
  assert.equal(focado, 'Coleção renovada');

  abrirCodex();
  outraOrigem.isConnected = false;
  fecharModal();
  assert.equal(focado, 'Coleção renovada');
});
