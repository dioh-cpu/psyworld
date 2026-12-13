import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSave, MAX_SAVE_BYTES } from '../../../api/_lib/confusion-save-lib.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { criarBatalha, criarUnidade, criarRng, atorAtual, decidir, executar } from './regiao1-estrategia-regras.js';
import { avancarRelogioHunt, atualizarAtributosAliadoHunt, criarRngHunt, fotografarCombateHunt, restaurarCombateHunt, temSessaoHuntSalva } from './regiao1-idle-hunts-continuacao.js';
import { concluirCicloHuntIdle, obterHuntIdle, compactarPremiosHunt, acumularPremiosHunt } from './regiao1-idle-hunts-regras.js';
import { garantirEstadoIdle } from './regiao1-idle.js';

test('relógio preserva backlog em lotes e para no turno real da derrota', () => {
  const runtime = { marca: 1000, velocidade: 1 };
  let turnos = 0;
  const tick = () => ++turnos < 7;
  assert.deepEqual(avancarRelogioHunt(runtime, 9000, tick, 3), { passos: 3, pendente: true });
  assert.equal(runtime.marca, 2950);
  assert.deepEqual(avancarRelogioHunt(runtime, 9000, tick, 3), { passos: 3, pendente: true });
  assert.deepEqual(avancarRelogioHunt(runtime, 9000, tick, 3), { passos: 1, pendente: false });
  assert.equal(runtime.marca, 5550);
});

test('snapshot serializado recompõe árvore, HP, cooldown, Auto e RNG; combate replicado da mesma onda', () => {
  const r = criarRng(42);
  const c = {};
  const r0 = criarRngHunt(c, 'rngCombate', 42);
  assert.deepEqual(Array.from({ length: 20 }, r), Array.from({ length: 20 }, r0));
  const save = criarEstadoInicial();
  const a = criarUnidade({ id:'a0', especie:'Gotalume', nivel:24, lado:'a', curvaNivelMiniPiloto:true });
  a.autoHabilidadesBloqueadas = new Set(['veu_gelado']);
  a.hp -= 19;
  const gerar = n => Array.from({ length: 2 }, (_, i) => criarUnidade({
    id:'w'+n+'_'+i, especie:'Tatuveludo', nivel:3, lado:'i', curvaNivelMiniPiloto:true,
  }));
  const ondasA = [], ondasB = [];
  const endless = { inicio: 1, gerar, aoVencer:n => ondasA.push(n) };
  const b = criarBatalha([a], gerar(1), { campanhaMini:true, endless });
  b.rngCampo = r0;
  const executarNTurnos = (bt, rng, n) => { for (let i = 0; i < n && !bt.fim; i++) { const u = atorAtual(bt); if (u) executar(bt, decidir(bt,u,rng),rng); } };
  executarNTurnos(b,r0,3);
  save.idle = { huntSessao:{ versao:1, contaUid:null, huntId:'hunt:1-1:fogo', combate:fotografarCombateHunt(b), rngCombate:c.rngCombate } };
  const salvo = desserializarEstado(serializarEstado(save));
  assert.equal(temSessaoHuntSalva(salvo), true);
  const sc = salvo.idle.huntSessao;
  const retomada = restaurarCombateHunt(sc.combate, { inicio:1, gerar, aoVencer:n => ondasB.push(n) });
  assert.equal(retomada.ordem.find(u => u.id === 'a0'), retomada.aliados[0]);
  assert.ok(retomada.aliados[0].autoHabilidadesBloqueadas.has('veu_gelado'));
  assert.equal(retomada.aliados[0].hp, b.aliados[0].hp);
  const r1 = criarRngHunt(sc, 'rngCombate', 42);
  retomada.rngCampo = r1;
  ondasA.length = 0;
  executarNTurnos(b,r0,70); executarNTurnos(retomada,r1,70);
  assert.deepEqual(fotografarCombateHunt(b), fotografarCombateHunt(retomada));
  assert.deepEqual(ondasA, ondasB);
  assert.ok(ondasB.length);
  assert.equal(c.rngCombate, sc.rngCombate);
});

test('nível aliado aplica atributos sem curar proporção, reviver, reiniciar efeitos ou recarga', () => {
  const u = { nivel:4, hp:21, hpMax:100, atk:5, efeitos:{ sono:{} }, cd:[1,0,2], velBonus:2 };
  const antigo = { ...u };
  const prox = { nivel:5, hpMax:145, atk:9, def:7, velocidadeNivel:110 };
  assert.equal(atualizarAtributosAliadoHunt(u, prox), true);
  assert.equal(u.hp, 30);
  assert.ok(u.hp / u.hpMax <= antigo.hp / antigo.hpMax);
  assert.equal(u.efeitos, antigo.efeitos);
  assert.equal(u.cd, antigo.cd);
  assert.equal(u.atk, prox.atk);
  assert.equal(atualizarAtributosAliadoHunt(u, prox), false);
  assert.equal(atualizarAtributosAliadoHunt({ ...u, hp:0 }, { ...prox, nivel:6 }), true);
  const caido = { ...u, hp:0 };
  atualizarAtributosAliadoHunt(caido, { ...prox, nivel:6 });
  assert.equal(caido.hp, 0);
});

test('uma onda paga credita XP aos participantes originais e não ao time ativo após trocar formação', () => {
  const save = criarEstadoInicial();
  const idle=garantirEstadoIdle(save);
  idle.equipe = [{ uid:'hunt',especie:'Gotalume',nivel:1,xp:0 }, { uid:'atual',especie:'Sementil',nivel:1,xp:0 }];
  idle.formacao = ['atual',null,null,null];
  const r = concluirCicloHuntIdle(save, obterHuntIdle('hunt:1-1:fogo'), { venceu:true }, { uidsFormacao:['hunt'], rng:()=>.9, batalhaId:'recibo-hunt-formacao' });
  assert.equal(idle.equipe[0].xp,r.premios.xpFormacao);
  assert.equal(idle.equipe[1].xp,0);
});

test('save da Hunt passa pela validação da nuvem sem perder o estado de combate', () => {
  const save = criarEstadoInicial();
  const a = criarUnidade({ id:'a0', especie:'Vaelirion', nivel:25, lado:'a', curvaNivelMiniPiloto:true });
  a.autoHabilidadesBloqueadas = new Set(['veu_gelado']);
  const gerar = n => [criarUnidade({ id:'w'+n, especie:'Tatuveludo', nivel:3, lado:'i', curvaNivelMiniPiloto:true })];
  const endless = { inicio:1, gerar, aoVencer:()=>true };
  const b = criarBatalha([a], gerar(1), { campanhaMini:true, endless });
  const c = {}, rng = criarRngHunt(c, 'rngCombate', 42);
  b.rngCampo = rng;
  for (let n=0;n<130&&!b.fim;n++) {
    const at = atorAtual(b);
    if (at) executar(b, decidir(b,at,rng),rng);
  }
  const foto = fotografarCombateHunt(b);
  save.idle = { huntSessao: { versao:1, contaUid:null, huntId:'hunt:1-1:fogo', marca:85000, combate:foto, rngCombate:c.rngCombate } };
  const payload = { ...JSON.parse(serializarEstado(save)), game:'confusion-waves' };
  assert.ok(Buffer.byteLength(JSON.stringify(payload)) < MAX_SAVE_BYTES / 4);
  const validado = validateSave(payload);
  assert.equal(validado.ok, true, validado.error);
  const retomada = restaurarCombateHunt(desserializarEstado(JSON.stringify(validado.save)).idle.huntSessao.combate, endless);
  assert.ok(retomada);
  assert.deepEqual(fotografarCombateHunt(retomada), foto);
});

test('N307/N322/N326: a retomada limpa apenas a Hunt órfã ou com equipe inutilizável e preserva AFK', async (t) => {
  const { iniciarIdleHunts } = await import('./regiao1-idle-hunts-ui.js');
  const docAnterior = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    getElementById: () => ({ addEventListener() {} }),
  } });
  t.after(() => docAnterior ? Object.defineProperty(globalThis, 'document', docAnterior) : delete globalThis.document);
  const save = criarEstadoInicial();
  garantirEstadoIdle(save, 1_000);
  const anterior = save.idle.ultimoTickMs;
  let gravacoes = 0;
  const hunts = iniciarIdleHunts({ getSave: () => save, salvar: () => gravacoes++, tela: {} });
  const huntIdReal = obterHuntIdle('hunt:1-1:fogo')?.id;
  assert.ok(huntIdReal);
  const aliado = { especie: 'Gotalume' };
  const quebrado = { aliados:[null], inimigos:[], esperaI:[], ordem:[], shiniesReais:[], fila:[] };
  for (const [huntId, aliados, combate] of [['hunt:aposentada', [aliado]], [huntIdReal, [null]], [huntIdReal, [aliado], quebrado]]) {
    save.idle.huntSessao = { versao: 1, contaUid: null, huntId, aliados, combate, marca: 1_000 };
    assert.ok(temSessaoHuntSalva(save));
    assert.equal(hunts.retomar(), false);
    assert.equal(save.idle.huntSessao, undefined);
    assert.equal(save.idle.ultimoTickMs, anterior);
  }
  assert.equal(gravacoes, 3);
});

test('N327: recibo de caçada não quebra por referência antiga de XP malformada', async () => {
  const { medirXpResultadoHunt } = await import('./regiao1-idle-hunts-ui.js');
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  save.idle.equipe = [{ uid:'a1', especie:'Sementil', nivel:1, xp:30 }];
  assert.deepEqual(medirXpResultadoHunt(save, 'avariado'), []);
  const dados = medirXpResultadoHunt(save, [null, { uid:'a1', xp:10, nivel:1, progresso:0 }]);
  assert.equal(dados.length, 1);
  assert.equal(dados[0].ganho, 20);
});

test('N259: normalizar resumo antigo corrige recipientes, preserva números e não mexe nos créditos', () => {
  const zerado = compactarPremiosHunt('resumo inválido');
  assert.equal(zerado.ouro, 0);
  const resumo = compactarPremiosHunt({
    ouro: '15', doces: 3, essencias: { par: 'Fogo e Elétrico', menor: '4' },
    pocoes: [], reliquiasAgrupadas: [null, { parte:'anel', qtd:'2' }],
    reliquiasSemVaga: 'inválido', ovosComunsPorEspecie: 42,
  });
  const r = acumularPremiosHunt(resumo, { ouro: 2, xpPasse: 3, essencias:{ menor: 1 }, ovos: 1, ovoComum:'Sementil' });
  assert.equal(r.ouro, 17);
  assert.equal(r.doces, 3);
  assert.equal(r.xpPasse, 3);
  assert.deepEqual(r.essencias, { par:'Fogo e Elétrico', menor:5 });
  assert.deepEqual(r.ovosComunsPorEspecie,{ Sementil:1 });
  assert.deepEqual(r.reliquiasAgrupadas,[{ parte:'anel', qtd:2 }]);
});

test('N219: retomada avisa se o navegador não liberar a caçada nesta aba', async t => {
  const { iniciarIdleHunts } = await import('./regiao1-idle-hunts-ui.js');
  for (const [chave, valor] of Object.entries({
    document: { getElementById: () => ({ addEventListener() {} }) },
    navigator: { locks: { request: async (_nome, _opcoes, fn) => fn(null) } },
  })) {
    const antes = Object.getOwnPropertyDescriptor(globalThis, chave);
    Object.defineProperty(globalThis, chave, { configurable:true, value:valor });
    t.after(() => antes ? Object.defineProperty(globalThis, chave, antes) : delete globalThis[chave]);
  }
  const save = criarEstadoInicial();
  garantirEstadoIdle(save, 1_000);
  const a = criarUnidade({ id:'a0', especie:'Gotalume', nivel:10, lado:'a' });
  const ei = criarUnidade({ id:'i0', especie:'Tatuveludo', nivel:1, lado:'i' });
  const combate = fotografarCombateHunt(criarBatalha([a], [ei], { campanhaMini:true }));
  const s = save.idle.huntSessao = { versao:1, contaUid:null, huntId:'hunt:1-1:fogo',
    aliados:[{ especie:'Gotalume' }], marca:1_000, combate };
  const avisos = [];
  const hunts = iniciarIdleHunts({ getSave: () => save, mostrarToast: texto => avisos.push(texto),
    salvar: () => assert.fail('não gravar se a outra aba estiver usando a caçada'), tela: {} });
  assert.equal(hunts.retomar(), true);
  await new Promise(setImmediate);
  assert.ok(avisos[0]?.includes('nesta aba'));
  assert.equal(save.idle.huntSessao, s);
  assert.equal(save.idle.ultimoTickMs, 1_000);
});

test('N338: abate confirmado na caçada conta na diária do próprio dia', async () => {
  const { registrarAbateParaDiariaHunt } = await import('./regiao1-idle-hunts-ui.js');
  const s = criarEstadoInicial();
  const hoje = 86400000 * 100 + 1000;
  const idle = garantirEstadoIdle(s, hoje);
  idle.diarias = { dia:100, itens:[{ tipo:'abates', meta:2, progresso:0 }] };
  assert.equal(registrarAbateParaDiariaHunt(s, hoje - 2000, hoje), false);
  assert.equal(registrarAbateParaDiariaHunt(s, hoje - 300, hoje), true);
  assert.equal(registrarAbateParaDiariaHunt(s, hoje, hoje), true);
  assert.equal(registrarAbateParaDiariaHunt(s, hoje, hoje), false);
  assert.equal(idle.diarias.itens[0].progresso, 2);
});

test('N338: a arena encaminha abates minimizados somente à Hunt e não paga patrulha em segundo plano', async () => {
  const { readFile } = await import('node:fs/promises');
  const arena = await readFile(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
  const ui = await readFile(new URL('./regiao1-idle-hunts-ui.js', import.meta.url), 'utf8');
  assert.match(arena, /if \(cont\) c\.endless\.aoAbater\(\{[\s\S]*?emFundo: emSegundoPlano[\s\S]*?else if \(!emSegundoPlano\) c\.endless\.aoAbater/);
  assert.match(ui, /const ganhos = emFundo \? \{\} : creditarMateriaisPatrulha\(save\)/);
});


test('remontar a arena elimina apenas o clipe do Enxame que venceu na aba oculta', async () => {
  const { removerEnxamesOrfaos } = await import('./regiao1-batalha-tela.js');
  const clip = id => ({
    dataset: { enxame: id },
    pausado: false, removido: false,
    pause() { this.pausado = true; },
    remove() { this.removido = true; },
  });
  const ativo = clip('9'), expirado = clip('8');
  const campo = { querySelectorAll: sel => {
    assert.equal(sel, 'video[data-enxame]');
    return [ativo, expirado].filter(v => !v.removido);
  }};
  removerEnxamesOrfaos(campo, [{ id: 9 }]);
  assert.equal(ativo.pausado, false);
  assert.equal(ativo.removido, false);
  assert.equal(expirado.pausado, true);
  assert.equal(expirado.removido, true);
  removerEnxamesOrfaos(campo);
  assert.equal(ativo.removido, true);
});

test('encerrar batalha minimizada em silêncio retira o indicador e não chama onFim', async () => {
  const { criarTelaBatalha } = await import('./regiao1-batalha-tela.js');
  const anexados = [];
  class No {
    constructor() {
      this.dataset = {}; this.style = { setProperty() {} }; this.nodes = new Map();
      this.classList = { add() {}, remove() {}, toggle() {} };
    }
    getAttribute() { return null; }
    removeAttribute() {}
    hasAttribute() { return false; }
    toggleAttribute() {}
    setAttribute() {}
    addEventListener() {}
    append(...itens) { anexados.push(...itens); }
    appendChild(x) { this.append(x); }
    querySelector(s) { if (!this.nodes.has(s)) this.nodes.set(s, new No()); return this.nodes.get(s); }
    querySelectorAll() { return []; }
    prepend() {}
    getAnimations() { return []; }
    load() {}
    pause() {}
    play() { return Promise.resolve(); }
  }
  const winAntes = globalThis.window, docAntes = globalThis.document;
  globalThis.window = {};
  globalThis.document = { createElement: () => new No(), getElementById: () => new No(), addEventListener() {}, head: new No(), body: new No() };
  let tela;
  try {
    let avisos = 0;
    tela = criarTelaBatalha();
    tela.abrir({ titulo: 'Teste', aliados: [{ especie: 'Brasinha', nivel: 10 }],
      inimigos: [['Sementil', 7, 'planta']], iniciarMinimizada: true, onFim: () => avisos++ });
    const indicador = anexados.find(el => el.id === 'tela-ind');
    assert.equal(indicador.style.display, 'flex');
    assert.equal(tela.minimizada(), true);
    tela.encerrarSilencioso();
    assert.equal(indicador.style.display, 'none');
    assert.equal(tela.minimizada(), false);
    assert.equal(tela.ativa(), false);
    assert.equal(avisos, 0);
  } finally {
    tela?.encerrarSilencioso();
    if (winAntes === undefined) delete globalThis.window; else globalThis.window = winAntes;
    if (docAntes === undefined) delete globalThis.document; else globalThis.document = docAntes;
  }
});

test('N326: snapshot com elemento null nos arrays retorna null em vez de lançar', () => {
  const base = { aliados:[{id:'a0',kit:[],hpMax:10}], inimigos:[], esperaI:[], ordem:['a0'], shiniesReais:[], fila:[] };
  assert.ok(restaurarCombateHunt(structuredClone(base), null));
  for (const campo of ['aliados','inimigos','esperaI','shiniesReais']) {
    const foto = structuredClone(base); foto[campo] = [null];
    assert.equal(restaurarCombateHunt(foto, null), null, campo);
  }
});

test('N382: snapshot após reforço restaura (caído substituído não invalida a sessão)', () => {
  const u = (id, especie, lado, nivel) => criarUnidade({ id, especie, nivel, lado });
  const aliados = [0, 1, 2, 3].map(i => u(`a${i}`, 'Noctarn', 'a', 40));
  const inimigos = [0, 1, 2, 3, 4, 5].map(i => u(`i${i}`, 'Brotavel', 'i', 3));
  const b = criarBatalha(aliados, inimigos);
  assert.equal(atorAtual(b).id, 'a0');
  inimigos[0].hp = 1;
  executar(b, { tipo: 'atacar', alvo: 'i0' }, () => 0.5);
  assert.equal(b.evento?.reforco?.entra, 'i4');
  const foto = fotografarCombateHunt(b);
  assert.ok(!foto.ordem.includes('i0'), 'id do caído substituído não vai para o snapshot');
  const retomada = restaurarCombateHunt(structuredClone(foto), null);
  assert.ok(retomada, 'sessão com reforço precisa restaurar, não retornar null');
  assert.deepEqual(retomada.ordem.map(x => x.id), foto.ordem);
  assert.equal(retomada.inimigos[0].id, 'i4');
  // Snapshot antigo (antes do fix) com o id órfão em ordem também restaura.
  const antiga = structuredClone(foto);
  antiga.ordem.splice(4, 0, 'i0');
  const resgatada = restaurarCombateHunt(antiga, null);
  assert.ok(resgatada);
  assert.ok(!resgatada.ordem.some(x => x.id === 'i0'));
});
