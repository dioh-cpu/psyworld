import test from 'node:test';
import assert from 'node:assert/strict';
import { OVOS_DROP_CFG, tentarOvoBrilhanteDerrotado, ehOvoBrilhanteCombate } from './regiao1-ovos-regras.js';
import { concluirFaseCampanhaMini, batalhaRapidaCampanhaMini, campanhaMiniDe } from './regiao1-campanha-mini-regras.js';
import { criarBatalha, criarUnidade, resumoBatalha, executar } from './regiao1-estrategia-regras.js';
import { incubarOvo, chocarProntos } from './regiao1-incubadora-regras.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, resolverAbateAuto } from './regiao1-idle.js';
import { MUTACAO_CFG } from './regiao1-mutacao-regras.js';
const agoraMs = Date.UTC(2026, 0, 12), save = () => ({ idle: {}, recompensas: { xp: 0, gold: 0, diamantes: 0 } });

test('a chance é exatamente 10%; ovo creditado é da espécie e sem essência', () => {
  const s = save();
  assert.equal(OVOS_DROP_CFG.brilhanteDerrotado, 0.10);
  assert.equal(tentarOvoBrilhanteDerrotado(s, 'Xistolim', { rng: () => 0.1, agoraMs }), null);
  assert.ok(!s.idle.mochila);
  const o = tentarOvoBrilhanteDerrotado(s, 'Tatuveludo', { rng: () => 0.099999, agoraMs });
  assert.deepEqual(o, { especie: 'Tatuveludo', forma: 'natural', shiny: true, origem: 'shiny-derrotado', obtidoEm: agoraMs });
  assert.deepEqual(s.idle.mochila.ovos, [o]);
});

test('combate conserva os shinies reais das ondas encerradas e exclui a paleta de prévia', () => {
  const ali = criarUnidade({ id: 'a1', especie: 'Brasinha', lado: 'a', nivel: 200 });
  const alvo = (id, especie, real) => Object.assign(criarUnidade({ id, especie, lado: 'i', nivel: 1 }),
    { hp: 1, brilhante: true, brilhanteReal: real, especieOvoBrilhante: especie });
  const b = criarBatalha([ali], [alvo('w1','Xistolim',true), alvo('preview','Tatuveludo',false)], {
    ondas: [[alvo('w2','Fanalino',true)]], campanhaMini: true,
  });
  for (let i = 0; i < 6 && !b.fim; i++) executar(b, { tipo: 'atacar' }, () => 0.5);
  assert.equal(b.fim, 'vitoria');
  assert.deepEqual(resumoBatalha(b).shiniesDerrotados, [{ id:'w1',especie:'Xistolim' },{ id:'w2',especie:'Fanalino' }]);
});

test('Mini usa um drop por abate real único em vitória; derrota, callback repetido e rápida não pagam', () => {
  const s = save(), shiniesDerrotados = [{ id: 'i0', especie: 'Xistolim' }, { id: 'i0', especie: 'Xistolim' }, { id: 'w2_0', especie: 'Tatuveludo' }];
  const dados = { venceu: false, classes: {}, elementos: {}, shiniesDerrotados };
  const jogar = (id, venceu, rng = () => 0) => concluirFaseCampanhaMini(s, '1-1', { ...dados, venceu }, { batalhaId: id, agoraMs, rng });
  assert.equal(jogar('perdeu', false).premios.ovosBrilhantes, undefined);
  const r = jogar('vit', true);
  assert.deepEqual(r.premios.ovosBrilhantes, ['Xistolim','Tatuveludo']);
  assert.equal(jogar('vit', true, () => { throw Error('callback já pago'); }).jaPago, true);
  assert.equal(s.idle.mochila.ovos.filter(ehOvoBrilhanteCombate).length, 2);
  campanhaMiniDe(s).fases['1-1'].estrelas = 3;
  campanhaMiniDe(s).ticketsBatalhaRapida = 1;
  assert.equal(batalhaRapidaCampanhaMini(s, '1-1', { agoraMs, rng: () => 0 }).ok, true);
  assert.equal(s.idle.mochila.ovos.filter(ehOvoBrilhanteCombate).length, 2);
});

test('Mochila/Incubadora choca espécie Shiny garantida sem usar Fazenda; breeding e banner não mudam', () => {
  const s = criarEstadoInicial();
  const ovo = tentarOvoBrilhanteDerrotado(s, 'Xistolim', { rng: () => 0, agoraMs });
  const r = incubarOvo(s, 0, agoraMs);
  assert.equal(r.naHora, false);
  assert.equal(r.incubado.ovo, ovo);
  const [nascido] = chocarProntos(s, r.incubado.fim, () => { throw Error('não rerrola mutação/shiny'); });
  assert.equal(nascido.onirico.especie, 'Xistolim');
  assert.equal(nascido.onirico.shiny, true);
  assert.equal(nascido.onirico.origem, ovo.origem);
  assert.deepEqual(s.idle.mochila.ovos, []);
  assert.equal(MUTACAO_CFG.chancesShiny.reproducao, 0.01);
  assert.equal(MUTACAO_CFG.chancesShiny.banner, 0.003);
});

test('Caça ativa usa a espécie exata do abate identificado e impede duplicar o ovo', () => {
  const s = criarEstadoInicial(), idle = garantirEstadoIdle(s, agoraMs);
  idle.autoCaca.coletarOvos = false;
  const mon = { especie: 'Xistolim', nivel: 1, derrotaId: 'shiny-auto-q1' };
  const r = resolverAbateAuto(s, mon, () => 0, agoraMs);
  assert.equal(r.ovoBrilhante.especie, 'Xistolim');
  assert.equal(resolverAbateAuto(s, mon, () => 0, agoraMs).ovoBrilhante, null);
  assert.equal(s.idle.mochila.ovos.filter(ehOvoBrilhanteCombate).length, 1);
});

test('liquidantes jogados de três Torres e Calabouço pagam uma única vez; derrota e Rápida não pagam', async () => {
  const T = await import('./regiao1-torres-regras.js');
  const E = await import('./regiao1-torre-estrelas-regras.js');
  const C = await import('./regiao1-calaboucos-regras.js');
  const funcoes = [
    (s,r,o) => T.concluirAndarTorreElemental(s,'mare',1,r,o),
    (s,r,o) => {
      T.iniciarAndarTorreUnica(s,'abismo',1,o);
      return T.concluirAndarTorreUnica(s,'abismo',1,r,o);
    },
    (s,r,o) => E.concluirAndarTorreEstrelas(s,1,1,r,o),
    (s,r,o) => C.concluirCalaboucoNivel(s,'gruta-mares',1,r,o),
  ];
  for (const concluir of funcoes) {
    const s = criarEstadoInicial();
    garantirEstadoIdle(s, agoraMs);
    s.idle.campanhaMini = { capitulosConcluidos: { 4: true, 10: true } };
    const resumo = { venceu: true, todosVivos: true, shiniesDerrotados: [{ id:'i2',especie:'Xistolim' }] };
    const op = { agoraMs, rng: () => 0, batalhaId:'v-test' };
    assert.equal(concluir(s,{...resumo,venceu:false},{...op,batalhaId:'derrota-test'}).premios.ovosBrilhantes,undefined);
    const r = concluir(s,resumo,op);
    assert.deepEqual(r.premios.ovosBrilhantes,['Xistolim']);
    assert.equal(concluir(s,resumo,op).jaPago,true);
    assert.equal(s.idle.mochila.ovos.filter(ehOvoBrilhanteCombate).length,1);
  }
  const s = criarEstadoInicial(); garantirEstadoIdle(s, agoraMs);
  const r = { venceu: true, todosVivos: true, shiniesDerrotados: [] };
  C.concluirCalaboucoNivel(s,'gruta-mares',1,r,{ batalhaId:'libera-rapida', agoraMs, rng:()=>0 });
  assert.equal(C.batalhaRapidaCalabouco(s,'gruta-mares',1,{ agoraMs, rng:()=>0 }).ok,true);
  assert.equal(s.idle.mochila.ovos.filter(ehOvoBrilhanteCombate).length,0);
});
