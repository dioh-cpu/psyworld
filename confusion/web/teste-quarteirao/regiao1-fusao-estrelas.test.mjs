import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, chocarPrimeiroOvo } from './regiao1-idle.js';
import { rolarMutacao, efeitosMutacao, MUTACAO_CFG } from './regiao1-mutacao-regras.js';
import { bonusCombateIndividuo, evoluirEstrela, fragmentosMiticosDe } from './regiao1-progressao.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';
import { FUSAO_CFG, candidatosFusao, gruposFusao, fundir, motivoBloqueioIngrediente } from './regiao1-fusao-regras.js';
import {
  TORRE_ESTRELAS_CATALOGO, torreEstrelasLiberada, iniciarAndarTorreEstrelas, concluirAndarTorreEstrelas,
  tentativasRestantesTorreEstrelas, TORRE_ESTRELAS_CFG,
} from './regiao1-torre-estrelas-regras.js';
import { poolBanner } from './regiao1-exp-regras.js';
import { ELEMENTO_DA_ESPECIE } from '../species.js';
import { renderTorreEstrelas, renderFusao, tratarCliqueTorreEstrelas } from './regiao1-torre-estrelas-ui.js';

const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const novoSave = () => { const s = criarEstadoInicial(); garantirEstadoIdle(s); s.recompensas = { gold: 0, diamantes: 0, xp: 0 }; s.idle.formacao = [s.idle.equipe[0].uid, null, null, null]; return s; };
const copia = (especie, tier, i, extra = {}) => ({ especie, nivel: 1 + i, xp: 0, tier, raridade: tier, estrelas: 1, forma: 'natural', origem: 'banner', uid: `c_${especie}_${i}`, ...extra });

test('mutação e Shiny: chances por origem e efeitos (+20% mutação, +30% HP/ATQ/DEF do Shiny)', () => {
  assert.deepEqual(rolarMutacao('fusaoRepetida', seq(0.05, 0.5)), { mutacao: 'corrupcao', shiny: false });
  assert.deepEqual(rolarMutacao('fusaoRepetida', seq(0.15, 0.005)), { mutacao: 'bencao', shiny: true });
  assert.deepEqual(rolarMutacao('fusaoRepetida', seq(0.25, 0.005)), { mutacao: null, shiny: true });
  assert.deepEqual(rolarMutacao('reproducao', seq(0.09, 0.9)), { mutacao: 'bencao', shiny: false });
  assert.deepEqual(rolarMutacao('reproducao', seq(0.5, 0.0005)), { mutacao: null, shiny: true });
  assert.deepEqual(rolarMutacao('ovo', seq(0.07, 0.0001)), { mutacao: null, shiny: false });
  assert.deepEqual(efeitosMutacao({ mutacao: 'corrupcao' }), { hp: 0, atk: 0.2, def: 0, vel: 0.2, cura: 0 });
  assert.deepEqual(efeitosMutacao({ mutacao: 'bencao', shiny: true }), { hp: 0.5, atk: 0.3, def: 0.3, vel: 0, cura: 0.2 });
  assert.deepEqual(efeitosMutacao({ shiny: true }), { hp: 0.3, atk: 0.3, def: 0.3, vel: 0, cura: 0 });
  assert.equal(MUTACAO_CFG.chancesShiny.fusaoRepetida, 0.01);
  assert.equal(MUTACAO_CFG.chancesShiny.reproducao, 0.01);
});

test('mutação vale no combate: ATQ/HP no bônus, velocidade na iniciativa e cura/escudo', () => {
  const base = { especie: 'Brasinha', nivel: 10, tier: 1, estrelas: 1 };
  const bNat = bonusCombateIndividuo(base);
  const bCor = bonusCombateIndividuo({ ...base, mutacao: 'corrupcao' });
  const bBen = bonusCombateIndividuo({ ...base, mutacao: 'bencao' });
  assert.equal(Math.round((bCor.atk - bNat.atk) * 100), 20);
  assert.equal(Math.round((bBen.hp - bNat.hp) * 100), 20);
  const uCor = criarUnidade({ id: 'a', especie: 'Brasinha', nivel: 10, lado: 'a', bonus: bCor });
  const uBen = criarUnidade({ id: 'b', especie: 'Brasinha', nivel: 10, lado: 'a', bonus: bBen });
  const uNat = criarUnidade({ id: 'c', especie: 'Brasinha', nivel: 10, lado: 'a', bonus: bNat });
  assert.equal(uCor.velMutacao, 0.2);
  assert.equal(uBen.curaMutacao, 0.2);
  assert.ok(uCor.atk > uNat.atk);
  assert.ok(uBen.hpMax > uNat.hpMax);
});

test('ovos: Reprodução carrega a mutação; os demais rolam a chance de ovo ao chocar', () => {
  const s = novoSave();
  s.idle.mochila.ovos = [{ especie: 'Brasinha', tier: 1, forma: 'natural', origem: 'reproducao', mutacao: 'bencao' }, { especie: 'Brasinha', tier: 1, forma: 'natural' }];
  const r1 = chocarPrimeiroOvo(s, seq(0.9, 0.9));
  assert.equal(r1.onirico.mutacao, 'bencao');
  const r2 = chocarPrimeiroOvo(s, seq(0.01, 0.9));
  assert.equal(r2.onirico.mutacao, 'corrupcao');
});

test('fusão: pool do mesmo elemento e tier, a própria espécie sempre entra, nunca ganha elemento', () => {
  const pool = poolBanner();
  const t1 = pool.find((p) => p.tier === 1 && p.elemento === 'agua');
  const cand = candidatosFusao(t1.especie, 1);
  assert.ok(cand.includes(t1.especie));
  assert.ok(cand.length > 1);
  for (const n of cand) {
    const p = pool.find((x) => x.especie === n);
    assert.equal(p.tier, 1);
    assert.ok([p.elemento, p.elementoSecundario].includes(ELEMENTO_DA_ESPECIE[t1.especie]));
  }
  // T5 só dá T5 e, sem outro T5 do elemento, devolve a mesma espécie
  assert.deepEqual(candidatosFusao('Ignaraz', 5), ['Ignaraz']);
  assert.deepEqual(FUSAO_CFG.ouroPorTier, { 1: 5000, 2: 20000, 3: 50000, 4: 100000, 5: 200000 });
});

test('fusão: consome 4 cópias e ouro, gera Nv.1 do mesmo tier e rola mutação só quando repete', () => {
  const pool = poolBanner();
  const alvo = pool.find((p) => p.tier === 3 && candidatosFusao(p.especie, 3).length > 1);
  const s = novoSave();
  s.recompensas.gold = 60000;
  s.idle.equipe.push(...[0, 1, 2, 3, 4].map((i) => copia(alvo.especie, 3, i)));
  const grupos = gruposFusao(s);
  const g = grupos.find((x) => x.especie === alvo.especie);
  assert.equal(g.qtd, 5);
  assert.deepEqual(g.sugeridos, [0, 1, 2, 3].map((i) => `c_${alvo.especie}_${i}`));
  const cand = candidatosFusao(alvo.especie, 3);
  const idxMesma = cand.indexOf(alvo.especie);
  const r = fundir(s, g.sugeridos, seq((idxMesma + 0.5) / cand.length, 0.05, 0.9));
  assert.equal(r.shiny, false);
  assert.equal(r.ok, true);
  assert.equal(r.repetiu, true);
  assert.equal(r.mutacao, 'corrupcao');
  assert.equal(r.onirico.tier, 3);
  assert.equal(r.onirico.nivel, 1);
  assert.equal(s.recompensas.gold, 10000);
  assert.equal(s.idle.equipe.filter((m) => m.especie === alvo.especie && m.origem === 'banner').length, 1);
  // Sem ouro suficiente para outra fusão T3
  s.idle.equipe.push(...[5, 6, 7].map((i) => copia(alvo.especie, 3, i)));
  const g2 = gruposFusao(s).find((x) => x.especie === alvo.especie);
  assert.equal(fundir(s, g2.sugeridos).ok, false);
});

test('fusão: bloqueia formação ativa, inicial, estrelas acima de 1 e exclusivos de Halloween/Passe', () => {
  const s = novoSave();
  const livre = copia('Mentinho', 1, 0);
  s.idle.equipe.push(livre);
  assert.equal(motivoBloqueioIngrediente(s, livre), null);
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 1, 1, { estrelas: 2 })), /estrelas/);
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 1, 2, { tierHW: 1, evento: 'hw' })), /Halloween/);
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 1, 3, { temporada: null, tema: 'dinos' })), /Passe/);
  assert.match(motivoBloqueioIngrediente(s, { ...s.idle.equipe[0] }), /inicial|formação/);
  s.idle.formacao = [livre.uid, null, null, null];
  assert.match(motivoBloqueioIngrediente(s, livre), /formação/);
});

test('Torre de Estrelas: 5 torres de 20 andares, T4 após cap. 1, T5 após cap. 8, 5 tentativas por dia', () => {
  assert.equal(TORRE_ESTRELAS_CATALOGO.length, 5);
  assert.ok(TORRE_ESTRELAS_CATALOGO.every((t) => t.andares.length === 20));
  assert.ok(TORRE_ESTRELAS_CATALOGO[4].andares[0].nivel > TORRE_ESTRELAS_CATALOGO[0].andares[19].nivel);
  const s = novoSave();
  assert.equal(torreEstrelasLiberada(s, 3), true);
  assert.equal(torreEstrelasLiberada(s, 4), false);
  assert.equal(torreEstrelasLiberada(s, 5), false);
  s.idle.campanhaMini = { capitulosConcluidos: { 1: true } };
  assert.equal(torreEstrelasLiberada(s, 4), true);
  assert.equal(torreEstrelasLiberada(s, 5), false);
  assert.equal(TORRE_ESTRELAS_CFG.chanceDrop(1), 0.01);
  assert.equal(TORRE_ESTRELAS_CFG.chanceDrop(15), 0.02);
  assert.equal(TORRE_ESTRELAS_CFG.chanceDrop(20), 0.05);
  const agora = 10 * 86_400_000;
  assert.equal(iniciarAndarTorreEstrelas(s, 1, 2, { agoraMs: agora }).ok, false); // andar 2 bloqueado
  const ini = iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: agora });
  assert.equal(ini.ok, true);
  const semDrop = concluirAndarTorreEstrelas(s, 1, 1, { venceu: true }, { agoraMs: agora, batalhaId: ini.batalhaId, rng: () => 0.5 });
  assert.equal(semDrop.premios.fragmentosMiticos, 0);
  assert.equal(concluirAndarTorreEstrelas(s, 1, 1, { venceu: true }, { agoraMs: agora, batalhaId: ini.batalhaId }).jaPago, true);
  const ini2 = iniciarAndarTorreEstrelas(s, 1, 2, { agoraMs: agora });
  const comDrop = concluirAndarTorreEstrelas(s, 1, 2, { venceu: true }, { agoraMs: agora, batalhaId: ini2.batalhaId, rng: () => 0.001 });
  assert.equal(comDrop.premios.fragmentosMiticos, 1);
  assert.equal(fragmentosMiticosDe(s)[1], 1);
  for (let i = 0; i < 3; i++) {
    const r = iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: agora + i + 1 });
    assert.equal(r.ok, true);
    assert.equal(concluirAndarTorreEstrelas(s, 1, 1, { venceu: true }, { agoraMs: agora + i + 1, batalhaId: r.batalhaId }).venceu, true);
  }
  assert.equal(tentativasRestantesTorreEstrelas(s, 1, agora), 0);
  assert.equal(iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: agora }).ok, false);
  assert.equal(tentativasRestantesTorreEstrelas(s, 1, agora + 86_400_000), 5);
});

test('estrelas sobem só com Fragmentos Míticos do tier do Onírico', () => {
  const s = novoSave();
  s.recompensas.gold = 1000;
  s.idle.equipe = [copia('Mentinho', 1, 0)];
  assert.equal(evoluirEstrela(s, 0).ok, false);
  fragmentosMiticosDe(s)[3] = 5;
  assert.equal(evoluirEstrela(s, 0).ok, false); // fragmento de outro tier não serve
  fragmentosMiticosDe(s)[1] = 1;
  const r = evoluirEstrela(s, 0);
  assert.equal(r.ok, true);
  assert.equal(s.idle.equipe[0].estrelas, 2);
  assert.equal(fragmentosMiticosDe(s)[1], 0);
});

test('telas da Torre de Estrelas e da Fusão renderizam sem DOM', () => {
  const s = novoSave();
  s.recompensas.gold = 10000;
  s.idle.equipe.push(...[0, 1, 2, 3].map((i) => copia('Mentinho', 1, i)));
  const ht = renderTorreEstrelas(s, {});
  assert.match(ht, /data-tes-lutar="1:1"/);
  assert.match(ht, /Cap\. 8/);
  const hf = renderFusao(s, {});
  assert.match(hf, /data-fus-fundir="1" disabled/);
  assert.equal((hf.match(/class="fus-slot" data-vazio/g) || []).length, 4);
  assert.match(hf, /mentauro\/01\.png/);
  assert.match(renderFusao(novoSave(), {}), /data-fus-vazio/);
});

test('seletor escolhe e consome os quatro UIDs explícitos, não os sugeridos; protege inicial e outro tier', () => {
  const s = novoSave(), st = {};
  s.recompensas.gold = 15000;
  s.idle.equipe.push(...[0, 1, 2, 3, 4].map((i) => copia('Mentinho', 1, i)));
  s.idle.equipe.push(copia('Mentinho', 3, 5));
  const etapa = (d) => tratarCliqueTorreEstrelas(d, { save:s, st, salvar(){}, render(){}, mostrarToast(){} });
  etapa({ fusItem:s.idle.equipe[0].uid });
  for (const i of [1,2,3,4,5]) etapa({fusItem:`c_Mentinho_${i}`});
  assert.deepEqual(st.fusIds, [1,2,3,4].map((i)=>`c_Mentinho_${i}`));
  etapa({fusFiltro:'tier',fusValor:'1'});
  assert.doesNotMatch(renderFusao(s,st), /data-fus-item="c_Mentinho_5"/);
  etapa({fusFundir:'1'});
  assert.match(renderFusao(s,st), /data-fus-confirmar="1"/);
  assert.equal(s.recompensas.gold,15000);
  etapa({fusConfirmar:'1'});
  assert.equal(s.recompensas.gold,10000);
  assert(s.idle.equipe.some((m)=>m.uid==='c_Mentinho_0'));
  assert(!s.idle.equipe.some((m)=>st.fusUltimo.uid!==m.uid && /c_Mentinho_[1-4]/.test(m.uid)));
  etapa({fusConfirmar:'1'});
  assert.equal(s.recompensas.gold,10000);
});
