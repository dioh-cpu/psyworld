import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { incubarOvo, estadoIncubadora } from './regiao1-incubadora-regras.js';
import { acaoOvoSelecionadoMochila, indiceOvoSelecionadoMochila } from './regiao1-mochila-ovo-fila.js';

test('o atalho anuncia corretamente eclosão imediata, incubação normal e falta de vaga', () => {
  const ovo = { especie: 'Sementil' };
  assert.equal(acaoOvoSelecionadoMochila(null, 1).habilitado, false);
  assert.deepEqual(acaoOvoSelecionadoMochila({ ...ovo, origem: 'banner-semanal' }, 0), {
    rotulo: 'Chocar ovo selecionado agora',
    descricao: 'O ovo selecionado choca na hora e não ocupa vaga na Incubadora.',
    habilitado: true,
  });
  assert.equal(acaoOvoSelecionadoMochila({ ...ovo, evento: 'sazonal' }, 0).habilitado, true);
  assert.equal(acaoOvoSelecionadoMochila({ ...ovo, origem: 'passe-tema' }, 0).rotulo, 'Chocar ovo selecionado agora');
  const normal = acaoOvoSelecionadoMochila(ovo, 1);
  assert.equal(normal.rotulo, 'Incubar ovo selecionado');
  assert.equal(normal.habilitado, true);
  const lotada = acaoOvoSelecionadoMochila(ovo, 0);
  assert.equal(lotada.habilitado, false);
  assert.match(lotada.descricao, /Incubadora cheia/);
});

test('identidade do ovo, e não índice, conserva seleção ao redesenhar', () => {
  const gemeo1 = { especie: 'Sementil' }, gemeo2 = { especie: 'Sementil' };
  assert.equal(indiceOvoSelecionadoMochila([gemeo1, gemeo2], gemeo2), 1);
  assert.equal(indiceOvoSelecionadoMochila([gemeo2], gemeo2), 0);
  assert.equal(indiceOvoSelecionadoMochila([gemeo1], gemeo2), -1);
});

test('fila real da Mochila consome rótulo e estado derivados, sem reordenar a ação', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(tela, /acaoOvoSelecionadoMochila\(idle\.mochila\.ovos\[idxSelecionado\], inc\.livres\)/);
  assert.match(tela, /aria-describedby="mochila-proximo-ovo-info"[^\n]*escMochila\(acaoFila\.rotulo\)/);
  assert.match(tela, /incubarOvoSelecionadoMochila\(save, idx\)/);
  assert.doesNotMatch(tela, /incubarOvoSelecionadoMochila\(save, 0\)/);
  assert.match(tela, /idxSelecionado \? ' ativo' : ''/);
});

test('a grade usa clique delegado e troca só a seleção anterior', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const grade = tela.slice(tela.indexOf('  let saveOvosMochilaRenderizados;'), tela.indexOf('  function abrirMochila('));
  assert.match(grade, /mochila-ovos'\)\?\.addEventListener\('click',/);
  assert.match(grade, /evento\.target\?\.closest\?\.\('button\.mv1-slot\[data-ovo-idx\]'\)/);
  assert.match(grade, /ovosEl\.querySelector\('\.mv1-slot\.ativo'\)/);
  assert.doesNotMatch(grade, /ovosEl\.querySelectorAll|btn\.onclick/);
});

test('eclosão imediata restaura foco na grade ou atalho da fila, mesmo após revelação', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const trecho = tela.slice(tela.indexOf('  function incubarOvoSelecionadoMochila('), tela.indexOf('  function renderOvosMochila('));
  assert.match(trecho, /activeElement\?\.matches\('\[data-chocar-agora\]'\)/);
  assert.match(trecho, /Math\.min\(idx, idle\.mochila\.ovos\.length - 1\)/);
  assert.match(trecho, /#btn-chocar-ovo:not\(:disabled\)'\)[\s\S]*btn-mochila-ovos'\)\)\?\.focus/);
  assert.match(trecho, /\.then\(voltarAosOvos\);\s*\} else \{\s*voltarAosOvos\(\);/);
});

test('repintura após eclosão programada preserva foco do card e da fila, sem movê-lo de outra tela', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const trecho = tela.slice(tela.indexOf('  function renderOvosMochila('), tela.indexOf('  function abrirMochila('));
  assert.ok(trecho.includes('const focoNaGrade = ovosEl.contains(ativo)'));
  assert.ok(trecho.includes("const focoNoCard = focoNaGrade && ativo.matches('button.mv1-slot[data-ovo-idx]')"));
  assert.ok(trecho.includes("const focoNaFila = focoNaGrade && ativo.id === 'btn-chocar-ovo'"));
  assert.ok(trecho.includes('if (focoNoCard || focoNaFila)'));
  assert.ok(trecho.includes("?.focus({ preventScroll: true })"));
});

test('a seleção do ovo é exposta no primeiro render, ao trocar e ao sair da tela', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  const render = tela.slice(tela.indexOf('  function renderOvosMochila('), tela.indexOf('  function abrirMochila('));
  assert.ok(render.includes('aria-pressed="${idx === idxSelecionado}"'));
  const clique = tela.slice(tela.indexOf('  let saveOvosMochilaRenderizados;'), tela.indexOf('  function incubarOvoSelecionadoMochila('));
  assert.ok(clique.includes("ativo?.setAttribute('aria-pressed', 'false')"));
  assert.ok(clique.includes("btn.setAttribute('aria-pressed', 'true')"));
  const limpar = tela.slice(tela.indexOf('  function limparSelecaoOvoMochila('), tela.indexOf('  function selecionarAbaOvos('));
  assert.ok(limpar.includes("ativo?.setAttribute('aria-pressed', 'false')"));
  assert.match(tela, /function selecionarAbaOvos[^\n]+\n\s+limparSelecaoOvoMochila\(\)/);
  assert.match(tela, /mochilaCat !== 'ovos'\) limparSelecaoOvoMochila\(\)/);
});

test('seleção após mudança de posição incuba apenas o ovo escolhido; repetir não usa o seguinte', () => {
  const save = criarEstadoInicial(), idle = garantirEstadoIdle(save);
  const normal = { especie:'Sementil', tier:1, origem:'reproducao' };
  const gemeo = { ...normal };
  const banner = { especie:'Vaelirion', tier:5, origem:'banner-permanente' };
  idle.mochila.ovos = [normal, gemeo, banner];
  idle.mochila.ovos.unshift({ especie:'Brasinha', tier:1, origem:'reproducao' });
  const idx = indiceOvoSelecionadoMochila(idle.mochila.ovos, gemeo);
  assert.equal(idx, 2);
  const r = incubarOvo(save, idx, 5000, () => .9);
  assert.equal(r.incubado.ovo, gemeo);
  assert.equal(indiceOvoSelecionadoMochila(idle.mochila.ovos, gemeo),-1);
  assert.equal(idle.mochila.ovos[1],normal);
  const antes = estadoIncubadora(save,5000).chocando.length;
  const rBanner = incubarOvo(save,indiceOvoSelecionadoMochila(idle.mochila.ovos,banner),5000,()=>.9);
  assert.equal(rBanner.naHora,true);
  assert.equal(estadoIncubadora(save,5000).chocando.length,antes);
  assert.equal(idle.mochila.ovos[1],normal);
});
