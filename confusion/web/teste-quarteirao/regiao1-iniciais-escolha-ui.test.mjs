import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INICIAIS, destaqueDaEscolhaInicial, habilidadesDaEscolhaInicial, prepararInicialLocal, prepararContaNova } from './regiao1-conta.js';
import { criarUnidade, EFEITOS } from './regiao1-estrategia-regras.js';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { validarNickRegiao1 } from './regiao1-nick.js';

test('as três escolhas continuam equivalentes e os destaques vêm do kit real da forma base', () => {
  assert.deepEqual(INICIAIS.map(({especie,elemento,classe,tier}) => [especie,elemento,classe,tier]), [
    ['Brasinha','Fogo','Guerreiro',4],['Gotalume','Água','Mago',4],['Sementil','Planta','Tanque',4],
  ]);
  const h = (esp) => {
    const d = destaqueDaEscolhaInicial(esp);
    const skill = criarUnidade({especie:esp,lado:'a',nivel:5}).kit.find((skill) => skill.id === d.tecnica);
    assert.ok(skill);
    assert.equal(d.nome, skill.nome);
    return skill;
  };
  const fogo = h('Brasinha'); assert.equal(fogo.alvo,'todos'); assert.ok(fogo.efeitos.some(a => a.id==='queimadura' && EFEITOS[a.id].dot));
  const agua = h('Gotalume'); assert.equal(agua.tipo,'cura'); assert.equal(agua.alvo,'aliados'); assert.ok(agua.limpa);
  const planta = h('Sementil'); assert.equal(planta.alvo,'aliados'); assert.ok(planta.escudo); assert.ok(planta.efeitos.some(a => a.id==='regeneracao'));
  assert.equal(destaqueDaEscolhaInicial('inválido'),null);
});

test('a ficha da escolha inclui as quatro habilidades reais da Mini e seus clipes', () => {
  for (const {especie} of INICIAIS) {
    const kit = habilidadesDaEscolhaInicial(especie);
    assert.equal(kit.length,4);
    for (const h of kit) {
      assert.ok(h.id && h.nome && h.tipo && h.alvo && h.recarga);
      assert.match(h.clip, /assets\/.*\.mp4$/);
    }
    assert.match(kit[3].efeitos.join(' '), /Suprema da Campanha Mini/);
  }
  const agua=habilidadesDaEscolhaInicial('Gotalume').find(h=>h.id==='veu_gelado');
  assert.equal(agua.alvo, 'Todos os aliados');
  assert.match(agua.efeitos.join(' '), /Cura base: .* do HP máximo do alvo/);
  assert.ok(agua.efeitos.includes('Remove efeitos negativos'));
});

test('validar nick guarda acentos e espaços, sem aceitar comandos, e-mail ou controle invisível', () => {
  assert.equal(validarNickRegiao1('  Ague\u0301   do Sol  '), 'Agué do Sol');
  assert.equal(validarNickRegiao1("João_D’Ávila-03."), "João_D’Ávila-03.");
  assert.equal(validarNickRegiao1(' '), '');
  assert.equal(validarNickRegiao1('a'.repeat(24)), 'a'.repeat(24));
  for (const invalido of ['a'.repeat(25), '<img>', 'j@exemplo.com', 'A\u202eB', 'A\nB', '___', null]) {
    assert.equal(validarNickRegiao1(invalido), null);
  }
});

test('nick é salvo com o inicial e não altera contas/nomes existentes ao vincular progresso', () => {
  const save = criarEstadoInicial();
  prepararInicialLocal(save, 'Brasinha', 100, '  Lume da Serra  ');
  const reaberto = desserializarEstado(serializarEstado(save));
  assert.equal(reaberto.conta.nome, 'Lume da Serra');
  assert.equal(reaberto.conta.inicial, 'Brasinha');
  assert.equal(reaberto.recompensas.diamantes, 20000);
  prepararContaNova(reaberto, { userId: 'teste-uid', inicial: 'Gotalume', nick: 'Não sobrescreva', agora: 200 });
  assert.equal(reaberto.conta.uid, 'teste-uid');
  assert.equal(reaberto.conta.nome, 'Lume da Serra');

  const padrao = criarEstadoInicial();
  prepararInicialLocal(padrao, 'Sementil', 100);
  assert.equal(desserializarEstado(serializarEstado(padrao)).conta.nome, undefined);
  padrao.conta.nome = '<img>';
  assert.equal(desserializarEstado(serializarEstado(padrao)).conta.nome, undefined);

  const contaNova = criarEstadoInicial();
  prepararContaNova(contaNova, { userId: 'novo-uid', inicial: 'Gotalume', nick: 'Névoa', agora: 100 });
  assert.equal(desserializarEstado(serializarEstado(contaNova)).conta.nome, 'Névoa');

  // N526: save antigo com bônus e sem nick ganha o nick digitado mesmo com
  // novo=false; nick explícito troca o nome, metadado não sobrescreve.
  const antiga = criarEstadoInicial();
  prepararContaNova(antiga, { userId: 'antiga-uid', inicial: 'Brasinha', agora: 100, novo: false });
  assert.equal(antiga.conta.nome, undefined);
  prepararContaNova(antiga, { userId: 'antiga-uid', inicial: 'Brasinha', nick: 'Digitado', nickExplicito: true, agora: 200, novo: false });
  assert.equal(antiga.conta.nome, 'Digitado');
  prepararContaNova(antiga, { userId: 'antiga-uid', inicial: 'Brasinha', nick: 'Metadado', agora: 300, novo: false });
  assert.equal(antiga.conta.nome, 'Digitado');
  prepararContaNova(antiga, { userId: 'antiga-uid', inicial: 'Brasinha', nick: 'Trocado', nickExplicito: true, agora: 400, novo: false });
  assert.equal(antiga.conta.nome, 'Trocado');
});


test('Tab circula pelo painel do nick sem interferir no Escape', () => {
  const fonte = readFileSync(new URL('./regiao1-conta.js', import.meta.url), 'utf8');
  const a = fonte.indexOf('    painel.onkeydown = (e) => {', fonte.indexOf('function abrirPainelNick'));
  const b = fonte.indexOf("    painel.addEventListener('close'", a);
  assert.ok(a >= 0 && b > a);
  let ativo = null, bloqueado = false;
  const controles = Array.from({ length:4 }, () => ({ focus() { ativo = this; } }));
  const painel = { open:true, querySelectorAll:() => controles };
  const documento = { get activeElement() { return ativo; } };
  new Function('painel','document',fonte.slice(a,b))(painel,documento);
  for (const [key,shiftKey,inicio,espera,prevenir] of [
    ['Tab',false,3,0,true], ['Tab',true,0,3,true],
    ['Tab',false,1,1,false], ['Escape',false,0,0,false],
  ]) {
    ativo = controles[inicio]; bloqueado = false;
    painel.onkeydown({ key, shiftKey, preventDefault:() => { bloqueado = true; } });
    assert.equal(ativo, controles[espera]);
    assert.equal(bloqueado, prevenir);
  }
});

test('prévia Shiny do Brasinha: idle do R2 e arte parada sem filtro extra', async () => {
  const { estiloPreviaIdleInicial, previaVisualInicial, urlIdleVisualInicial, IDLE_SHINY_BRASINHA_R2 } = await import('./regiao1-iniciais-visuais.js');
  const fonte = readFileSync(new URL('./regiao1-conta.js', import.meta.url), 'utf8');
  const a = fonte.indexOf('  function mostrarVisualInicial(variante) {');
  const b = fonte.indexOf('\n  function mostrarPreviaHabilidade', a);
  assert.ok(a >= 0 && b > a);
  const trecho = fonte.slice(a, b);
  // Roda a função real com DOM mínimo: com movimento reduzido a figura é
  // <img> da arte shiny; sem redução é o <video> azul enviado para o R2.
  const rodar = (reduzir) => {
    const marcados = [];
    let html = '';
    const video = { tipo: 'video' };
    const img = { tipo: 'img' };
    const cartao = {
      querySelectorAll: () => [],
      insertAdjacentHTML: (_pos, h) => { html = h; },
      querySelector: (sel) => {
        if (sel === 'video.sp') return reduzir ? null : video;
        if (sel.includes('img')) return reduzir ? img : video;
        return null;
      },
    };
    const gate = {
      querySelectorAll: () => [],
      querySelector: () => cartao,
    };
    const esc = (s) => String(s);
    const marcarBrilhante = (el, especie) => marcados.push([el.tipo, especie]);
    const janela = { matchMedia: () => ({ matches: reduzir }) };
    new Function('estiloPreviaIdleInicial', 'previaVisualInicial', 'urlIdleVisualInicial', 'escolhido', 'gate', 'esc', 'marcarBrilhante', 'window', 'ligarVideosIniciais',
      `${trecho}\nmostrarVisualInicial('shiny');`)(
      estiloPreviaIdleInicial, previaVisualInicial, urlIdleVisualInicial, 'Brasinha', gate, esc, marcarBrilhante, janela, () => {});
    return { marcados, html };
  };
  const reduzido = rodar(true);
  assert.match(reduzido.html, /brasinha-shiny\.webp/);
  assert.deepEqual(reduzido.marcados, [], 'arte shiny parada não recebe filtro por cima');
  const normal = rodar(false);
  assert.match(normal.html, /<video/);
  assert.ok(normal.html.includes('src="' + IDLE_SHINY_BRASINHA_R2 + '"'));
  assert.ok(normal.html.includes('style="object-view-box:inset(4.1667% 18.2813% 0% 4.6875%)"'), 'prévia recorta a margem do clipe do R2');
  assert.deepEqual(normal.marcados, [], 'idle próprio não recebe filtro azul por cima');
});
