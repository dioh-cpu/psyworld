import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const moduloArena = readFileSync(new URL('./arena-teste.js', import.meta.url), 'utf8')
  .replace(/^import .*;$/gm, '');

function prepararArena() {
  const campos = new Map();
  const ouvintes = {};
  let dialogoAberto = false;
  let ativa = false;
  let fechamentos = 0;
  let foco;
  let opcoes;
  let botaoTroca;
  const tela = {
    ativa: () => ativa,
    abrir: (op) => { opcoes = op; ativa = true; },
    fechar: (venceu) => { fechamentos++; ativa = false; opcoes.onFim(venceu); },
  };
  const documento = {
    addEventListener: (tipo, fn) => { ouvintes[tipo] = fn; },
    querySelector(seletor) {
      if (seletor === '#tela-batalha dialog[open]') return dialogoAberto ? {} : null;
      if (seletor === '[data-trocar-onirico]') return botaoTroca;
      if (!campos.has(seletor)) campos.set(seletor, {
        value: '', textContent: '', inert: false,
        addEventListener(tipo, fn) { this[tipo] = fn; },
        replaceChildren(...opcoes) { this.value = opcoes[0]?.value || ''; },
        focus() { foco = seletor; },
        removeAttribute() {},
      });
      return campos.get(seletor);
    },
  };
  botaoTroca = documento.querySelector('#botao-troca');
  runInNewContext(moduloArena, {
    document: documento, location: { search: '?onirico=Brasinha&testeLocal=1' },
    URLSearchParams, Option: function(text, value) { this.value = value; },
    criarTelaBatalha: () => tela, entradasCodex: () => [],
    entradasCodexComEvolucoes: () => [{ nome: 'Brasinha', elemento: 'fogo' }],
    resolverAnimacaoArena: () => null, formaEfetiva: () => 1, NOME_ELEMENTO: { fogo: 'Fogo' },
  });
  documento.querySelector('#iniciar').click();
  const pressionar = (key, defaultPrevented = false) => {
    let interceptado = false;
    ouvintes.keydown({ key, defaultPrevented, preventDefault() { interceptado = true; } });
    return interceptado;
  };
  return {
    pressionar,
    buscar(valor) {
      const campo = documento.querySelector('#busca');
      campo.value = valor;
      campo.input();
      return {
        seletorDesativado: documento.querySelector('#onirico').disabled,
        inicioDesativado: documento.querySelector('#iniciar').disabled,
      };
    },
    abrirFicha: () => { dialogoAberto = true; },
    fecharFichaNativa: () => { dialogoAberto = false; },
    trocaPorBotao: () => opcoes.onBotao({ trocarOnirico: '1' }, {}),
    obter: () => ({ ativa, fechamentos, foco, menuInerte: documento.querySelector('main').inert }),
  };
}

test('Arena de Teste deixa o Escape da ficha para o dialog; o próximo Escape volta ao seletor', () => {
  const arena = prepararArena();
  arena.abrirFicha();
  assert.equal(arena.pressionar('Escape'), false);
  assert.deepEqual(arena.obter(), { ativa: true, fechamentos: 0, foco: '#botao-troca', menuInerte: true });
  arena.fecharFichaNativa();
  assert.equal(arena.pressionar('Escape'), true);
  assert.deepEqual(arena.obter(), { ativa: false, fechamentos: 1, foco: '#busca', menuInerte: false });
  assert.equal(arena.pressionar('Escape'), false);
});

test('Arena não intercepta evento já tratado; Selecionar outros ainda retorna ao seletor', () => {
  const arena = prepararArena();
  assert.equal(arena.pressionar('Escape', true), false);
  assert.equal(arena.pressionar('Enter'), false);
  assert.equal(arena.trocaPorBotao(), true);
  assert.deepEqual(arena.obter(), { ativa: false, fechamentos: 1, foco: '#busca', menuInerte: false });
});

test('Arena deixa a seleção fora da navegação ao não encontrar nenhum Onírico', () => {
  const arena = prepararArena();
  arena.trocaPorBotao();
  assert.deepEqual(arena.buscar('sem correspondência'), { seletorDesativado: true, inicioDesativado: true });
  assert.deepEqual(arena.buscar('brasinha'), { seletorDesativado: false, inicioDesativado: false });
});
