// A lista <link rel="modulepreload"> de regiao1.html não pode pedir módulo que a página já não usa
// (seria download à toa ou 404). Módulo novo fora da lista só deixa de ser adiantado, então não falha aqui.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { RAIZ, HTML, PASTA, INICIO, FIM, grafoModulos } from '../scripts/modulepreload-grafo.mjs';

const html = readFileSync(join(RAIZ, HTML), 'utf8');

test('regiao1.html tem o bloco de modulepreload logo depois do importmap', () => {
  const i = html.indexOf(INICIO);
  assert.ok(i > 0 && html.indexOf(FIM) > i, 'rode: node scripts/gerar-modulepreload.mjs');
  assert.ok(html.indexOf('<script type="importmap">') < i, 'o importmap precisa vir antes dos modulepreload');
});

test('cada modulepreload aponta para um módulo existente e usado pela página', () => {
  const bloco = html.slice(html.indexOf(INICIO), html.indexOf(FIM));
  const listados = [...bloco.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]);
  assert.ok(listados.length > 50);
  assert.equal(new Set(listados).size, listados.length, 'URL repetida na lista');
  const usados = new Set(grafoModulos().map(m => m.url));
  for (const url of listados) {
    assert.ok(existsSync(join(RAIZ, posix.join(PASTA, url.split('?')[0]))), `arquivo não existe: ${url}`);
    assert.ok(usados.has(url), `módulo fora do grafo (ou com outro ?v=): ${url}. Rode: node scripts/gerar-modulepreload.mjs`);
  }
});

test('o mesmo módulo não é importado com dois ?v= diferentes (baixaria duas vezes)', () => {
  const porArquivo = new Map();
  for (const m of grafoModulos()) {
    const arq = m.url.split('?')[0];
    porArquivo.set(arq, [...(porArquivo.get(arq) || []), m.url]);
  }
  // regiao1-poses.js é importado com e sem ?v= por dois overlays revisados da Lab, que não podem mudar aqui.
  const duplicados = [...porArquivo].filter(([arq, urls]) => urls.length > 1 && arq !== './regiao1-poses.js');
  assert.deepEqual(duplicados, []);
});

test('o importmap vem antes de qualquer <script type="module"> (Chrome < 133 ignora importmap tardio e o jogo não abre)', () => {
  const im = html.indexOf('<script type="importmap">');
  const primeiroModulo = html.search(/<script[^>]*type="module"/);
  assert.ok(im > 0, 'regiao1.html sem importmap');
  assert.ok(primeiroModulo < 0 || im < primeiroModulo, 'há <script type="module"> antes do importmap');
});
