import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const ler = nome => readFileSync(new URL(nome, import.meta.url), 'utf8');

test('a ordem de navegação da visita começa em Voltar e segue aos postos, sem trocar as camadas do cenário', () => {
  const js = ler('./regiao1-fazenda-visita.js');
  assert.match(js, /volta\.autofocus = true/);
  assert.match(js, /dialog\.append\(cab,cena,detalhes\)/);
  assert.match(ler('./regiao1-mochila-arte.css'), /\.cw-fv-cab\{[^}]*z-index:1/);
  assert.match(js, /origem\.focus\(\{preventScroll:true\}\)/);
});

test('abrir outro posto usa a atualização mais recente da visita, mesmo sem detalhe aberto', () => {
  const js = ler('./regiao1-fazenda-visita.js');
  const corpo = js.slice(js.indexOf('const textoPosto ='), js.indexOf('export function abrirVisitaFazenda'))
    .replace('export function', 'function');
  const { atualizarPostoVisitaFazenda, textoAtualDoPosto } = runInNewContext(
    `${corpo}
({ atualizarPostoVisitaFazenda, textoAtualDoPosto })`, { POS_POSTOS: { cur:[], api:[] } },
  );
  const dialog = { open: true, querySelector() { return null; } };
  const curral = { loc:'cur', nome:'Curral', material:'Leite', nivel:1, qtd:0 };
  const apiario = { loc:'api', nome:'Apiário', material:'Mel', nivel:1, qtd:3 };
  assert.equal(textoAtualDoPosto(dialog, curral), 'Curral · Nv.1 · 0 leite para coletar');
  atualizarPostoVisitaFazenda(dialog, {cur:{qtd:7}}, {cur:{nivel:2}, api:{nivel:1}});
  assert.equal(textoAtualDoPosto(dialog, apiario), 'Apiário · Nv.1 · 0 mel para coletar');
  assert.equal(textoAtualDoPosto(dialog, curral), 'Curral · Nv.2 · 7 leite para coletar');
});

test('Onírico brilhante sem arte própria recebe o filtro na visita à Fazenda', () => {
  const exp = ler('./regiao1-expansao.js');
  const dados = exp.slice(exp.indexOf('function dadosVisitaFazenda'), exp.indexOf('const resumosFazenda'));
  assert.match(dados, /brilhante:m\.brilhante === true \|\| m\.shiny === true/);
  assert.match(dados, /artePropriaShiny:shinyInicialComArtePropria\(m\)/);
  const vis = ler('./regiao1-fazenda-visita.js');
  assert.match(vis, /import \{ ehBrilhante, marcarBrilhante, marcarPalcoBrilhante \} from '\.\/regiao1-brilhante\.js'/);
  assert.match(vis, /if \(ehBrilhante\(m\) && !m\.artePropriaShiny\) \{ marcarBrilhante\(img, m\.especie\); marcarPalcoBrilhante\(sprite, m\.especie\); \}/);
});

test('idle em vídeo do brilhante na visita também recebe o filtro (palco do sprite)', () => {
  const vis = ler('./regiao1-fazenda-visita.js');
  // O loop de animação troca a arte parada por um <video> filho do sprite:
  // marcar só o <img> fazia a cor shiny sumir quando o clipe começava.
  assert.match(vis, /marcarPalcoBrilhante\(sprite, m\.especie\)/);
  const bri = ler('./regiao1-brilhante.js');
  assert.match(bri, /export function marcarPalcoBrilhante/);
  assert.match(bri, /dataset\.brilhantePalco/);
});
