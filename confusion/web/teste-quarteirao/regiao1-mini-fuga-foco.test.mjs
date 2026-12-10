import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const mini = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
const inicio = mini.indexOf('        if (res.fugiu) {');
const fim = mini.indexOf('        if (res.jaPago)', inicio);
const tratarFuga = mini.slice(inicio, fim);

function disparar({ mapaAberto = true, outroModal = false, camadaModal = 42, podeLutar = true } = {}) {
  const passos = [];
  const foco = { focus: ({ preventScroll }) => passos.push(['foco', preventScroll]) };
  runInNewContext(`(() => {${tratarFuga}\npassos.push('prosseguiu para resultado');})()`, {
    res: { fugiu: true },
    fase: { id: '1-1' },
    CSS: { escape: (id) => id },
    pararRepeticao: () => passos.push('parar repetição'),
    atualizarHud: () => passos.push('atualizar HUD'),
    renderMapa: () => passos.push('render mapa'),
    modal: { zIndex: 44, classList: { contains: (classe) => classe === 'aberto' && mapaAberto } },
    getComputedStyle: (el) => ({ zIndex: el.zIndex }),
    document: {
      querySelector: () => outroModal ? {} : null,
      querySelectorAll: () => [{ zIndex: camadaModal, getClientRects: () => [null] }],
    },
    body: { querySelector(seletor) {
      assert.equal(seletor, '[data-cm-lutar="1-1"]:enabled');
      return podeLutar ? foco : null;
    } },
    passos,
  });
  return passos;
}

const retorno = ['parar repetição', 'atualizar HUD', 'render mapa'];

test('fuga normal devolve o foco ao botão Lutar da mesma fase sem abrir resultado', () => {
  assert.deepEqual(disparar(), [...retorno, ['foco', true]]);
});

test('fuga não tenta refocar se o mapa fechou, abriu outro modal ou Lutar está indisponível', () => {
  for (const controle of [{ mapaAberto: false }, { outroModal: true }, { camadaModal: 46 }, { podeLutar: false }]) {
    assert.deepEqual(disparar(controle), retorno);
  }
});
