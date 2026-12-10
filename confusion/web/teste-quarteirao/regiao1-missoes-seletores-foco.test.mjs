import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tratarCliqueMissoes } from './regiao1-missoes-ui.js';

test('filtro e capítulo de missões devolvem foco ao mesmo seletor após remontar a tela', () => {
  const documentoAnterior = globalThis.document;
  const focos = [];
  const estado = { filtro:'todas', selId:'missao-antiga' };
  let capitulo = 1, montagens = 0;
  const mapa = {
    '#modal-exp [data-mis-filtro]': ['todas','disponiveis'],
    '#modal-exp [data-mis-cap]': ['1','2'],
  };
  globalThis.document = {
    querySelectorAll(seletor) {
      const montagem = montagens;
      return mapa[seletor].map(valor => ({
        getAttribute() { return valor; },
        focus(op) { focos.push([seletor, valor, montagem, op]); },
      }));
    },
  };
  try {
    const ctx = { st:estado, setCapParalela(n) { capitulo = n; }, render() { montagens++; } };
    assert.equal(tratarCliqueMissoes({ misFiltro:'disponiveis' }, ctx), true);
    assert.deepEqual(estado, { filtro:'disponiveis', selId:null });
    assert.equal(tratarCliqueMissoes({ misCap:'2' }, ctx), true);
    assert.equal(capitulo, 2);
    assert.deepEqual(focos, [
      ['#modal-exp [data-mis-filtro]', 'disponiveis', 1, { preventScroll:true }],
      ['#modal-exp [data-mis-cap]', '2', 2, { preventScroll:true }],
    ]);
  } finally {
    if (documentoAnterior === undefined) delete globalThis.document;
    else globalThis.document = documentoAnterior;
  }
});

test('Escape do guia de Missões aciona apenas o fechar visível quando o Refúgio está em primeiro plano', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const marca = "window.addEventListener('keydown', (e) => {\n    if (e.key !== 'Escape' || painel !== 'descanso'";
  const inicio = fonte.indexOf(marca);
  assert.notEqual(inicio, -1);
  const corpo = fonte.slice(inicio + "window.addEventListener('keydown', (e) => {".length, fonte.indexOf('  }, true);', inicio));
  const tecla = new Function('e', 'painel', 'modal', 'descPop', 'refugioEmPrimeiroPlano', 'tela', 'document', '$', 'alternarHudRefugio', corpo);

  for (const [mudanca, esperado] of [
    [{}, ['prevent', 'stop', 'fechar']],
    [{ key: 'Tab' }, []],
    [{ defaultPrevented: true }, []],
    [{ emPrimeiroPlano: false }, []],
    [{ arena: true }, []],
    [{ porCima: true }, []],
    [{ visivel: false }, []],
    [{ painel: 'torres' }, []],
    [{ aberto: false }, []],
    [{ hudOculto: true }, ['prevent', 'stop', 'mostrar HUD']],
  ]) {
    const opcoes = { key: 'Escape', painel: 'descanso', aberto: true, emPrimeiroPlano: true, visivel: true, ...mudanca };
    const eventos = [];
    tecla({
      key: opcoes.key, defaultPrevented: opcoes.defaultPrevented,
      preventDefault: () => eventos.push('prevent'),
      stopPropagation: () => eventos.push('stop'),
    }, opcoes.painel, {
      classList: { contains: (classe) => classe === 'aberto' ? opcoes.aberto : Boolean(opcoes.hudOculto) },
    }, 'missoes', () => opcoes.emPrimeiroPlano, { aberta: () => opcoes.arena },
    { querySelector(seletor) {
      assert.equal(seletor, 'dialog[open], #res-batalha-overlay');
      return opcoes.porCima;
    } }, (seletor) => {
      assert.equal(seletor, '.ref-guia-missoes [data-desc-pop=""]');
      return { getClientRects: () => opcoes.visivel ? [{}] : [], click: () => eventos.push('fechar') };
    }, () => eventos.push('mostrar HUD'));
    assert.deepEqual(eventos, esperado, JSON.stringify(mudanca));
  }
});

test('Entendi nas Secundárias leva ao filtro Disponíveis sem mudar a seleção', () => {
  const anterior = globalThis.document;
  try {
    const eventos = [];
    const save = { idle:{ campanhaMini:{ tutorialSecundariasPendente:true } } };
    const st = { filtro:'todas' };
    globalThis.document = { querySelectorAll(seletor) {
      assert.equal(seletor, '#modal-exp [data-mis-filtro]');
      return [{ getAttribute:() => 'disponiveis', focus:() => eventos.push('disponiveis') }];
    } };
    assert.equal(tratarCliqueMissoes({ misGuiaSecundariasOk:'1' }, {
      save, st, salvar:() => eventos.push('salvar'), render:() => eventos.push('render'),
    }), true);
    assert.equal(save.idle.campanhaMini.tutorialSecundariasPendente, false);
    assert.equal(st.filtro, 'todas');
    assert.deepEqual(eventos, ['salvar','render','disponiveis']);
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});

test('voltar de Missões abertas pelo Guia restaura o popover e o atalho que a abriu', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(fonte, /painel === 'descanso' && descPop === 'missoes' && p === 'missoes' && origem === 'descanso' &&\s+\['0', '1', '2'\].includes\(voltarGuiaMissoes\)/);
  assert.match(fonte, /abrir\('missoes', Number\(d.descMissoes\), 'descanso', \{ voltarGuiaMissoes: d.descMissoes \}\)/);
  assert.match(fonte, /descPop = ant.voltarGuiaMissoes != null \? 'missoes' : null;/);
  const escVoltar = fonte.match(/const voltaGuiaMissoes = ([^;]+);/)?.[1];
  assert.ok(escVoltar);
  const voltar = new Function('painel','origem','refugioEmPrimeiroPlano','tela','document','return Boolean(' + escVoltar + ');');
  const retornar = fonte.match(/else if \(ant.voltarGuiaMissoes != null\) \{([\s\S]*?)\n        \}/)?.[1];
  assert.ok(retornar);
  for (const aba of ['0','1','2']) {
    const ant = { voltarGuiaMissoes: aba };
    for (const [topo, arena, sobreposto, esperado] of [[true,false,false,true],[false,false,false,false],[true,true,false,false],[true,false,true,false]]) {
      assert.equal(voltar('missoes', ant, () => topo, { aberta: () => arena }, { querySelector: () => sobreposto }), esperado);
    }
    let focou = false;
    new Function('modal','ant', retornar)({ querySelector(sel) {
      assert.equal(sel, `.ref-guia-missoes [data-desc-missoes="${aba}"]`);
      return { focus(op) { assert.equal(op.preventScroll, true); focou = true; } };
    } }, ant);
    assert.ok(focou);
  }
});
