import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('.', import.meta.url);
const ler = arquivo => readFileSync(new URL(arquivo, raiz), 'utf8');
const codigo = ler('regiao1.js');
const html = ler('regiao1.html');

test('aviso offline mantém a pilha à frente do Refúgio ao sair do portão e volta ao Idle', () => {
  let foco, gate = true, pagos = 0;
  class HTMLElement {
    constructor(id) { this.id = id; this.style = {}; this.isConnected = true; const classes = new Set(); this.classList = { add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k) }; }
    focus() { foco = this; }
    getClientRects() { return this.classList.contains('aberto') ? [{}] : []; }
  }
  const body = new HTMLElement('body'), ref = new HTMLElement('modal-exp'), offline = new HTMLElement('modal-offline');
  const coleta = new HTMLElement('btn-coletar-afk'), idle = new HTMLElement('idle');
  idle.classList.add('aberto');
  foco = body;
  ref.querySelector = () => null;
  offline.querySelector = sel => sel === '#btn-coletar-afk' ? coleta : null;
  const document = {
    body,
    get activeElement() { return foco; },
    getElementById: id => ({'modal-exp': ref, 'modal-offline': offline})[id],
    querySelector: sel => sel === '#conta-gate.vis' ? (gate ? {} : null) : sel === '#modal-exp.aberto [data-ref-menu-idle]' ? idle : null,
  };
  const pilhaModais = [];
  const escopo = {
    document, HTMLElement, pilhaModais, retornoFocoConfiguracoes: null, retornoFocoOffline: null,
    modalCampanhaAtivo: () => true, garantirBotaoRefugioNoModal() {}, garantirRefugioSemCampanha() {},
    CAMPANHA_PRINCIPAL_ATIVA: false, idleUI: { coletarGanhoOfflinePendente() { pagos++; } }, window: {},
  };
  const api = vm.runInNewContext(codigo.slice(codigo.indexOf('function abrirModal(id)'), codigo.indexOf('function garantirRefugioSemCampanha()')) + '\n;({abrirModal, fecharModal})', escopo);
  api.abrirModal('modal-offline');
  assert.equal(foco, body, 'o portão conserva seu próprio foco');
  gate = false;
  api.abrirModal('modal-exp');
  assert.equal(pilhaModais.at(-1), 'modal-offline');
  assert.ok(+offline.style.zIndex > +ref.style.zIndex);
  assert.equal(foco, coleta);
  api.fecharModal('modal-offline');
  assert.equal(pagos, 1, 'fechar mantém a liquidação existente');
  assert.equal(foco, idle);
});

test('aviso offline tem nome acessível e tratamento isolado de teclado', () => {
  assert.match(html, /id="modal-offline"[\s\S]*?role="dialog" aria-modal="true" aria-labelledby="afk-titulo" aria-describedby="afk-detalhe"/);
  assert.match(codigo, /e\.key !== 'Escape' \|\| pilhaModais\.at\(-1\) !== 'modal-offline'[\s\S]*?if \(!e\.repeat\) fecharModal\('modal-offline'\);\s*\}, \{ capture: true \}/);
  assert.match(codigo, /e\.key === 'Tab' && \(modalNoTopo === 'modal-config' \|\| modalNoTopo === 'modal-offline'/);
});
