import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { invocarMultiplo, invocarPremioTutorial11, expDe } from './regiao1-exp-regras.js';
import { iniciarTutorialInterativo, definirVitoriaTutorial11 } from './regiao1-tutorial-interativo.js';
import { membroResultadoPermanente, renderResultadoPermanente, totalDiamantesCodex } from './regiao1-invocacao-resultado-ui.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { arteVisualInicial } from './regiao1-iniciais-visuais.js';

test('Permanente ×10: cada resultado aponta para o seu UID, mesmo nas duplicatas', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const antes = expDe(save).pulls;
  const r = invocarMultiplo(save, 10, () => .01);
  assert.equal(r.resultados.length, 10);
  assert.equal(expDe(save).pulls, antes + 10);
  assert.equal(new Set(r.resultados.map(x => x.uid)).size, 10);
  assert.ok(new Set(r.resultados.map(x => x.especie)).size < 10, 'o teste tem espécies duplicadas');
  assert.deepEqual(r.resultados.map(x => membroResultadoPermanente(save, x.uid).especie), r.resultados.map(x => x.especie));
  const renderer = (ativo = null) => renderResultadoPermanente({ save, lote:r.resultados, ativo, arteCarta: () => '', arteIndividuo: () => '' });
  assert.equal((renderer().match(/data-inv-resultado-uid="/g) || []).length, 10);
  const a = r.resultados[0];
  const b = r.resultados.slice(1).find(x => x.especie === a.especie);
  const unidade = membroResultadoPermanente(save, b.uid);
  unidade.nivel = 19;
  const previo = JSON.stringify(save);
  assert.match(renderer(a.uid), new RegExp(`data-inv-ficha-uid="${a.uid}"`));
  assert.match(renderer(a.uid), /Nível 1 ·/);
  const fichaB = renderer(b.uid);
  assert.match(fichaB, new RegExp(`data-inv-ficha-uid="${b.uid}"`));
  assert.match(fichaB, /Nível 19 ·/);
  for (const stat of ['HP','ATQ','DEF','VEL','Habilidades']) assert.ok(fichaB.includes(stat));
  assert.equal(JSON.stringify(save), previo);
  assert.match(renderer(), /Resultado \(10\)/);
  assert.match(renderer(), /molduras-tier\/t1\.svg/);
  assert.match(renderer(), /molduras-tier\/t3\.svg/);
});

test('Lote do tutorial usa o mesmo vínculo de UID sem gastar os tickets', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const tickets = expDe(save).tickets;
  iniciarTutorialInterativo(save);
  save.idle.campanhaMini.fases['1-1'] = { vencida: true };
  definirVitoriaTutorial11(save, '1-1');
  const r = invocarPremioTutorial11(save, () => .02);
  assert.equal(r.resultados.length, 10);
  assert.ok(r.resultados.every(x => membroResultadoPermanente(save,x.uid)));
  assert.equal(expDe(save).tickets, tickets);
});

test('N244: recibo do Permanente mostra apenas os diamantes creditados pelo Códex', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const antes = save.recompensas.diamantes;
  const { resultados: lote } = invocarMultiplo(save, 10, () => .01);
  const valor = totalDiamantesCodex(lote);
  assert.equal(valor, save.recompensas.diamantes - antes);
  assert.ok(valor > 0);
  const render = lote => renderResultadoPermanente({ save, lote, arteCarta: () => '' });
  assert.ok(render(lote).includes('+' + valor.toLocaleString('pt-BR') + ' diamantes do Códex'));
  assert.doesNotMatch(render(lote.map(item => ({ ...item, codexDiamantes: 0 }))), /diamantes do Códex/);
});

test('Escape em ficha do Permanente retorna ao resultado só se a ficha estiver na frente', () => {
  const src = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const ini = src.indexOf('    const voltarResultado =');
  const fim = src.indexOf('    const voltaGuilda =', ini);
  assert.ok(ini >= 0 && fim > ini);
  const tratar = new Function('painel', 'refugioEmPrimeiroPlano', 'tela', 'document', 'modal', 'e', src.slice(ini, fim));
  for (const [painel, frente, arena, dialogo, visivel, esperado] of [
    ['oniricos', true, false, false, true, true],
    ['oniricos', true, false, false, false, false],
    ['oniricos', false, false, false, true, false],
    ['oniricos', true, true, false, true, false],
    ['oniricos', true, false, true, true, false],
    ['equipe', true, false, false, true, false],
  ]) {
    const efeitos = [];
    const botao = { getClientRects: () => visivel ? [{}] : [], click: () => efeitos.push('voltar') };
    tratar(painel, () => frente, { aberta: () => arena }, { querySelector: () => dialogo },
      { querySelector: () => botao }, {
        preventDefault: () => efeitos.push('prevenir'), stopPropagation: () => efeitos.push('parar'),
      });
    assert.deepEqual(efeitos, esperado ? ['prevenir', 'parar', 'voltar'] : []);
  }
});

test('ficha do Permanente deixa o controle focado abaixo do cabeçalho sobreposto', () => {
  const src = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const ini = src.indexOf('  function focarResultadoPermanente(');
  const fim = src.indexOf('  function abaBanner()', ini);
  assert.ok(ini >= 0 && fim > ini);
  const fn = new Function('$', 'modal', src.slice(ini, fim) + 'return focarResultadoPermanente;');
  for (const [alvoTop, alvoLeft, deslocamento] of [[0, 400, 48], [64, 400, 0], [0, 20, 0]]) {
    const efeitos = [];
    const corpo = { scrollTop: 200 };
    const card = {
      dataset: { invResultadoUid: 'correto' },
      getBoundingClientRect: () => ({ top: alvoTop, bottom: alvoTop + 44, left: alvoLeft, right: alvoLeft + 160 }),
      scrollIntoView: opcoes => efeitos.push(opcoes.block),
      focus: opcoes => efeitos.push(opcoes.preventScroll),
    };
    const modal = { querySelectorAll: () => [{ dataset: {} }, card],
      querySelector: () => ({ getBoundingClientRect: () => ({ top: 9, bottom: 42, left: 380, right: 550 }) }) };
    fn(() => corpo, modal)('[data-inv-resultado-uid]', 'correto');
    assert.equal(corpo.scrollTop, 200 - deslocamento);
    assert.deepEqual(efeitos, ['nearest', true]);
  }
});

test('resultado da Invocação em 800×360: os botões de invocar não ficam pela metade atrás do "← Refúgio"', () => {
  const src = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const ini = src.indexOf('  function focarResultadoPermanente(');
  const fim = src.indexOf('  function abaBanner()', ini);
  const fn = new Function('$', 'modal', src.slice(ini, fim) + 'return focarResultadoPermanente;');
  // Medido no Chromium: cabeçalho 675..790 × 9..41; "Invocar ×10" ia para -6..38; ficha do resultado em 136.
  // Ao descer, "Comprar tickets" (logo acima) também não pode parar atrás do cabeçalho.
  for (const [cardTop, esperado] of [[136, 245 - 100], [300, 245 + 38]]) {
    const corpo = {
      scrollTop: 245,
      getBoundingClientRect: () => ({ top: 0, bottom: 360 }),
      querySelectorAll: () => [
        { getBoundingClientRect: () => ({ top: -6, bottom: 38, left: 413, right: 585, height: 44 }) },
        { getBoundingClientRect: () => ({ top: -6, bottom: 38, left: 591, right: 790, height: 44 }) },
        { getBoundingClientRect: () => ({ top: -53, bottom: -18, left: 647, right: 780, height: 35 }) },
      ],
    };
    const card = {
      dataset: { invResultadoUid: 'u' },
      getBoundingClientRect: () => ({ top: cardTop, bottom: cardTop + 220, left: 22, right: 166 }),
      scrollIntoView() {}, focus() {},
    };
    const modal = { querySelectorAll: () => [card],
      querySelector: () => ({ getBoundingClientRect: () => ({ top: 9, bottom: 41, left: 675, right: 790 }) }) };
    fn(() => corpo, modal)('[data-inv-resultado-uid]', 'u');
    assert.equal(corpo.scrollTop, esperado, `ficha em ${cardTop}`);
  }
});

test('recibo diário do Permanente distingue as grátis e os tickets, sem rotular prêmio do tutorial', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const dia = Date.parse('2026-12-10T21:00:00-03:00');
  const e = expDe(save);
  e.gratis = { saldo: 3, dia: Math.floor(dia / 86400000) };
  e.tickets = 7;
  const { resultados:lote } = invocarMultiplo(save, 10, () => .42, { agora:dia, rngOvo:() => .9 });
  assert.equal(lote.length,10);
  assert.equal(e.gratis.saldo,0);
  assert.equal(e.tickets,0);
  const op = { save, lote, arteCarta:() => '' };
  assert.match(renderResultadoPermanente({ ...op, mostrarPagamento:true }), /Usadas: 3 grátis · 7 tickets/);
  assert.doesNotMatch(renderResultadoPermanente(op), /data-inv-resultado-pagamento/);
});

test('N122: ficha do resultado mostra HP e ATQ com o bônus do Códex, igual à ficha da coleção', () => {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  save.idle.codex = { especies: {}, areasVisitadas: {}, bosses: {} };
  for (let i = 0; i < 60; i++) save.idle.codex.especies['Esp' + i] = { obtido: true, capturas: 1 };
  const { resultados } = invocarMultiplo(save, 10, () => .01);
  const a = resultados[0];
  const real = fichaOnirico(membroResultadoPermanente(save, a.uid), save);
  const previo = JSON.stringify(save);
  const html = renderResultadoPermanente({ save, lote: resultados, ativo: a.uid, arteCarta: () => '', arteIndividuo: () => '' });
  assert.ok(html.includes(`<dt>HP</dt><dd>${real.hp.toLocaleString('pt-BR')}</dd>`), 'HP com bônus do Códex');
  assert.ok(html.includes(`<dt>ATQ</dt><dd>${real.ataque.toLocaleString('pt-BR')}</dd>`), 'ATQ com bônus do Códex');
  assert.equal(JSON.stringify(save), previo, 'renderizar a ficha não escreve no save');
});

test('Ficha do resultado: inicial shiny F1 com arte própria não recebe filtro brilhante por cima', () => {
  const alvo = { uid: 'u-shiny', especie: 'Brasinha', shiny: true, formaFase: 1, nivel: 1, tier: 3, estrelas: 0, elemento: 'fogo', classe: 'guerreiro' };
  const save = { idle: { equipe: [alvo], banco: [], jogador: {}, codex: {} } };
  const lote = [{ uid: 'u-shiny', especie: 'Brasinha', shiny: true, tier: 3 }];
  const base = { save, lote, arteCarta: () => 'arte-normal.webp', arteIndividuo: (m) => arteVisualInicial(m) };
  const ficha = renderResultadoPermanente({ ...base, ativo: 'u-shiny' });
  const imgFicha = ficha.match(/<img class="inv-lote-arte"[^>]*>/)?.[0] || '';
  assert.match(imgFicha, /brasinha-shiny\.webp/);
  assert.doesNotMatch(imgFicha, /data-brilhante/);
  assert.match(ficha, /data-cw-moldura-shiny/);
  // Na grade vale o mesmo: arte shiny própria, sem filtro por cima.
  const grade = renderResultadoPermanente({ ...base, ativo: null });
  const imgGrade = grade.match(/<img class="inv-lote-arte"[^>]*>/)?.[0] || '';
  assert.match(imgGrade, /brasinha-shiny\.webp/);
  assert.doesNotMatch(imgGrade, /data-brilhante/);
  assert.match(grade, /data-cw-moldura-shiny/);
});

test('Revelação do Permanente: carta do inicial usa a arte do visual e marca arte própria shiny', () => {
  const expansao = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(expansao, /arte: arteVisualInicial\(c\) \|\| forma\?\.arte/);
  assert.match(expansao, /artePropriaShiny: shinyInicialComArtePropria\(c\)/);
  const revelacao = readFileSync(new URL('./regiao1-revelacao.js', import.meta.url), 'utf8');
  assert.match(revelacao, /ehBrilhanteRevelado\(carta\) && !carta\.artePropriaShiny \? attrsBrilhante/);
});
