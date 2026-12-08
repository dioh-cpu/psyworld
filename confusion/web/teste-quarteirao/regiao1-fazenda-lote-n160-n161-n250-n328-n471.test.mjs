import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial, sanitizarIdleProgressao, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle, calcularGanhoOffline, ouroTotalGanhoOffline } from './regiao1-idle.js';
import * as R from './regiao1-exp-regras.js';
import { FAB } from './regiao1-exp-dados.js';
import { gestaoDe, avancar, coletarTudo, candidatasObra, enfileirarObras, repetirUltimoLote, fabricarLote } from './regiao1-gestao-regras.js';
import { CAPITULOS_CAMPANHA_MINI } from './regiao1-campanha-mini-regras.js';

// Lote Fazenda (N160, N161, N250, N328, N471): o botão da Fazenda no HUD, o
// log do AFK sem o bônus da colheita, o sanitizador do bloco idle.exp.fab,
// os campos exp.fazenda/oficina/visitouCidade abrindo a Guilda e o
// desbloqueios.fazenda com Boolean(). Cada teste falha no HEAD e passa
// depois do fix; valores válidos passam intactos (só validação de tipo).
const fonteExpansao = () => readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
const fonteRegiao1 = () => readFileSync(new URL('./regiao1.js', import.meta.url), 'utf8');
const novo = (quests = {}) => ({ quests, desbloqueios: {}, recompensas: { gold: 0, diamantes: 0 }, idle: { equipe: [{ especie: 'Noctarn', nivel: 20, xp: 0, raridade: 3, forma: 'natural', uid: 'o0' }] } });
const T0 = 1_000_000;

// ---------- N160: botão da Fazenda no HUD ----------
test('N160: o CSS injetado não esconde mais #btn-fazenda com !important', () => {
  const css = fonteExpansao();
  assert.ok(!/#btn-fazenda[^{]*\{[^}]*display:\s*none\s*!important/.test(css), 'nenhuma regra !important pode esconder #btn-fazenda');
  assert.ok(!css.includes('#btn-fazenda, #btn-reinos'), '#btn-fazenda saiu da regra que esconde #btn-reinos e companhia');
});

test('N160: o handler do botão abre o painel via abrirMiniFazenda, não um diálogo', () => {
  const src = fonteRegiao1();
  const ini = src.indexOf("btnFazenda?.addEventListener('click'");
  assert.ok(ini >= 0, 'handler do #btn-fazenda existe');
  const bloco = src.slice(ini, src.indexOf('});', ini) + 3);
  assert.ok(bloco.includes('abrirMiniFazenda'), 'handler chama abrirMiniFazenda');
  assert.ok(!bloco.includes('abrirDialogo'), 'handler não abre mais o diálogo informativo');
});

// ---------- N161: log do AFK com o bônus da colheita ----------
function elementoFalso() {
  return {
    style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, addEventListener() {}, appendChild() {}, append() {},
    replaceChildren() {},
    // querySelector devolve um falso também: o controlador faz
    // el.querySelector('strong').textContent = ... sem guarda (N161).
    querySelector: () => elementoFalso(), querySelectorAll: () => [], remove() {}, focus() {},
    getContext: () => null,
  };
}
async function controladorAfk(t, save) {
  const anteriores = { document: globalThis.document, window: globalThis.window, Option: globalThis.Option };
  t.after(() => {
    for (const [chave, valor] of Object.entries(anteriores)) {
      if (valor === undefined) delete globalThis[chave]; else globalThis[chave] = valor;
    }
  });
  // O controlador usa `new Option(bioma)` no Atlas de Caça.
  globalThis.Option = class { constructor(texto) { this.textContent = texto; this.value = texto; } };
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  globalThis.document = {
    getElementById: () => elementoFalso(),
    createElement: () => elementoFalso(),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    documentElement: { style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} } },
    head: { appendChild() {} }, body: { appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } },
    visibilityState: 'visible',
  };
  const { criarControladorIdleUI } = await import('./regiao1-ui-idle.js');
  return criarControladorIdleUI({
    getSave: () => save,
    salvar: () => {},
    mostrarToast: () => {},
    abrirModal: () => {}, fecharModal: () => {},
  });
}

test('N161: coletar o AFK loga o ouro total (gold + 4×colheitaFazenda)', async (t) => {
  const agora = Date.now();
  const s = criarEstadoInicial();
  s.desbloqueios.fazenda = true;
  const idle = garantirEstadoIdle(s, agora);
  // 60min30s fora: o resumo recomputado por verificarGanhoOffline (Date.now
  // real) cai no mesmo minuto que o pré-computado aqui — sem flakiness.
  idle.ultimoTickMs = agora - (60 * 60000 + 30000);
  // Mesmo nvMed do contextoAfkDoCapitulo do controlador (capítulo 1): o ouro
  // do resumo depende do nível da área.
  const faixa = CAPITULOS_CAMPANHA_MINI[0]?.faixaNivel || [1, 1];
  const nvMed = Math.round((faixa[0] + faixa[1]) / 2);
  const resumo = calcularGanhoOffline(s, nvMed, agora, () => 0.5);
  assert.ok(resumo && resumo.colheitaFazenda > 0, 'o resumo precisa ter colheita da Fazenda para o teste valer');
  const esperado = ouroTotalGanhoOffline(resumo);
  assert.ok(esperado > resumo.gold, 'o total com bônus é maior que o gold puro');
  const ui = await controladorAfk(t, s);
  ui.verificarGanhoOffline(true);
  assert.equal(ui.coletarGanhoOfflinePendente(), true);
  const log = garantirEstadoIdle(s).logs.at(-1);
  assert.match(log.texto, /AFK coletado/);
  assert.ok(log.texto.includes(`+${esperado}g`), `log mostra +${esperado}g, não só +${resumo.gold}g: ${log.texto}`);
});

// ---------- N250: sanitizador do bloco idle.exp.fab ----------
test('N250: fab não-objeto vira {} (o fabEstado recria os defaults)', () => {
  assert.deepEqual(sanitizarIdleProgressao({ exp: { fab: 'x' } }).exp.fab, {});
  assert.deepEqual(sanitizarIdleProgressao({ exp: { fab: 42 } }).exp.fab, {});
  assert.deepEqual(sanitizarIdleProgressao({ exp: { fab: null } }).exp.fab, {});
});

test('N250(a): fab.materiais string vira {} e o fabEstado restaura os iniciais (N380)', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { materiais: 'x' } } }).exp.fab;
  assert.deepEqual(out.materiais, {});
  const s = novo(); s.idle.exp = { fab: out };
  assert.deepEqual(R.fabEstado(s).materiais, FAB.inicial);
});

test('N250(b): fab.profissoes string vira {} e coletarTudo não lança', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { profissoes: 'x' } } }).exp.fab;
  assert.deepEqual(out.profissoes, {});
  const s = novo(); s.idle.exp = { fab: { materiais: { ...FAB.inicial }, estruturas: { cur: { tipo: 'curral', nivel: 1 } }, profissoes: 'x', gestao: {} } };
  const fab = R.fabEstado(s);
  assert.deepEqual(fab.profissoes, {});
  const g = gestaoDe(fab, T0);
  g.producao.cur = { desde: T0, acum: 10 };
  const r = coletarTudo(fab, FAB, T0 + 1000);
  assert.ok(r.recebido.leite >= 0);
  assert.equal(typeof fab.profissoes.fazenda, 'number');
});

test('N250(c): fab.estruturas string vira {} e avancar com obra concluída não lança', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { estruturas: 'x' } } }).exp.fab;
  assert.deepEqual(out.estruturas, {});
  const s = novo(); s.idle.exp = { fab: { materiais: { ...FAB.inicial }, estruturas: 'x', profissoes: {}, gestao: {} } };
  const fab = R.fabEstado(s);
  assert.deepEqual(fab.estruturas, {});
  fab.gestao.obras.push({ id: 'cur-1', loc: 'cur', tipo: 'curral', nivel: 1, inicio: T0, fimEm: T0 + 1000, custo: {} });
  const ev = avancar(fab, FAB, T0 + 2000);
  assert.equal(ev.concluidas.length, 1);
  assert.equal(fab.estruturas.cur.nivel, 1);
});

test('N250(d): fab.gestao e seus sub-campos string viram os defaults; avancar não lança', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { gestao: 'x' } } }).exp.fab;
  assert.equal(Array.isArray(out.gestao.obras), true);
  assert.deepEqual(out.gestao.fabricacao, []);
  assert.deepEqual(out.gestao.log, []);
  const out2 = sanitizarIdleProgressao({ exp: { fab: { gestao: { obras: 'x', producao: 'x', fabricacao: 'x', log: 'x', itens: 'x', ultimoLote: 'x' } } } }).exp.fab;
  assert.deepEqual(out2.gestao.obras, []);
  assert.deepEqual(out2.gestao.producao, {});
  assert.deepEqual(out2.gestao.fabricacao, []);
  assert.deepEqual(out2.gestao.log, []);
  assert.deepEqual(out2.gestao.itens, {});
  assert.equal(out2.gestao.ultimoLote, null);
  // Mesmo sem passar pelo sanitizador, gestaoDe endurecido não lança.
  const s = { materiais: {}, estruturas: {}, profissoes: {}, gestao: 'x' };
  assert.doesNotThrow(() => avancar(s, FAB, T0));
  assert.equal(Array.isArray(gestaoDe(s).obras), true);
});

test('N250(e): ultimoLote corrompido vira null; receita desconhecida não quebra repetir/fabricar', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { gestao: { ultimoLote: { receita: 42, qtd: 'x' } } } } }).exp.fab;
  assert.equal(out.gestao.ultimoLote, null);
  const valido = sanitizarIdleProgressao({ exp: { fab: { gestao: { ultimoLote: { receita: 'tonico', qtd: '2' } } } } }).exp.fab;
  assert.deepEqual(valido.gestao.ultimoLote, { receita: 'tonico', qtd: 2 });
  // A guarda no render da Oficina (regiao1-expansao.js:1860) mostra o id em vez de lançar.
  assert.ok(fonteExpansao().includes('?.nome || g.ultimoLote.receita'), 'aba Oficina usa ?.nome com fallback para o id da receita');
  // Repetir lote desconhecido recusa em vez de lançar.
  const s = novo(); s.idle.exp = { fab: { materiais: { ...FAB.inicial }, estruturas: {}, profissoes: {}, gestao: { ultimoLote: { receita: 'inexistente', qtd: 1 } } } };
  assert.deepEqual(repetirUltimoLote(R.fabEstado(s), FAB, T0), { ok: false, motivo: 'Receita desconhecida.' });
});

test('N250(f): obra com tipo desconhecido conclui sem lançar; o toast usa o id como fallback', () => {
  const s = { materiais: {}, estruturas: {}, profissoes: {}, gestao: {} };
  const g = gestaoDe(s, T0);
  g.obras.push({ id: 'x-1', loc: 'cur', tipo: 'inexistente', nivel: 1, inicio: T0, fimEm: T0 + 1000, custo: {} });
  const ev = avancar(s, FAB, T0 + 2000);
  assert.equal(ev.concluidas.length, 1);
  assert.equal(ev.concluidas[0].tipo, 'inexistente');
  assert.ok(fonteExpansao().includes("?.nome || o.tipo"), 'toast do relógio usa ?.nome com fallback para o tipo da obra');
});

test('N250(g): elemento null em fab.estruturas não lança em gestaoDe nem em avancar', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { estruturas: { cur: null, api: 'x', gal: { tipo: 'galinheiro', nivel: 1 } } } } }).exp.fab;
  assert.deepEqual(out.estruturas, { gal: { tipo: 'galinheiro', nivel: 1 } });
  const s = { materiais: {}, estruturas: { cur: null }, profissoes: {}, gestao: {} };
  assert.doesNotThrow(() => gestaoDe(s, T0));
  assert.doesNotThrow(() => avancar(s, FAB, T0 + 1000));
});

test('N250(h): nivel string não bloqueia a evolução como nível máximo falso', () => {
  const out = sanitizarIdleProgressao({ exp: { fab: { estruturas: { cur: { tipo: 'curral', nivel: '2' } } } } }).exp.fab;
  assert.deepEqual(out.estruturas.cur, { tipo: 'curral', nivel: 2 });
  // Mesmo sem passar pelo sanitizador, candidatasObra coage o nível.
  const s = { materiais: {}, estruturas: { cur: { tipo: 'curral', nivel: '2' } }, profissoes: {}, gestao: {} };
  const cand = candidatasObra(s, FAB).find((c) => c.loc === 'cur');
  assert.equal(cand.maximo, undefined);
  assert.equal(cand.nivel, 3);
});

test('N250: fab válido passa intacto pelo sanitizador', () => {
  const fab = {
    materiais: { fibra: 5, cristal: 2 },
    estruturas: { cur: { tipo: 'curral', nivel: 2 } },
    trabalho: { cur: 'o1' },
    profissoes: { fazenda: 10 },
    gestao: { obras: [], producao: { cur: { desde: T0, acum: 3 } }, itens: { tonico: 1 }, fabricacao: [], ultimoLote: { receita: 'tonico', qtd: 2 }, log: [{ id: 1, em: T0, t: 'x' }], seq: 1, ts: T0 },
  };
  const out = sanitizarIdleProgressao({ exp: { fab } }).exp.fab;
  assert.equal(out.materiais.fibra, 5);
  assert.equal(out.materiais.cristal, 2);
  assert.deepEqual(out.estruturas.cur, { tipo: 'curral', nivel: 2 });
  assert.equal(out.trabalho.cur, 'o1');
  assert.equal(out.profissoes.fazenda, 10);
  assert.deepEqual(out.gestao.ultimoLote, { receita: 'tonico', qtd: 2 });
  assert.equal(out.gestao.itens.tonico, 1);
});

// ---------- N328: exp.fazenda/oficina/visitouCidade string ----------
test('N328: exp.fazenda/oficina/visitouCidade string NÃO abrem a Guilda; true legítimo abre', () => {
  const aberta = (exp) => { const s = novo(); s.idle.exp = exp; return R.aberto(s, 'guilda'); };
  assert.equal(aberta({ fazenda: 'x' }), false);
  assert.equal(aberta({ oficina: 'x' }), false);
  assert.equal(aberta({ visitouCidade: 'x' }), false);
  assert.equal(aberta({}), false);
  assert.equal(aberta({ fazenda: false, oficina: false, visitouCidade: false }), false);
  assert.equal(aberta({ fazenda: true }), true);
  assert.equal(aberta({ oficina: true }), true);
  assert.equal(aberta({ visitouCidade: true }), true);
});

test('N328: expDe normaliza os três campos para booleano (string numérica não vira true)', () => {
  const s = novo(); s.idle.exp = { fazenda: 'x', oficina: 'x', visitouCidade: 'x' };
  const e = R.expDe(s);
  assert.equal(e.fazenda, false);
  assert.equal(e.oficina, false);
  assert.equal(e.visitouCidade, false);
  const s2 = novo(); s2.idle.exp = { fazenda: true, oficina: true, visitouCidade: true };
  const e2 = R.expDe(s2);
  assert.equal(e2.fazenda, true);
  assert.equal(e2.oficina, true);
  assert.equal(e2.visitouCidade, true);
});

// ---------- N471: desbloqueios.fazenda com Boolean() ----------
test('N471: desbloqueios.fazenda string NÃO vira true no load; true legítimo passa', () => {
  const carregar = (fazenda) => desserializarEstado(serializarEstado({ ...criarEstadoInicial(), desbloqueios: { fazenda, corrida: false } })).desbloqueios.fazenda;
  assert.equal(carregar('x'), false);
  assert.equal(carregar(1), false);
  assert.equal(carregar(false), false);
  assert.equal(carregar(true), true);
});
