import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSave, MAX_SAVE_BYTES } from '../../../api/_lib/confusion-save-lib.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { criarBatalha, criarUnidade, criarRng, atorAtual, decidir, executar } from './regiao1-estrategia-regras.js';
import { avancarRelogioHunt, atualizarAtributosAliadoHunt, criarRngHunt, fotografarCombateHunt, restaurarCombateHunt, temSessaoHuntSalva } from './regiao1-idle-hunts-continuacao.js';
import { concluirCicloHuntIdle, obterHuntIdle } from './regiao1-idle-hunts-regras.js';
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
