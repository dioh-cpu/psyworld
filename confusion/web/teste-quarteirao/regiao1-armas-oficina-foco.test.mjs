import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { prepararInicialLocal } from './regiao1-conta.js';
import { armaUnicaDaLinhagem, armasUnicasDe } from './regiao1-reliquias-regras.js';
import { tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

let agoraGlobal = Date.now();
function fixture(fragmentos) {
  const save = prepararInicialLocal(criarEstadoInicial(), 'Sementil', 1760000000000);
  const chave = armaUnicaDaLinhagem('Sementil').linhagem;
  const armas = armasUnicasDe(save);
  armas.fragmentos[chave] = fragmentos;
  let foco, salvos = 0, opcoes;
  const recriar = () => {
    foco = null;
    const aviso = { hidden: true, focus: () => { foco = 'aviso'; } };
    const continuar = { focus: () => { foco = 'reforco'; } };
    opcoes = {
      aviso, open: false,
      querySelector(s) {
        if (s === '[data-rel-arma-oficina-aviso]') return aviso;
        if (s === '[data-rel-ref-arma]:not(:disabled)') {
          return armas.fragmentos[chave] >= (armas.possuidas[chave]?.reforco ?? 0) + 1 ? continuar : null;
        }
        return null;
      },
    };
  };
  recriar();
  const origem = { closest: () => ({ querySelector: () => opcoes }) };
  const ctx = { save, origem, render: recriar, salvar: () => { salvos++; }, mostrarToast: () => assert.fail('já há aviso inline') };
  // Cliques intencionais em sequência: avança o relógio além da trava de
  // duplo clique (800 ms) entre um toque e outro.
  Date.now = () => agoraGlobal;
  const tocar = chaveAcao => { agoraGlobal += 1000; return tratarCliqueReliquias({ [chaveAcao]: 'Sementil' }, ctx); };
  return { tocar, armas, chave, get estado() { return { foco, salvos, open: opcoes.open, aviso: opcoes.aviso }; } };
}

test('forjar e reforçar preservam Mais opções, sem mudar custos, com foco no aviso se não puder continuar', () => {
  const f = fixture(12);
  assert.equal(f.tocar('relCriarArma'), true);
  assert.equal(f.armas.fragmentos[f.chave], 2);
  assert.equal(f.estado.open, true);
  assert.equal(f.estado.foco, 'aviso');
  assert.equal(f.estado.aviso.hidden, false);
  assert.match(f.estado.aviso.textContent, /Arma Única forjada/);
  assert.equal(f.tocar('relRefArma'), true);
  assert.equal(f.armas.fragmentos[f.chave], 1);
  assert.equal(f.armas.possuidas[f.chave].reforco, 1);
  assert.equal(f.estado.open, true);
  assert.equal(f.estado.foco, 'aviso');
  assert.match(f.estado.aviso.textContent, /reforçada para \+1/);
  assert.equal(f.estado.salvos, 2);
});

test('reforço permite seguir com foco na ação quando ela continua habilitada', () => {
  const f = fixture(20);
  f.tocar('relCriarArma');
  f.tocar('relRefArma');
  assert.equal(f.estado.open, true);
  assert.equal(f.estado.foco, 'reforco');
  assert.match(f.estado.aviso.textContent, /reforçada para \+1/);
  assert.equal(f.armas.fragmentos[f.chave], 9);
});
