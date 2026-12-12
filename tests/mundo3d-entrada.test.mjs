import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { grafoModulos } from '../scripts/modulepreload-grafo.mjs';

const pasta = new URL('../confusion/web/teste-quarteirao/', import.meta.url);
const html = readFileSync(new URL('regiao1.html', pasta), 'utf8');

test('mundo3d não entra no preload da página nem no gerador', () => {
  assert.doesNotMatch(html, /<link[^>]+mundo3d/);
  assert.ok(!grafoModulos().some(m => m.url.includes('mundo3d')));
});

test('a entrada da Região 1 carrega um único modo e aguarda paisagem', async () => {
  const inicio = html.slice(html.indexOf('async function iniciarJogoEmPaisagem'), html.indexOf('const atualizarGiro ='));
  for (const search of ['', '?visual=mapa3d', '?visual=mundo3d-extra', '?x=1&visual=mundo3d']) {
    const pedidos = [];
    let retrato = true;
    const abrir = runInNewContext('let jogoIniciado = false; ' + inicio + ' iniciarJogoEmPaisagem;', {
      URLSearchParams, location: { search }, emRetratoMobile: () => retrato,
      carregarModulo: src => pedidos.push(src.split('?')[0]),
    });
    await abrir();
    assert.deepEqual(pedidos, []);
    retrato = false;
    await abrir();
    await abrir();
    assert.deepEqual(pedidos, search === '?x=1&visual=mundo3d'
      ? ['./mundo3d/inicio.js'] : ['./regiao1.js', './regiao1-tela-cheia.js']);
  }
});

test('o ping de acesso do mundo isolado não lê os saves nem monitora a conta', () => {
  const chaves = [];
  let timers = 0;
  runInNewContext(readFileSync(new URL('lab-ping.js', pasta), 'utf8'), {
    URLSearchParams, window: { location: { search: '?visual=mundo3d' } },
    localStorage: { getItem(k) { chaves.push(k); return 'teste'; } },
    fetch: async () => ({}), setInterval() { timers++; },
  });
  assert.deepEqual(chaves, ['cw-jogador-id']);
  assert.equal(timers, 0);
});
