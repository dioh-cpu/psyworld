import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolverAnimacaoArena, resolverAnimacaoOnirico } from './regiao1-poses.js';

const APROVADOS = [
  ['Hortinha', 'hortinha', ['idle']],
  ['Mentinho', 'mentinho', ['idle', 'andar']],
  ['Manguito', 'manguito', ['idle', 'andar']],
  ['Musguito', 'musguito', ['andar']],
];

test('lote Flow toca apenas na lateral da forma base, sem duplicar o vídeo espelhado', () => {
  for (const [especie, slug, acoes] of APROVADOS) {
    for (const acao of acoes) {
      const dir = resolverAnimacaoArena(especie, acao, 'direita', 1);
      assert.equal(dir?.url, `../../../assets/confusion/animacoes/${slug}/${acao}-direita.webm`);
      assert.equal(dir.espelhar, false);
      assert.equal(dir.exigirAlfa, true);
      assert.equal(dir.fallbackSimetrico, null);
      assert.deepEqual(resolverAnimacaoArena(especie, acao, 'esquerda', 1), { ...dir, espelhar: true });
      for (const forma of [null, 2, 3]) assert.equal(resolverAnimacaoArena(especie, acao, 'direita', forma), null);
      assert.equal(resolverAnimacaoArena(especie, acao, 'frente', 1), null);
      assert.equal(resolverAnimacaoArena(especie, acao, 'costas', 1), null);
      assert.equal(resolverAnimacaoOnirico(especie, acao, 'direita', 1), null);
    }
  }
});

test('ações, evoluções e clipes não aprovados não geram URLs nem herdam a primeira forma', () => {
  assert.equal(resolverAnimacaoArena('Hortinha', 'andar', 'direita', 1), null);
  assert.equal(resolverAnimacaoArena('Musguito', 'idle', 'direita', 1), null);
  assert.equal(resolverAnimacaoArena('Musguito', 'idle', 'esquerda', 1), null);
  assert.equal(resolverAnimacaoArena('Hortinha', 'escala', 'direita', 1), null);
  for (const nome of ['Hortigão', 'Hortigardo', 'Mentauro', 'Mentaurão', 'Mangroé', 'Mangroveu']) {
    for (const acao of ['idle', 'andar']) {
      for (const forma of [1, 2, 3]) assert.equal(resolverAnimacaoArena(nome, acao, 'direita', forma), null);
    }
  }
});

test('cada URL cadastrada aponta a WebM real, com orçamento de 768 KiB por loop', () => {
  for (const [especie, , acoes] of APROVADOS) {
    for (const acao of acoes) {
      const { url } = resolverAnimacaoArena(especie, acao, 'direita', 1);
      const bytes = readFileSync(new URL(url, import.meta.url));
      assert.equal(bytes.subarray(0, 4).toString('hex'), '1a45dfa3', url);
      assert.ok(bytes.length > 1024 && bytes.length <= 768 * 1024, url);
    }
  }
});
