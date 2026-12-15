import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { calaboucosDe, CALABOUCOS_CATALOGO, CALABOUCOS_POR_ID } from './regiao1-calaboucos-regras.js';
import { formaDoEncontro } from './regiao1-batalha-tela.js';
import { enquadramentoRetratoCalabouco, previaInimigosCalabouco, renderizarAltarAmetista, renderizarPainelCalaboucos, repeticaoCal, tratarCliqueCalaboucos, estatisticasComArte } from './regiao1-calaboucos-ui.js';

test('Forja Rubra andar 3: a prévia conserva nome, nível, elemento e arte reais do combate', () => {
  const dados = CALABOUCOS_POR_ID['forja-rubra'].niveis[2];
  assert.equal(dados.inimigos[1][0], 'Ignaraz', 'espécie de origem do catálogo');
  const lista = previaInimigosCalabouco(dados.inimigos);
  assert.deepEqual(lista.map(({ nome, nivel, elemento, chefe }) => [nome, nivel, elemento, chefe]), [
    ['Salamandra-forja', 55, 'fogo', true],
    ['Ignaraz', 51, 'fogo', false],
    ['Cerifogo', 51, 'fogo', false],
  ]);
  assert.match(lista[0].retrato, /estrategia\/reinos\/09\/chefe\.png$/);
  assert.ok(lista.every(({ retrato }) => retrato));
});

test('Gruta das Marés 1: os dois guardas de Água mantêm o nome e o retrato da forma cadastrada', () => {
  const configurados = CALABOUCOS_POR_ID['gruta-mares'].niveis[0].inimigos;
  const lista = previaInimigosCalabouco(configurados);
  assert.deepEqual(lista.map(({ nome, nivel, elemento }) => [nome, nivel, elemento]), [
    ['Leviatã de coral', 19, 'agua'],
    ['Gotalume', 15, 'agua'],
    ['Vaelirion', 15, 'agua'],
  ]);
  assert.match(lista[0].retrato, /reinos\/04\/chefe\.png$/);
  assert.match(lista[1].retrato, /gotalume[^/]*\.(png|webp)$/i);
  assert.match(lista[2].retrato, /vaelirion[^/]*\.png$/i);
  for (const [especie, nivel, , op] of configurados.slice(1)) {
    assert.equal(formaDoEncontro(especie, nivel, op, 1).especie, especie, 'mesmo resolvedor da arena');
  }
  assert.equal(formaDoEncontro('Vaelirion', 15, configurados[2][3], 1).forma, 3);
  assert.equal(formaDoEncontro('Vaelirion', 15, {}, 1).especie, 'Tatuveludo', 'mapa ainda substitui os iniciais');
  assert.equal(formaDoEncontro('Vaelirion', 15, {}, 2).especie, 'Vaelith', 'região 2 ainda restringe a F3 abaixo do nível 41');
});

test('Todos os andares preservam o elenco temático e o nível configurado', () => {
  for (const cal of CALABOUCOS_CATALOGO) {
    for (const { inimigos } of cal.niveis) {
      const renderizados = previaInimigosCalabouco(inimigos);
      assert.deepEqual(renderizados.map(({ nome, nivel, elemento }) => [nome, nivel, elemento]),
        inimigos.map(([especie, nivel, elemento, op]) => [op.nome || especie, nivel, elemento]), cal.nome);
      for (const [i, [especie, nivel, elemento, op]] of inimigos.entries()) {
        const arena = formaDoEncontro(especie, nivel, op, 1);
        assert.equal(arena.especie, especie, cal.nome);
        assert.ok(!arena.substituido && cal.elementos.includes(elemento), cal.nome);
        assert.ok(renderizados[i].retrato, cal.nome);
      }
    }
  }
});

test('Calabouços: preview só após desbloquear o andar, sem mudar saldo nem sorteios', () => {
  const save = criarEstadoInicial(), estado = { calId: 'forja-rubra', nivel: 3, elementoFiltro: 'todos' };
  const cal = calaboucosDe(save);
  cal.moedas = 1000;
  const bloqueado = renderizarPainelCalaboucos(save, estado);
  assert.match(bloqueado, /desbloqueie este andar/i);
  assert.doesNotMatch(bloqueado, /Salamandra-forja/);
  cal.maiorNivel['forja-rubra'] = 2;
  const aberto = renderizarPainelCalaboucos(save, estado);
  assert.match(aberto, /Salamandra-forja/);
  assert.match(aberto, /1 garantida · 30% de chance de uma segunda/);
  assert.match(aberto, /Limite de melhoria: \+10/);
  assert.match(aberto, /1\.000 moedas de calabouço/);
  assert.equal(cal.moedas, 1000);
  assert.equal(save.idle.reliquias.bolsa.length, 0);
});

test('Retratos de Calabouços centralizam silhueta translada, preservam forma e dão margem', () => {
  const casos = [
    [{ x0: .66, x1: .91, y0: .23, y1: .70 }, 1300, 500],
    [{ x0: .16, x1: .60, y0: .04, y1: .92 }, 500, 1200],
    [{ x0: .56, x1: .58, y0: .23, y1: .25 }, 1000, 1000],
    [{ x0: 0, x1: 1, y0: 0, y1: 1 }, 1000, 1000],
  ];
  for (const [b, largura, altura] of casos) {
    const r = enquadramentoRetratoCalabouco(b, largura, altura);
    const ex = [r.x + r.w * b.x0, r.x + r.w * b.x1];
    const ey = [r.y + r.h * b.y0, r.y + r.h * b.y1];
    assert.ok(ex[0] >= .099 && ey[0] >= .099 && ex[1] <= .901 && ey[1] <= .901);
    assert.ok(Math.abs(ex[0] + ex[1] - 1) < 1e-9);
    assert.ok(Math.abs(ey[0] + ey[1] - 1) < 1e-9);
    assert.ok(Math.abs(r.w / r.h - largura / altura) < 1e-9);
    assert.ok(Math.max(r.w, r.h) <= 3.000001);
  }
  assert.equal(enquadramentoRetratoCalabouco(null, 500, 700), null);
});

test('Calabouços de Luz e Trevas ganham aviso do capítulo, sem ações nem prévia enquanto bloqueados', () => {
  const save = criarEstadoInicial(), estado = { nivel: 1 };
  const cal = calaboucosDe(save);
  cal.moedas = 1000;
  for (const [id, elemento] of [['templo-alvorecer','luz'], ['cripta-velada','fantasma']]) {
    const html = renderizarPainelCalaboucos(save, { ...estado, calId: id, elementoFiltro: elemento });
    assert.match(html, /Conclua o capítulo 8 da Campanha Mini/);
    assert.doesNotMatch(html, /data-cal-retrato\s+onerror/);
    assert.match(html, /data-cal-lutar="[^"]+" disabled/);
    assert.match(html, /data-cal-rapida="[^"]+" disabled/);
    assert.doesNotMatch(html, /data-cal-invocar="[^"]+" disabled/);
  }
  save.idle.campanhaMini = { capitulosConcluidos: { 8: true } };
  const aberto = renderizarPainelCalaboucos(save, { ...estado, calId: 'cripta-velada', elementoFiltro: 'fantasma' });
  assert.match(aberto, /Ceifador velado/);
  assert.doesNotMatch(aberto, /data-cal-invocar="[^"]+" disabled/);
  assert.equal(cal.moedas, 1000);
});

test('Calabouços: texto reflete bônus equipado e vagas sem cobrar, premiar ou sortear', () => {
  const save = criarEstadoInicial();
  const estado = { calId: 'forja-rubra', nivel: 1, elementoFiltro: 'todos' };
  const progresso = calaboucosDe(save);
  progresso.maiorNivel['forja-rubra'] = 1;
  progresso.todosVivos['forja-rubra:1'] = true;
  const ui = () => renderizarPainelCalaboucos(save, estado);
  const uid = 'formacao-qa';
  ui();
  save.idle.equipe = [{ uid, especie: 'Brasinha' }];
  save.idle.formacao = [uid, null, null, null];
  const r = save.idle.reliquias;
  r.equipadas[uid] = { coroa: 'drop-qa' };
  r.bolsa = [{ id: 'drop-qa', parte: 'coroa', secundarios: [{ attr: 'chance_drop', valor: 0.20 }] }];
  assert.match(ui(), /1 garantida · 36% de chance de uma segunda/);
  while (r.bolsa.length < r.capacidade - 5) r.bolsa.push({ id: `qa-${r.bolsa.length}`, parte: 'coroa' });
  const limite = ui();
  assert.match(limite, /<dt>Peças de relíquia<\/dt><dd>1 garantida · 36% de chance de uma segunda/);
  assert.doesNotMatch(limite, /data-cal-lutar="forja-rubra:1" disabled/);
  assert.doesNotMatch(limite, /data-cal-rapida="forja-rubra:1" disabled/);
  for (let vagas = 4; vagas >= 1; vagas--) {
    r.bolsa.push({ id: `qa-${r.bolsa.length}`, parte: 'coroa' });
    const bloqueio = ui();
    const faltam = 5 - vagas;
    assert.match(bloqueio, new RegExp(`<dt>Peças de relíquia</dt><dd>Libere mais ${faltam} vaga${faltam === 1 ? '' : 's'} antes de lutar`));
    assert.doesNotMatch(bloqueio, /1 garantida/);
    assert.match(bloqueio, /data-cal-lutar="forja-rubra:1" disabled/);
    assert.match(bloqueio, /data-cal-rapida="forja-rubra:1" disabled/);
  }
  r.bolsa.push({ id: 'ultima-qa', parte: 'coroa' });
  const cheio = ui();
  assert.match(cheio, /Bolsa cheia · libere espaço para receber relíquias/);
  assert.doesNotMatch(cheio, /1 garantida/);
  assert.equal(r.bolsa.length, r.capacidade);
  assert.equal(calaboucosDe(save).moedas, 0);
});


test('Calabouços: limpar filtro ou tocar no local atual preserva o andar selecionado', () => {
  const save = criarEstadoInicial();
  const st = { calId: 'gruta-mares', nivel: 3, elementoFiltro: 'todos' };
  const ctx = { save, st, render() {} };
  for (const clique of [{ calFiltroEl: 'agua' }, { calFiltroEl: 'todos' }, { calId: 'gruta-mares' }]) {
    assert.equal(tratarCliqueCalaboucos(clique, ctx), true);
    assert.equal(st.calId, 'gruta-mares');
    assert.equal(st.nivel, 3);
    assert.match(renderizarPainelCalaboucos(save, st), /data-cal-nv="3" aria-pressed="true"/);
  }
  assert.equal(tratarCliqueCalaboucos({ calFiltroEl: 'fogo' }, ctx), true);
  assert.equal(st.calId, 'forja-rubra');
  assert.equal(st.nivel, 1);
  assert.match(renderizarPainelCalaboucos(save, st), /data-cal-nv="1" aria-pressed="true"/);
});

test('Calabouços: mostra imediatamente a repetição preparada antes da primeira luta da sessão', () => {
  const save = criarEstadoInicial();
  const st = { calId: 'gruta-mares', nivel: 1, elementoFiltro: 'todos' };
  calaboucosDe(save).maiorNivel[st.calId] = 1;
  const chave = `${st.calId}:${st.nivel}`;
  assert.match(renderizarPainelCalaboucos(save, st), /data-cal-repetir-antes="gruta-mares:1"[^>]+aria-pressed="false"/);
  const botao = {
    dataset: { calRepetirAntes: chave },
    setAttribute(k, v) { this[k] = v; },
  };
  const docAnterior = globalThis.document;
  globalThis.document = {
    querySelector: () => null,
    getElementById: () => null,
    querySelectorAll: (s) => s === '[data-cal-repetir-antes]' ? [botao] : [],
  };
  try {
    repeticaoCal.parar();
    const ctx = { save, st };
    assert.equal(tratarCliqueCalaboucos({ calRepetirAntes: chave }, ctx), true);
    assert.equal(repeticaoCal.preparada(chave, save), true);
    assert.equal(botao['aria-pressed'], 'true');
    assert.match(botao.textContent, /Ligada$/);
    assert.equal(tratarCliqueCalaboucos({ calRepetirAntes: chave }, ctx), true);
    assert.equal(repeticaoCal.preparada(chave, save), false);
    assert.equal(botao['aria-pressed'], 'false');
    assert.match(botao.textContent, /Desligada$/);
  } finally {
    repeticaoCal.parar();
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Calabouços: trocar de andar conserva a prévia de chances aberta ou recolhida', () => {
  const save = criarEstadoInicial();
  const st = { calId: 'gruta-mares', nivel: 1, elementoFiltro: 'todos' };
  calaboucosDe(save).maiorNivel[st.calId] = 2;
  let detalhes = { open: true };
  const docAnterior = globalThis.document;
  globalThis.document = {
    querySelector: (s) => s === '.cal-dg .cal-dg-chances' ? detalhes : null,
  };
  // O painel recria o elemento details no render, fechado por padrão.
  const ctx = { save, st, render() { detalhes = { open: false }; } };
  try {
    assert.equal(tratarCliqueCalaboucos({ calNv: '2' }, ctx), true);
    assert.equal(st.nivel, 2);
    assert.equal(detalhes.open, true);
    detalhes.open = false;
    assert.equal(tratarCliqueCalaboucos({ calNv: '3' }, ctx), true);
    assert.equal(st.nivel, 3);
    assert.equal(detalhes.open, false);
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Concluir no Altar devolve foco ao botão de invocar ou ao saldo quando ele foi consumido', () => {
  const save = criarEstadoInicial();
  const cal = CALABOUCOS_POR_ID['forja-rubra'];
  const docAnterior = globalThis.document;
  for (const [saldo, focoEsperado] of [[0, 'saldo'], [1000, 'invocar']]) {
    calaboucosDe(save).moedas = saldo;
    const st = {
      calId: cal.id, nivel: 1, elementoFiltro: 'todos',
      ultimaInvocacao: { calId: cal.id, reliquia: { parte: 'coroa', raridade: 'rara', conjunto: cal.conjuntos[0] } },
    };
    let foco;
    const btn = {
      disabled: saldo === 0,
      focus() { if (!this.disabled) foco = 'invocar'; },
      parentElement: { getBoundingClientRect: () => ({}) },
      getBoundingClientRect: () => ({}),
    };
    globalThis.document = {
      querySelector(s) {
        if (s.includes('[data-cal-invocar=')) return btn;
        if (s === '.cal-dg [data-cal-saldo-altar]') return { focus() { foco = 'saldo'; } };
        return null;
      },
    };
    try {
      let html;
      const ctx = { save, st, render() {
        // O teste usa o HTML real do painel; dispense o observador de retratos.
        const doc = globalThis.document;
        delete globalThis.document;
        try { html = renderizarPainelCalaboucos(save, st); } finally { globalThis.document = doc; }
      } };
      assert.equal(tratarCliqueCalaboucos({ calFecharInvocacao: 'sim' }, ctx), true);
      assert.equal(st.ultimaInvocacao, null);
      assert.match(html, /tabindex="-1" data-cal-saldo-altar/);
      assert.equal(foco, focoEsperado);
      assert.equal(calaboucosDe(save).moedas, saldo);
    } finally {
      if (docAnterior === undefined) delete globalThis.document;
      else globalThis.document = docAnterior;
    }
  }
});

test('Calabouços: indica o andar anterior quando bloqueado antes de explicar a Rápida', () => {
  const save = criarEstadoInicial();
  const st = { calId: 'forja-rubra', nivel: 3, elementoFiltro: 'todos' };
  let html = renderizarPainelCalaboucos(save, st);
  assert.match(html, /data-cal-requisito-acao>Vença o andar 2 para liberar este andar/);
  assert.doesNotMatch(html, /Vença este andar com todos vivos/);
  assert.match(html, /data-cal-lutar="forja-rubra:3" disabled/);

  calaboucosDe(save).maiorNivel['forja-rubra'] = 2;
  html = renderizarPainelCalaboucos(save, st);
  assert.match(html, /data-cal-requisito-acao>Vença este andar com todos vivos para liberar a batalha rápida/);
  assert.doesNotMatch(html, /data-cal-lutar="forja-rubra:3" disabled/);

  html = renderizarPainelCalaboucos(save, { calId: 'templo-alvorecer', nivel: 3 });
  assert.match(html, /data-cal-requisito-acao>Conclua o capítulo 8 da Campanha Mini/);
  assert.doesNotMatch(html, /Vença este andar com todos vivos/);
});

test('Calabouços: tocar no andar já selecionado não reconstrói o painel', () => {
  const save = criarEstadoInicial();
  const cal = calaboucosDe(save);
  const st = { calId: 'gruta-mares', elementoFiltro: 'todos' };
  cal.maiorNivel[st.calId] = 1;
  let renders = 0;
  const ctx = { save, st, render() { renders++; } };
  // Antes do primeiro toque, o recomendado já é o andar 2.
  assert.match(renderizarPainelCalaboucos(save, st), /data-cal-nv="2" aria-pressed="true"/);
  assert.equal(tratarCliqueCalaboucos({ calNv: '2' }, ctx), true);
  assert.equal(renders, 0);
  assert.equal(tratarCliqueCalaboucos({ calNv: '1' }, ctx), true);
  assert.equal(renders, 1);
  assert.equal(st.nivel, 1);
  assert.equal(tratarCliqueCalaboucos({ calNv: '1' }, ctx), true);
  assert.equal(renders, 1);
  assert.equal(cal.maiorNivel[st.calId], 1);
});

test('Calabouços: mudar de andar foca a seleção sem medir sua geometria; catálogo ainda mede para rolar', () => {
  const save = criarEstadoInicial();
  const st = { calId: 'forja-rubra', nivel: 1, elementoFiltro: 'todos' };
  const docAnterior = globalThis.document;
  let medidas = 0, focos = 0;
  const medir = () => { medidas++; return { top: 0, bottom: 0, left: 0, right: 0 }; };
  const campo = { focus: () => { focos++; }, getBoundingClientRect: medir, parentElement: { getBoundingClientRect: medir } };
  globalThis.document = { querySelector: (seletor) => seletor.includes('data-cal-') ? campo : null };
  try {
    const ctx = { save, st, render() {} };
    assert.equal(tratarCliqueCalaboucos({ calNv: '2' }, ctx), true);
    assert.equal(focos, 1);
    assert.equal(medidas, 0);
    assert.equal(st.nivel, 2);

    assert.equal(tratarCliqueCalaboucos({ calFiltroEl: 'agua' }, ctx), true);
    assert.equal(focos, 2);
    assert.equal(medidas, 2);
    assert.equal(st.calId, 'gruta-mares');
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Calabouços: folhas de estilo são instaladas uma vez e na ordem certa, mesmo abrindo o Altar primeiro', () => {
  const save = criarEstadoInicial();
  const calId = 'gruta-mares';
  const folhas = [];
  const docAnterior = globalThis.document;
  globalThis.document = {
    addEventListener() {},
    getElementById: (id) => folhas.find((f) => f.id === id) || null,
    createElement: () => ({}),
    head: { insertBefore(folha, antes) { folhas.splice(antes ? folhas.indexOf(antes) : folhas.length, 0, folha); } },
  };
  try {
    const renderAltar = () => renderizarAltarAmetista(save, {}, CALABOUCOS_POR_ID[calId]);
    assert.doesNotMatch(renderAltar(), /<style>/);
    assert.deepEqual(folhas.map((f) => f.id), ['estilo-altar-ametista']);
    for (const nivel of [1, 2, 1, 2]) {
      assert.doesNotMatch(renderizarPainelCalaboucos(save, { calId, nivel }), /<style>/);
    }
    assert.deepEqual(folhas.map((f) => f.id), ['estilo-calaboucos', 'estilo-altar-ametista']);
    assert.match(folhas[0].textContent, /cal-dg-niveis/);
    assert.match(folhas[0].textContent, /\.cal-dg-nv\{min-height:28px/);
    assert.match(folhas[1].textContent, /altar-ametista-otimizado\.webp/);
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Calabouços: Lutar fica logo após os andares e antes da prévia de recompensas na ordem DOM', () => {
  const save = criarEstadoInicial();
  const html = renderizarPainelCalaboucos(save, { calId: 'forja-rubra', nivel: 1 });
  assert.ok(html.indexOf('data-cal-lutar="forja-rubra:1"') < html.indexOf('Elementos, conjuntos e chances por raridade'));
  assert.ok(html.indexOf('data-cal-nv="13"') < html.indexOf('data-cal-lutar="forja-rubra:1"'));
});

test('Calabouços: Auto formar preserva o foco e mantém as chances abertas', async () => {
  const { prepararInicialLocal } = await import('./regiao1-conta.js');
  const save = prepararInicialLocal(criarEstadoInicial(), 'Sementil');
  const st = { calId: 'forja-rubra', nivel: 1 };
  const docAnterior = globalThis.document;
  const avisos = [];
  let salvo = 0, versao = 0, focos = 0;
  let chances = { open: true };
  globalThis.document = { querySelector: (sel) => {
    if (sel === '.cal-dg .cal-dg-chances') return chances;
    if (sel === '.cal-dg [data-cal-auto-formar="forja-rubra:1"]') {
      assert.equal(versao, 1, 'seleciona o botão novo depois do render');
      return { focus: (op) => { assert.deepEqual(op, { preventScroll: true }); focos++; } };
    }
    return null;
  } };
  try {
    assert.equal(tratarCliqueCalaboucos({ calAutoFormar: 'forja-rubra:1' }, {
      save, st, salvar: () => salvo++, mostrarToast: msg => avisos.push(msg),
      render: () => { versao++; chances = { open: false }; },
    }), true);
    assert.equal(salvo, 1);
    assert.deepEqual(avisos, ['Formação ajustada para este nível.']);
    assert.equal(focos, 1);
    assert.equal(chances.open, true);
  } finally {
    if (docAnterior === undefined) delete globalThis.document;
    else globalThis.document = docAnterior;
  }
});

test('Calabouços: Rápida e Repetir mantêm a seção de chances no estado escolhido', () => {
  const fonte = readFileSync(new URL('./regiao1-calaboucos-ui.js', import.meta.url), 'utf8');
  const helper = fonte.match(/function renderPreservandoChancesCalabouco\(render\) \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(helper);
  const branch = fonte.slice(fonte.indexOf('  if (d.calRapida)'), fonte.indexOf('  if (d.calAutoFormar)'));
  assert.match(branch, /if \(r\.ok\) \{\s*salvar\(\);\s*renderPreservandoChancesCalabouco\(render\);/);
  assert.match(branch, /onRepetir: \(\) => tratarCliqueCalaboucos\(\{ calRapida:/);
  const renderizar = new Function('globalThis', 'render', helper);
  for (const open of [true, false]) {
    let detalhes = { open };
    const fakeGlobal = { document: { querySelector: s => s === '.cal-dg .cal-dg-chances' ? detalhes : null } };
    const render = () => { detalhes = { open: false }; };
    renderizar(fakeGlobal, render);
    assert.equal(detalhes.open, open);
    renderizar(fakeGlobal, render);
    assert.equal(detalhes.open, open);
  }
});

test('resultado do Calabouço: participante usa a arte do visual do inicial (grátis/shiny própria)', () => {
  const resumo = { estatisticas: [
    { id: 'a0', nome: 'Gotalume', brilhante: true, danoHp: 10 },
    { id: 'a1', nome: 'Brasinha', danoHp: 5 },
  ] };
  const aliados = [
    { arte: null, arteVisual: 'assets/confusion/interface/iniciais-novos/gotalume-shiny.webp', artePropriaShiny: true },
    { arte: null, arteVisual: 'assets/confusion/interface/iniciais-novos/brasinha-gratis.webp', artePropriaShiny: false },
  ];
  const stats = estatisticasComArte(resumo, aliados);
  assert.match(stats[0].arte, /gotalume-shiny\.webp$/);
  assert.equal(stats[0].artePropriaShiny, true);
  assert.match(stats[1].arte, /brasinha-gratis\.webp$/);
  assert.equal(stats[1].artePropriaShiny, false);
});
