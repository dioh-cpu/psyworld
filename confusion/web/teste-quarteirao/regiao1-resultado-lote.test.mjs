import test from 'node:test';
import assert from 'node:assert/strict';
import { criarBatalha, criarUnidade, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';

// N52 — o gráfico de desempenho da tela de resultado é sempre zerado nas
// batalhas do mapa (e na rápida de Halloween).
// O fix tem duas pernas: (1) regiao1.js encaminha o resumo real do motor ao
// mostrarResultadoBatalha do mapa; (2) o cartão compacto, numa batalha rápida
// (sem batalha simulada, sem estatísticas reais), mostra a nota em vez do
// gráfico zerado do fallback (mesmo texto do layout Mini).

const u = (id, especie, lado = 'a') => criarUnidade({ id, especie, lado, nivel: 10 });
const b = (time, inimigos) => criarBatalha(time, inimigos, { campanhaMini: true });
const agir = (batalha, ator, acao, rng = () => .9) => {
  batalha.fila = [ator.id];
  batalha.iniciado = '';
  executar(batalha, acao, rng);
};

// Mesmo stub de DOM do regiao1-vitoria-mini.test.mjs, com querySelector para
// o ramo vitoriaMini (layout da Mini / Calabouço).
globalThis.window = {};
globalThis.document = {
  getElementById: () => null,
  createElement: () => ({
    dataset: {}, addEventListener() {},
    querySelector: () => ({ focus() {}, addEventListener() {}, getClientRects: () => [] }),
    querySelectorAll: () => [],
  }),
  head: { appendChild() {} }, body: { appendChild() {} },
};

const saveComFormacao = () => ({
  idle: {
    equipe: [{ uid: 'a', especie: 'Brasinha', nivel: 5, xp: 0 }],
    formacao: ['a', null, null, null],
  },
});

// Batalha real do motor com dano registrado, como a do mapa.
const resumoComDanoReal = () => {
  const a = u('a0', 'Brasinha'), i = u('i0', 'Sementil', 'i'), j = u('i1', 'Sementil', 'i');
  const jogo = b([a], [i, j]);
  a.atk = 10000;
  i.hp = 9;
  i.efeitos.escudo = { turnos: 2, valor: 120 };
  j.efeitos.invencivel = { turnos: 2 };
  agir(jogo, a, { tipo: 'atacar', alvo: i.id });
  return resumoBatalha(jogo);
};

test('N52: motor registra dano real no resumo da batalha', () => {
  const resumo = resumoComDanoReal();
  assert.equal(resumo.estatisticas.find((s) => s.id === 'a0').dano, 129);
});

test('N52: rápida de Halloween (cartão compacto) mostra a nota, não o gráfico zerado', () => {
  // É exatamente a chamada de regiao1-halloween.js:446 — rapida, sem origem,
  // sem estatisticas, com o save (a formação existe, então o fallback antigo
  // desenhava o gráfico com zeros).
  const { innerHTML } = mostrarResultadoBatalha({
    titulo: '⚡ Torre de Halloween · Andar 1',
    subtitulo: 'Batalha Rápida concluída · 1 ticket usado',
    venceu: true, rapida: true, save: saveComFormacao(), premios: { doces: 5 },
    rotuloVoltar: 'Voltar à Torre de Halloween',
  });
  assert.match(innerHTML, /A Batalha Rápida não simula golpes nem curas\./);
  assert.match(innerHTML, /data-rb-sem-stats/);
  assert.doesNotMatch(innerHTML, /Mais dano:/);
  assert.doesNotMatch(innerHTML, /Desempenho da Batalha<\/div>\s*<div style="display:flex;gap:6px/);
});

test('N52: rápida de Calabouço (layout Mini) já mostra a nota sem estatísticas', () => {
  // Extensão da rodada 57 desatualizada: o layout Mini já trata a rápida sem
  // stats. Trava o comportamento para a rápida não voltar a zerar.
  const { innerHTML } = mostrarResultadoBatalha({
    titulo: '⚡ Calabouço · Nv.1',
    subtitulo: 'Batalha rápida concluída',
    venceu: true, rapida: true, origem: 'calabouco',
    save: saveComFormacao(), premios: {},
    rotuloVoltar: '🏰 Voltar',
  });
  assert.match(innerHTML, /A Batalha Rápida não simula golpes nem curas\./);
  assert.match(innerHTML, /data-rb-sem-stats/);
  assert.doesNotMatch(innerHTML, /Mais dano:/);
});

test('N52: estatísticas reais do resumo aparecem no gráfico (contrato do fix do mapa)', () => {
  const resumo = resumoComDanoReal();
  const { innerHTML } = mostrarResultadoBatalha({
    titulo: '🏆 Vitória sobre Sementil',
    subtitulo: 'C0 · Quarteirão',
    venceu: true, save: saveComFormacao(),
    estatisticas: resumo.estatisticas,
    rotuloVoltar: 'Continuar',
  });
  assert.match(innerHTML, /⚔️ Mais dano: Brasinha \(129\)/);
  assert.match(innerHTML, /width:100%/);
  assert.doesNotMatch(innerHTML, /Mais dano: Brasinha \(0\)/);
});

test('N52: o resumo também é lido via op.resumo.estatisticas', () => {
  const resumo = resumoComDanoReal();
  const { innerHTML } = mostrarResultadoBatalha({
    titulo: '🏆 Vitória sobre Sementil',
    venceu: true, save: saveComFormacao(),
    resumo: { estatisticas: resumo.estatisticas },
    rotuloVoltar: 'Continuar',
  });
  assert.match(innerHTML, /⚔️ Mais dano: Brasinha \(129\)/);
});

test('N52: derrota no mapa com o resumo também mostra os números reais', () => {
  const resumo = resumoComDanoReal();
  const { innerHTML } = mostrarResultadoBatalha({
    titulo: '💀 Derrota contra Sementil',
    venceu: false, save: saveComFormacao(),
    estatisticas: resumo.estatisticas,
    rotuloVoltar: 'Recuar',
  });
  assert.match(innerHTML, /⚔️ Mais dano: Brasinha \(129\)/);
});

test('Hunt encerrada sem dano conserva o quadro, mas não elege destaque com zero', () => {
  const estatisticas = [{ nome: 'Sementil', elemento: 'planta', dano: 0 }];
  const { innerHTML } = mostrarResultadoBatalha({
    origem: 'idle-hunt', venceu: false, motivo: 'fuga', estatisticas,
    onVoltar() {}, rotuloVoltar: '← Hunts',
  });
  assert.match(innerHTML, /Desempenho da Batalha/);
  assert.match(innerHTML, /Sementil/);
  assert.match(innerHTML, /data-rb-voltar/);
  assert.doesNotMatch(innerHTML, /Mais dano:/);
});

test('Hunt com dano positivo mantém destaque, e zero de outros modos não muda', () => {
  for (const venceu of [true, false]) {
    const hunt = mostrarResultadoBatalha({
      origem: 'idle-hunt', venceu,
      estatisticas: [{ nome: 'Sementil', dano: 0 }, { nome: 'Brasinha', dano: 5 }],
    });
    assert.match(hunt.innerHTML, /Mais dano: Brasinha \(5\)/);
  }
  const outro = mostrarResultadoBatalha({
    origem: 'torre', venceu: false, estatisticas: [{ nome: 'Sementil', dano: 0 }],
  });
  assert.match(outro.innerHTML, /Mais dano: Sementil \(0\)/);
});

test('N148/N240: moedas do Abismo aparecem separadas do ouro no resultado', () => {
  const { innerHTML } = mostrarResultadoBatalha({
    venceu: true, origem: 'torre', premios: { ouro: 100, moedasCalabouco: 20 },
  });
  assert.match(innerHTML, /Moedas de Calabouço ×20/);
  assert.doesNotMatch(innerHTML, /Moedas ×20/);
});

test('N271/N287: essência individual e pacote de chefe mostram o par e a graduação', () => {
  const torre = mostrarResultadoBatalha({
    venceu: true, premios: { essencia: { par: 'ignea', tamanho: 'maior', qtd: 1 } },
  });
  assert.match(torre.innerHTML, /Ígnea · Maior ×1/);
  const mini = mostrarResultadoBatalha({
    venceu: true, origem: 'mini', premios: { essencias: { par: 'ignea', menor: 4, media: 1 } },
  });
  assert.match(mini.innerHTML, /Ígnea · Menor ×4/);
  assert.match(mini.innerHTML, /Ígnea · Média ×1/);
});

test('N240: resultado de Calabouço rotula moeda legada sem confundir com ouro', () => {
  const { innerHTML } = mostrarResultadoBatalha({
    venceu: true, origem: 'calabouco', premios: { ouro: 325, moedas: 7 },
  });
  assert.match(innerHTML, /Moedas de Calabouço ×7/);
  assert.doesNotMatch(innerHTML, /Moedas ×7/);
});

test('N273: encerrar uma Endless voluntariamente não usa cartões de derrota', () => {
  const out = (motivo) => mostrarResultadoBatalha({ venceu: false, motivo, origem: 'endless-mini', titulo: 'Endless Zone · tentativa encerrada' }).innerHTML;
  assert.doesNotMatch(out('fuga'), /rb-dicas|rb-card derrota/);
  assert.match(out('derrota'), /rb-card derrota/);
});

test('N231: vitória e derrota do mapa encaminham o valor já creditado de XP do Passe', async () => {
  const { readFile } = await import('node:fs/promises');
  const entrada = await readFile(new URL('./regiao1.js', import.meta.url), 'utf8');
  const trecho = entrada.slice(entrada.indexOf('const xpPasse = ganharXpPasse(idle, vitoria'), entrada.indexOf('const xpPasse = ganharXpPasse(idle, vitoria') + 6_500);
  assert.match(trecho, /ganharXpPasse\(idle, vitoria .*\)\.ganho;/);
  assert.match(trecho, /premios: \{ ouro: [^\n]+extras: extrasRes, xpPasse \}/);
  assert.match(trecho, /premios: \{ xpPasse \}/);
});

test('N211: espólios da Torre exibem só Fragmento Mítico confirmado e com o tier recebido', async () => {
  const { iniciarAndarTorreEstrelas, concluirAndarTorreEstrelas } = await import('./regiao1-torre-estrelas-regras.js');
  const s = { idle:{ equipe:[], formacao:[null,null,null,null] }, recompensas:{ gold:0, xp:0, diamantes:0 } };
  const agoraMs = 864_000_000;
  const concluir = (batalhaId, sorte) => concluirAndarTorreEstrelas(s, 3, 1, { venceu:true }, { batalhaId, agoraMs, rng:()=>sorte });
  const a = iniciarAndarTorreEstrelas(s, 3, 1, { batalhaId:'drop', agoraMs });
  const pago = concluir(a.batalhaId, 0);
  assert.equal(pago.premios.fragmentosMiticos, 1);
  assert.equal(s.idle.fragmentosMiticos[3], 1);
  const render = (r) => mostrarResultadoBatalha({ titulo:'Torre de Estrelas', venceu:true, premios:r.premios }).innerHTML;
  assert.match(render(pago), /Fragmento Mítico T3[\s\S]*?×1/);
  assert.doesNotMatch(render(concluir(a.batalhaId, 0)), /Fragmento Mítico/);
  const b = iniciarAndarTorreEstrelas(s, 3, 1, { batalhaId:'sem-drop', agoraMs });
  assert.doesNotMatch(render(concluir(b.batalhaId, .99)), /Fragmento Mítico/);
  assert.equal(s.idle.fragmentosMiticos[3], 1);
});

test('N252: Mini não anuncia derrota nem avança automaticamente ao receber resultado já registrado', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const trecho = src.slice(src.indexOf('const res = concluirFaseCampanhaMini(save, fase.id, resumoFinal'));
  const guarda = trecho.match(/if \(res\.jaPago\) \{([^}]+)\}/);
  assert.match(guarda?.[1], /pararRepeticao\(\)/);
  assert.match(guarda?.[1], /já foi registrado/);
  assert.match(guarda?.[1], /return;/);
  assert.ok(trecho.indexOf('if (res.jaPago)') < trecho.indexOf('mostrarResultado(fase, res'));
});

test('N180: fugir da Revanche não exibe derrota e não paga XP do Passe', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const trecho = src.slice(src.indexOf('  function iniciarRevancheBatalha('));
  const corpo = trecho.match(/onFim: \(venceu, _frac, _mini, resumo\) => \{([\s\S]*?)\n      \},/)[1];
  const montar = new Function('concluirRevancheChefe', 'save', 'r', 'ganharXpPasse', 'salvar', 'abrirModal',
    'mostrarToast', 'render', 'previsaoCraftChefe', 'bossId', 'saveDaRevanche', 'painel', 'aba', 'modal', '$',
    'topoChefes', 'refugioEmPrimeiroPlano', 'document', 'return (venceu, _frac, _mini, resumo) => {' + corpo + '}');
  const saidas = [], fontes = [], vitorias = [], focos = [];
  const saveTeste = {}, caixa = { scrollTop: 0 };
  const fn = montar((_save, cfg) => { vitorias.push(cfg.vitoria); return { ok:true, fragmentosGanhos:1, saldoFragmentos:2 }; },
    ()=>saveTeste, { batalha:{ batalhaId:'fixture' } }, (_s, fonte) => { fontes.push(fonte); return { ganho:3 }; },
    ()=>{}, ()=>{}, texto => saidas.push(texto), ()=>{}, ()=>({ custoFragmentos:5 }), 'chefe-fixture',
    saveTeste, 'cacadas', 2, { classList:{ contains: cls => cls === 'aberto' }, querySelector(sel) {
      assert.equal(sel, '[data-rev-status="chefe-fixture"]');
      return { scrollIntoView() {}, focus: op => focos.push(op.preventScroll) };
    } }, () => caixa, 101, () => true, { querySelector: () => null });
  fn(false, 0, false, { motivoFim:'fuga' });
  assert.match(saidas[0], /Você fugiu.*Recarga de 10 min/);
  assert.doesNotMatch(saidas[0], /Derrota/);
  assert.deepEqual(fontes, []);
  fn(false, 0, false, {});
  fn(true, 0, false, {});
  assert.match(saidas[1], /Derrota/);
  assert.match(saidas[2], /Revanche vencida/);
  assert.deepEqual(fontes, ['derrota','batalhaChefe']);
  assert.deepEqual(vitorias, [false,false,true]);
  assert.deepEqual(focos, [true,true,true]);
  assert.equal(caixa.scrollTop, 101);
});

test('resultado compacto de derrota segura o foco e Esc aciona Voltar em vez do menu abaixo', () => {
  const doc = globalThis.document;
  const eventos = {};
  let focou = false, escapou = false, voltou = 0;
  const card = { focus() { focou = true; } };
  const voltar = { dataset: { rbVoltar: '1' }, click() { eventos.click({ target: { closest: () => voltar } }); } };
  globalThis.document = { ...doc, createElement: () => ({
    dataset: {}, addEventListener: (nome, fn) => { eventos[nome] = fn; },
    querySelector: s => s === '.rb-card' ? card : s === '[data-rb-voltar]' ? voltar : null,
    querySelectorAll: () => [],
  }) };
  try {
    const el = mostrarResultadoBatalha({ origem: 'campanha-mini', venceu: false, onVoltar: () => { voltou++; } });
    assert.match(el.innerHTML, /role="dialog" aria-modal="true" aria-labelledby="rb-vitoria-titulo"/);
    assert.match(el.innerHTML, /<h3 id="rb-vitoria-titulo"/);
    assert.equal(focou, true);
    eventos.keydown({ key: 'Escape', preventDefault() {}, stopPropagation() { escapou = true; } });
    assert.equal(escapou, true);
    assert.equal(voltou, 1);
  } finally {
    globalThis.document = doc;
  }
});

test('ligar o avanço automático na vitória mostra Cancelar; cancelar devolve o foco e permite religar', () => {
  const doc = globalThis.document;
  const eventos = {};
  let ligado = false, focou = false, suspender;
  const toggle = { dataset: { rbToggleAuto: '1' }, focus() { focou = true; },
    classList: { contains: () => ligado, toggle: (_, novo) => { ligado = novo; }, remove() { ligado = false; } } };
  const cancelar = { dataset: { rbCancelarAuto: '1' }, hidden: true };
  const card = { focus() {} };
  globalThis.document = { ...doc, createElement: () => ({
    dataset: {}, addEventListener: (nome, fn) => { eventos[nome] = fn; },
    querySelector: s => ({ '.rb-card': card, '[data-rb-toggle-auto]': toggle, '[data-rb-cancelar-auto]': cancelar })[s],
  }) };
  const tocar = b => eventos.click({ target: { closest: () => b } });
  try {
    const el = mostrarResultadoBatalha({ origem: 'campanha-mini', venceu: true, podeProxima: true,
      aoIniciarAutoProxima() {}, aoPrepararSuspensaoAutoProxima(fn) { suspender = fn; } });
    assert.match(el.innerHTML, /data-rb-cancelar-auto="1" hidden/);
    tocar(toggle);
    assert.equal(cancelar.hidden, false);
    tocar(cancelar);
    assert.equal(cancelar.hidden, true);
    assert.equal(focou, true);
    tocar(toggle);
    assert.equal(cancelar.hidden, false);
    tocar(toggle);
    assert.equal(cancelar.hidden, true);
  } finally {
    suspender?.();
    globalThis.document = doc;
  }
});

test('resultado de Calabouço distingue o cartão de uma relíquia Mítica do de uma Comum', async () => {
  const { concluirCalaboucoNivel, batalhaRapidaCalabouco } = await import('./regiao1-calaboucos-regras.js');
  const { criarEstadoInicial } = await import('./regiao1-estado.js');
  const save = criarEstadoInicial(), cal = 'forja-rubra';
  const vitoria = concluirCalaboucoNivel(save, cal, 1, { venceu: true, todosVivos: true }, { batalhaId: 'resultado-visual', rng: () => 0 });
  assert.equal(vitoria.premios.reliquias[0].raridade,'mitica');
  const rapida = batalhaRapidaCalabouco(save, cal, 1, { rng: () => 0 });
  assert.equal(rapida.premios.reliquias[0].raridade,'comum');
  const html = mostrarResultadoBatalha({ origem:'calabouco', venceu:true, premios:vitoria.premios }).innerHTML;
  const comum = mostrarResultadoBatalha({ origem:'calabouco', venceu:true, premios:rapida.premios }).innerHTML;
  assert.match(html, /--cor-rar:#f472d0/);
  assert.match(comum, /--cor-rar:#cbd5e1/);
  assert.doesNotMatch(comum, /--cor-rar:#f472d0/);
});

test('recibo só sugere fonte de fragmentos quando o resultado realmente inclui fragmentos', async () => {
  const { concluirAndarTorreElemental } = await import('./regiao1-torres-regras.js');
  const { criarEstadoInicial } = await import('./regiao1-estado.js');
  const save = criarEstadoInicial();
  save.idle = { campanhaMini: { capitulosConcluidos: { 4: true } } };
  const luta = concluirAndarTorreElemental(save, 'chama', 1, { venceu: true }, { rng: () => .99 });
  assert.ok(luta.ok);
  assert.deepEqual(luta.premios.fragmentosSonho, {});
  const mostrar = premios => mostrarResultadoBatalha({ origem:'torre-elemental', venceu:true, premios }).innerHTML;
  assert.doesNotMatch(mostrar(luta.premios), /✨ Fragmentos:/);
  assert.doesNotMatch(mostrar({ ...luta.premios, fragmentoSonho: { qtd: 0 }, fragmentosSonho: { fogo: 0 } }), /✨ Fragmentos:/);
  assert.match(mostrar({ ...luta.premios, fragmentosSonho: { fogo: 5 } }), /✨ Fragmentos:/);
});

test('recompensa Mini distingue tickets permanentes de semanais', () => {
  const { innerHTML } = mostrarResultadoBatalha({
    titulo: 'Vitória na Campanha Mini', origem: 'mini', venceu: true,
    save: saveComFormacao(), premios: { ticketsPermanentes: 20, ticketsSemanais: 10 },
  });
  assert.match(innerHTML, /Tickets Permanentes ×20/);
  assert.match(innerHTML, /Tickets Semanais ×10/);
});

test('derrota mantém avanço manual sem prometer avanço automático', () => {
  const { innerHTML } = mostrarResultadoBatalha({
    origem: 'campanha-mini', venceu: false, podeProxima: true,
    save: saveComFormacao(),
  });
  assert.match(innerHTML, /data-rb-prox="1"/);
  assert.doesNotMatch(innerHTML, /data-rb-toggle-auto|data-rb-cancelar-auto/);
});

test('atalho de treino do resultado abre as Caçadas AFK no fluxo atual', async () => {
  const doc = globalThis.document;
  const antes = globalThis.window.regiaoIdleTempoReal;
  let clicar, voltou = false;
  let abriu;
  const abrir = new Promise(resolve => { abriu = resolve; });
  globalThis.document = { ...doc, createElement: () => ({
    dataset: {}, addEventListener: (nome, fn) => { if (nome === 'click') clicar = fn; },
    querySelector: () => ({ focus() {} }),
  }) };
  globalThis.window.regiaoIdleTempoReal = { escolherArea: () => abriu(voltou) };
  try {
    const el = mostrarResultadoBatalha({
      origem: 'campanha-mini', venceu: false, save: saveComFormacao(),
      onVoltar() { voltou = true; },
    });
    assert.match(el.innerHTML, /data-rb-ir="afk">Caçadas AFK/);
    clicar({ target: { closest: () => ({ dataset: { rbIr: 'afk' } }) } });
    let timer;
    try {
      const resultado = await Promise.race([abrir, new Promise(resolve => { timer = setTimeout(resolve, 1000, false); })]);
      assert.equal(resultado, true);
    } finally { clearTimeout(timer); }
  } finally {
    globalThis.document = doc;
    globalThis.window.regiaoIdleTempoReal = antes;
  }
});

// Pós-batalha mostra também quanto HP cada inimigo tirou do time.
test('motor registra o dano dos inimigos sem mudar o placar dos aliados', () => {
  const a = u('a0', 'Brasinha'), i = u('i0', 'Sementil', 'i');
  const jogo = b([a], [i]);
  i.atk = 30;
  agir(jogo, i, { tipo: 'atacar', alvo: a.id });
  const resumo = resumoBatalha(jogo);
  assert.deepEqual(resumo.estatisticas.map((s) => s.id), ['a0']);
  const [ini] = resumo.estatisticasInimigos;
  assert.equal(ini.id, '1:i0');
  assert.equal(ini.nome, 'Sementil');
  assert.ok(ini.danoHp > 0, 'o golpe do inimigo entra no placar');
  assert.equal(ini.derrotadoNoFim, false);
});

test('resultado mostra o dano dos inimigos nos dois layouts, maiores primeiro', () => {
  const estatisticasInimigos = [
    { id: '1:i0', nome: 'Sementil', elemento: 'planta', danoHp: 40 },
    { id: '1:i1', nome: 'Brasinha', elemento: 'fogo', danoHp: 120, chefe: true, derrotadoNoFim: true },
  ];
  for (const origem of ['campanha-mini', undefined]) {
    const { innerHTML } = mostrarResultadoBatalha({
      venceu: true, origem, save: saveComFormacao(), premios: {},
      estatisticas: [{ id: 'a0', nome: 'Brasinha', dano: 9, danoHp: 9 }], estatisticasInimigos,
    });
    assert.match(innerHTML, /data-rb-inimigos/);
    assert.match(innerHTML, /160 HP no total/);
    assert.ok(innerHTML.indexOf('data-rb-inimigo="1:i1"') < innerHTML.indexOf('data-rb-inimigo="1:i0"'));
    assert.match(innerHTML, /rb-ini-chefe/);
  }
  const rapida = mostrarResultadoBatalha({ venceu: true, rapida: true, save: saveComFormacao(), premios: {}, estatisticasInimigos });
  assert.doesNotMatch(rapida.innerHTML, /data-rb-inimigos/);
});
