import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { temIdleArenaF1 } from './regiao1-idles-cap1-r2.js';
import { arteVisualInicial, shinyInicialComArtePropria, elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';
import { inimigosAnimadosDaArena } from './arena-teste-inimigos.js';

const substitutoR1 = { Brasinha: 'Cobrabúfalo', Gotalume: 'Tatuveludo' };
const formaDoEncontro = (especie) => ({ especie: substitutoR1[especie] ?? especie });

const moduloArena = readFileSync(new URL('./arena-teste.js', import.meta.url), 'utf8')
  .replace(/^import .*;$/gm, '');

function prepararArena(busca = '?onirico=Brasinha&testeLocal=1') {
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
  const marcasBrilhante = [];
  runInNewContext(moduloArena, {
    marcarBrilhante: (el, especie, ativo) => { marcasBrilhante.push({ el, especie, ativo }); },
    document: documento, location: { search: busca },
    URLSearchParams, Option: function(text, value) { this.value = value; },
    criarTelaBatalha: () => tela, entradasCodex: () => [],
    entradasCodexComEvolucoes: () => [
      { nome: 'Brasinha', elemento: 'fogo' },
      { nome: 'Gotalume', elemento: 'agua', arte: 'gotalume.webp' },
      { nome: 'Tatuveludo', elemento: 'terra' },
      { nome: 'Saligarra', formas: [{ nome: 'Salinho', indice: 0 }, { nome: 'Saligarra', indice: 1 }] },
      { nome: 'Nebulimperatriz', formaOrigem: 5, elemento: 'fada' },
    ],
    temIdleArenaF1, formaDoEncontro, arteVisualInicial, shinyInicialComArtePropria, inimigosAnimadosDaArena,
    resolverAnimacaoArena: () => null, formaEfetiva: () => 1, NOME_ELEMENTO: { fogo: 'Fogo', agua: 'Água', fantasma: 'Fantasma' }, elementoDaRoupaInicial,
  });
  documento.querySelector('#iniciar').click();
  const pressionar = (key, defaultPrevented = false) => {
    let interceptado = false;
    ouvintes.keydown({ key, defaultPrevented, preventDefault() { interceptado = true; } });
    return interceptado;
  };
  return {
    pressionar,
    configuracao: () => opcoes,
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
    marcaPrevia: () => marcasBrilhante.at(-1),
    spritePrevia: () => documento.querySelector('#sprite').src,
    nota: () => documento.querySelector('#nota').textContent,
    trocarVisualInicial(valor) {
      const campo = documento.querySelector('#visual-inicial');
      campo.value = valor;
      campo.change();
    },
    alternarBrilhante(checked) {
      const campo = documento.querySelector('#brilhante');
      campo.checked = checked;
      campo.change();
    },
    iniciarDeNovo: () => { ativa = false; documento.querySelector('#iniciar').click(); return opcoes; },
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

test('Arena abre Salinho F1 isolado contra quatro inimigos animados', () => {
  const a = prepararArena('?onirico=Salinho').configuracao();
  assert.equal(a.aliados[0].especie, 'Salinho');
  assert.equal(a.aliados[0].formaFase, 1);
  assert.equal(a.arenaDeTeste, true);
  assert.equal(a.save, undefined);
  const ini = prepararArena('?onirico=Tatuveludo').configuracao().inimigos;
  assert.equal(ini.length, 4);
  // Iniciais com roupa e sem a troca de espécie da Região 1 (Cobrabúfalo/Tatuveludo).
  assert.deepEqual(Array.from(ini, ([especie, , , op]) => `${especie}:${op?.visualInicial || '-'}`),
    ['Brasinha:gratis', 'Gotalume:gratis', 'Brasinha:shiny', 'Gotalume:shiny']);
  assert.ok(Array.from(ini).every(([, , , op]) => op?.especieFixa === true));
});

test('Arena não repete o visual do aliado e completa com o Sementil de Outono (idle no próprio site), nunca o Peninha', () => {
  assert.deepEqual(inimigosAnimadosDaArena('Brasinha', 'shiny').map(([e, , , op]) => `${e}:${op?.visualInicial || '-'}`),
    ['Brasinha:gratis', 'Gotalume:gratis', 'Gotalume:shiny', 'Sementil:gratis']);
  assert.deepEqual(inimigosAnimadosDaArena('Gotalume', 'shiny').map(([e, , , op]) => `${e}:${op?.visualInicial || '-'}`),
    ['Brasinha:gratis', 'Gotalume:gratis', 'Brasinha:shiny', 'Sementil:gratis']);
  for (const [esp, vis] of [['Brasinha', 'gratis'], ['Gotalume', 'gratis'], ['Brasinha', 'shiny'], ['Gotalume', 'shiny'], ['Sementil', 'gratis']]) {
    const lista = inimigosAnimadosDaArena(esp, vis);
    assert.equal(lista.length, 4);
    assert.ok(lista.every(([e, , , op]) => op?.especieFixa === true && op?.visualInicial), `${esp} ${vis}`);
  }
});

test('Arena: a nota do seletor mostra o elemento da roupa do inicial, não o natural', () => {
  const arena = prepararArena('?onirico=Gotalume');
  assert.equal(arena.nota(), 'Água');
  arena.alternarBrilhante(true);
  assert.equal(arena.nota(), 'Fantasma');
  arena.alternarBrilhante(false);
  arena.trocarVisualInicial('gratis');
  assert.equal(arena.nota(), 'Fogo');
  arena.trocarVisualInicial('normal');
  assert.equal(arena.nota(), 'Água');
});

test('Arena permite escolher somente a Nebulimperatriz Brilhante sem sortear inimigos', () => {
  const neb = prepararArena('?onirico=Nebulimperatriz&shiny=1').configuracao();
  assert.equal(neb.aliados[0].brilhante, true);
  assert.equal(neb.aliados[0].formaFase, 5);
  assert.equal(neb.semShiny, true);
  const outra = prepararArena('?onirico=Salinho&shiny=1').configuracao();
  assert.notEqual(outra.aliados[0].brilhante, true);
});

test('Arena: prévia do sprite acompanha o Brilhante marcado (cor shiny antes da batalha)', () => {
  const arena = prepararArena('?onirico=Nebulimperatriz&shiny=1');
  assert.equal(arena.marcaPrevia().especie, 'Nebulimperatriz');
  assert.equal(arena.marcaPrevia().ativo, true);
  arena.alternarBrilhante(false);
  assert.equal(arena.marcaPrevia().ativo, false);
  arena.alternarBrilhante(true);
  assert.equal(arena.marcaPrevia().ativo, true);
  // Espécie sem opção Brilhante nunca marca a prévia, mesmo com shiny=1.
  const outra = prepararArena('?onirico=Salinho&shiny=1');
  assert.equal(outra.marcaPrevia().ativo, false);
});

test('Arena: prévia do inicial acompanha o visual escolhido e o shiny com arte própria', () => {
  const arena = prepararArena('?onirico=Brasinha');
  assert.match(arena.spritePrevia(), /brasinha-normal\.webp$/);
  arena.trocarVisualInicial('gratis');
  assert.match(arena.spritePrevia(), /brasinha-gratis\.webp$/);
  // Guarda-roupa: no inicial, Brilhante é a roupa Shiny (arte própria, sem filtro por cima).
  arena.alternarBrilhante(true);
  assert.match(arena.spritePrevia(), /brasinha-shiny\.webp$/);
  assert.equal(arena.marcaPrevia().ativo, false);
  arena.trocarVisualInicial('gratis');
  assert.match(arena.spritePrevia(), /brasinha-gratis\.webp$/);
  arena.trocarVisualInicial('shiny');
  assert.match(arena.spritePrevia(), /brasinha-shiny\.webp$/);
  arena.alternarBrilhante(false);
  assert.match(arena.spritePrevia(), /brasinha-normal\.webp$/);
});

test('Arena: Gotalume com Brilhante marcado luta com a roupa Shiny (Fantasma), não a azul de Água', () => {
  // Pelo link (?shiny=1) e pela caixa marcada depois, com o visual ainda em Normal.
  for (const arena of [prepararArena('?onirico=Gotalume&shiny=1'), (() => {
    const a = prepararArena('?onirico=Gotalume'); a.alternarBrilhante(true); return a; })()]) {
    assert.match(arena.spritePrevia(), /gotalume.*shiny/i);
    const cfg = arena.iniciarDeNovo();
    assert.equal(cfg.aliados[0].visualInicial, 'shiny');
    assert.ok(!Array.from(cfg.inimigos).some(([e, , , op]) => e === 'Gotalume' && op?.visualInicial === 'shiny'));
  }
});
