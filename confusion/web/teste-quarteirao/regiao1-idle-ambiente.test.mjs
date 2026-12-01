import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ELEMENTOS } from '../core.js';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { ambienteIdleMudo, caminhoAmbienteIdle, montarSomAmbienteIdle } from './regiao1-idle-ambiente.mjs';

const click = (target, confiavel = true) => ({ type: 'click', isTrusted: confiavel, target });
const flush = () => new Promise((resolve) => setImmediate(resolve));

function elementoFake() {
  const eventos = new Map();
  return {
    eventos, atributos: {}, filhos: [],
    setAttribute(k, v) { this.atributos[k] = v; },
    append(no) { this.filhos.push(no); no.remove = () => { this.filhos.splice(this.filhos.indexOf(no), 1); }; },
    addEventListener(tipo, fn) { eventos.set(tipo, fn); },
    removeEventListener(tipo, fn) { if (eventos.get(tipo) === fn) eventos.delete(tipo); },
    clicar(confiavel) { eventos.get('click')?.(click(this, confiavel)); },
  };
}

function preparar({ save = criarEstadoInicial(), buscar } = {}) {
  const raiz = elementoFake();
  raiz.ownerDocument = { createElement: elementoFake };
  const pedidos = [], fontes = [], gravacoes = [];
  let contextos = 0;
  const contexto = {
    state: 'suspended', destination: {},
    async resume() { this.state = 'running'; },
    async close() { this.state = 'closed'; },
    async decodeAudioData(dados) { return dados; },
    createBufferSource() {
      const canal = {
        connect() {}, start() { this.tocou = true; },
        stop() { this.parou = true; }, disconnect() { this.desconectou = true; },
      };
      fontes.push(canal);
      return canal;
    },
  };
  const som = montarSomAmbienteIdle({
    raiz, elemento: 'agua', obterSave: () => save,
    salvar: () => gravacoes.push(serializarEstado(save)),
    criarContexto: () => { contextos += 1; return contexto; },
    buscar: async (url, opcoes) => {
      pedidos.push({ url, ...opcoes });
      return buscar ? buscar(url, opcoes) : { ok: true, arrayBuffer: async () => new ArrayBuffer(2) };
    },
  });
  return { raiz, botao: raiz.filhos[0], som, contexto, pedidos, fontes, gravacoes, get contextos() { return contextos; } };
}

test('os 19 elementos têm loops distintos no formato e na duração esperados', async () => {
  const unicos = new Set();
  for (const elemento of ELEMENTOS) {
    const caminho = caminhoAmbienteIdle(elemento);
    assert.ok(caminho.endsWith(`/${elemento}.flac`));
    const dados = await readFile(new URL(caminho));
    assert.equal(dados.subarray(0, 4).toString(), 'fLaC');
    assert.equal(dados[4] & 127, 0); // primeiro bloco: STREAMINFO
    const info = dados.readBigUInt64BE(18);
    assert.equal(info >> 44n, 24000n);
    assert.equal(info & ((1n << 36n) - 1n), 288000n);
    unicos.add(dados.subarray(26, 42).toString('hex')); // MD5 do PCM
  }
  assert.equal(unicos.size, 19);
  assert.equal(caminhoAmbienteIdle('farm-Água'), caminhoAmbienteIdle('agua'));
  assert.equal(caminhoAmbienteIdle('normal'), caminhoAmbienteIdle('neutro'));
  assert.equal(caminhoAmbienteIdle('noturno'), caminhoAmbienteIdle('trevas'));
  assert.equal(caminhoAmbienteIdle('diurno'), caminhoAmbienteIdle('luz'));
  assert.equal(caminhoAmbienteIdle('../agua'), null);
  assert.equal(caminhoAmbienteIdle('farm-r1'), null);
});

test('não cria áudio nem busca arquivo sem clique real; após o clique toca somente a área ativa', async () => {
  const f = preparar();
  f.raiz.clicar(false);
  f.som.ativarPorClique({ type: 'pointerdown', isTrusted: true });
  f.som.definirElemento('planta');
  await flush();
  assert.equal(f.pedidos.length, 0);
  assert.equal(f.contextos, 0);
  f.raiz.clicar();
  await flush();
  assert.deepEqual(f.pedidos.map((p) => p.url), [caminhoAmbienteIdle('planta')]);
  assert.equal(f.fontes[0].loop, true);
  assert.equal(f.fontes[0].tocou, true);
  f.raiz.clicar();
  f.som.definirElemento('planta');
  await flush();
  assert.equal(f.fontes.length, 1);
  f.som.destruir();
  assert.equal(f.fontes[0].parou, true);
  assert.equal(f.contexto.state, 'closed');
  assert.equal(f.raiz.filhos.length, 0);
});

test('controle de mudo é acessível e persiste pelo mesmo serializador do save', async () => {
  assert.equal(ambienteIdleMudo(criarEstadoInicial()), false);
  assert.equal(ambienteIdleMudo({ idle: { somAmbienteMudo: 'true' } }), false);
  const f = preparar();
  f.som.ativarPorClique(click(null));
  await flush();
  f.botao.clicar(false);
  assert.equal(f.gravacoes.length, 0);
  f.botao.clicar();
  assert.equal(f.fontes[0].parou, true);
  assert.equal(f.botao.atributos['aria-pressed'], 'true');
  const restaurado = desserializarEstado(f.gravacoes[0]);
  assert.ok(ambienteIdleMudo(restaurado));
  f.som.destruir();
  const g = preparar({ save: restaurado });
  g.raiz.clicar();
  await flush();
  assert.equal(g.pedidos.length, 0);
  g.botao.clicar();
  await flush();
  assert.equal(g.botao.atributos['aria-pressed'], 'false');
  assert.equal(g.fontes[0].tocou, true);
  assert.equal(desserializarEstado(g.gravacoes[0]).idle.somAmbienteMudo, false);
  g.som.destruir();
});

test('troca, mudo e saída cancelam buscas pendentes sem deixar fontes órfãs', async () => {
  const pendentes = [];
  const f = preparar({ buscar: () => new Promise((resolve) => pendentes.push(resolve)) });
  f.raiz.clicar();
  await flush();
  f.som.definirElemento('fogo');
  await flush();
  assert.equal(f.pedidos[0].signal.aborted, true);
  f.botao.clicar();
  assert.equal(f.pedidos[1].signal.aborted, true);
  f.botao.clicar();
  await flush();
  f.som.destruir();
  assert.equal(f.pedidos[2].signal.aborted, true);
  for (const resolver of pendentes) resolver({ ok: true, arrayBuffer: async () => new ArrayBuffer(2) });
  await flush();
  assert.equal(f.fontes.length, 0);
});
