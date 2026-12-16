import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, chocarPrimeiroOvo } from './regiao1-idle.js';
import { rolarMutacao, efeitosMutacao, MUTACAO_CFG } from './regiao1-mutacao-regras.js';
import { bonusCombateIndividuo, evoluirEstrela, fragmentosMiticosDe } from './regiao1-progressao.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';
import { FUSAO_CFG, candidatosFusao, planoFusao, elementosFusao, temIngredientesFusao, fundir, motivoBloqueioIngrediente } from './regiao1-fusao-regras.js';
import {
  TORRE_ESTRELAS_CATALOGO, torreEstrelasLiberada, iniciarAndarTorreEstrelas, concluirAndarTorreEstrelas,
  tentativasRestantesTorreEstrelas, TORRE_ESTRELAS_CFG,
} from './regiao1-torre-estrelas-regras.js';
import { renderTorreEstrelas, renderFusao } from './regiao1-torre-estrelas-ui.js';

import { renderizarPainelTorres, tratarCliqueTorres } from './regiao1-torres-ui.js';

const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const novoSave = () => { const s = criarEstadoInicial(); garantirEstadoIdle(s); s.recompensas = { gold: 0, diamantes: 0, xp: 0 }; s.idle.formacao = [s.idle.equipe[0].uid, null, null, null]; return s; };
const copia = (especie, tier, i, extra = {}) => ({ especie, nivel: 1 + i, xp: 0, tier, raridade: tier, estrelas: 1, forma: 'natural', origem: 'banner', uid: `c_${especie}_${i}`, ...extra });

test('mutação e Shiny: chances por origem e efeitos (+20% mutação, +30% HP/ATQ/DEF do Shiny)', () => {
  assert.deepEqual(rolarMutacao('fusaoRepetida', seq(0.05, 0.5)), { mutacao: 'corrupcao', shiny: false });
  assert.deepEqual(rolarMutacao('fusaoRepetida', seq(0.15, 0.005)), { mutacao: 'bencao', shiny: true });
  assert.deepEqual(rolarMutacao('fusaoRepetida', seq(0.25, 0.005)), { mutacao: null, shiny: true });
  assert.deepEqual(rolarMutacao('reproducao', seq(0.09, 0.9)), { mutacao: 'bencao', shiny: false });
  assert.deepEqual(rolarMutacao('reproducao', seq(0.5, 0.0005)), { mutacao: null, shiny: true });
  assert.deepEqual(rolarMutacao('ovo', seq(0.07, 0.0001)), { mutacao: null, shiny: true }); // N48 — 'ovo' tem chance de shiny de 1%: 0,0001 < 0,01 sorteia shiny (antes, sem entrada em chancesShiny, era sempre false)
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

const mistos = () => [copia('Manguito', 3, 0), copia('Mentinho', 1, 1), copia('Hortinha', 4, 2), copia('Musguito', 1, 3)];

test('fusão: cruza tipagens, prefere espécie diferente e mantém o elemento se faltar tier no pool', () => {
  const ingredientes = mistos();
  const p = planoFusao(ingredientes);
  assert.equal(p.elemento, 'planta'); // Hortinha é Água/Planta
  assert.equal(p.tierBase, 4);
  assert.equal(p.custo, 100000);
  for (const n of [...p.candidatosBase, ...p.candidatosT5]) {
    assert.ok(elementosFusao(n).includes('planta'));
    assert.ok(!ingredientes.some((m) => m.especie === n));
  }
  const semPool = [copia('Solarin', 3, 0)];
  assert.deepEqual(candidatosFusao('luz', 5, semPool), ['Solarin']);
  assert.equal(planoFusao([...ingredientes.slice(0, 3), copia('Brasinha', 1, 3)]), null);
  assert.deepEqual(FUSAO_CFG.ouroPorTier, { 1: 5000, 2: 20000, 3: 50000, 4: 100000, 5: 200000 });
});

test('fusão: T5 e Shiny têm sorteios independentes, com fronteiras exatas e custo do maior tier', () => {
  for (const [t5, shiny, tierEsperado, shinyEsperado] of [[0.0199,0.0099,5,true],[0.02,0.0099,4,true],[0.0199,0.01,5,false],[0.02,0.01,4,false]]) {
    const s = novoSave();
    const ingredientes = mistos();
    s.recompensas.gold = 100001;
    s.idle.equipe.push(...ingredientes);
    s.idle.reliquias = { equipadas: { [ingredientes[0].uid]: { coroa: 'r1' }, outro: { coroa: 'r2' } } };
    const r = fundir(s, ingredientes.map((m) => m.uid), seq(t5, 0.1, shiny));
    assert.equal(r.ok, true);
    assert.equal(r.onirico.tier, tierEsperado);
    assert.equal(r.onirico.nivel, 1);
    assert.equal(r.shiny, shinyEsperado);
    assert.ok(elementosFusao(r.onirico.especie).includes('planta'));
    assert.equal(s.recompensas.gold, 1);
    assert.equal(s.idle.equipe.length, 2);
    assert.deepEqual(s.idle.reliquias.equipadas, { outro: { coroa: 'r2' } });
  }
});

test('fusão: quatro T5 não entram mais (alto-r16); espécie repetida de elemento sem pool ainda pode sofrer mutação', () => {
  const s = novoSave();
  const t5 = [0, 1, 2, 3].map((i) => copia('Solarin', 5, i));
  s.recompensas.gold = 200000;
  s.idle.equipe.push(...t5);
  const bloqueado = fundir(s, t5.map((m) => m.uid), () => assert.fail('T5 bloqueado não deve sortear'), 1);
  assert.equal(bloqueado.ok, false);
  assert.match(bloqueado.motivo, /T5/);
  assert.equal(s.recompensas.gold, 200000);
  const ingredientes = [0, 1, 2, 3].map((i) => copia('Solinho', 4, i + 10));
  s.recompensas.gold = 100000;
  s.idle.equipe.push(...ingredientes);
  const r = fundir(s, ingredientes.map((m) => m.uid), seq(0.02, 0.5, 0.0099, 0.05));
  assert.deepEqual([r.ok, r.onirico.especie, r.onirico.tier, r.mutacao, r.shiny], [true, 'Solinho', 4, 'corrupcao', true]);
});

test('fusão: falhas não consomem ouro, ingredientes nem sorteios', () => {
  const s = novoSave();
  const ingredientes = mistos();
  s.recompensas.gold = 99999;
  s.idle.equipe.push(...ingredientes, copia('Brasinha', 1, 3));
  const snapshot = structuredClone(s);
  const ids = ingredientes.map((m) => m.uid);
  const naoRolar = () => assert.fail('falha de validação não deve sortear');
  assert.match(fundir(s, ids, naoRolar).motivo, /Falta ouro/);
  assert.match(fundir(s, [...ids.slice(0, 3), 'c_Brasinha_3'], naoRolar).motivo, /elemento em comum/);
  assert.match(fundir(s, [...ids, ids[0]], naoRolar).motivo, /exatamente/);
  assert.deepEqual(s, snapshot);
  assert.equal(temIngredientesFusao(s), true);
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

test('fusão (alto-r16): cópias T5 não entram — 4× T5 devolveriam T4 pagando 200.000 ouro', () => {
  const s = novoSave();
  const t5 = [0, 1, 2, 3].map((i) => copia('Solarin', 5, i));
  s.recompensas.gold = 200000;
  s.idle.equipe.push(...t5);
  assert.match(motivoBloqueioIngrediente(s, t5[0]), /T5/);
  assert.match(motivoBloqueioIngrediente(s, t5[0], { porRaca: true }), /T5/);
  const antes = structuredClone(s);
  const r = fundir(s, t5.map((m) => m.uid), () => assert.fail('T5 bloqueado não deve sortear'), 1);
  assert.equal(r.ok, false);
  assert.match(r.motivo, /T5/);
  assert.deepEqual(s, antes);
  // Caso misto por elemento (1× T5 + 3× T1) também trava no ingrediente T5.
  assert.match(motivoBloqueioIngrediente(s, copia('Hortinha', 5, 10)), /T5/);
});

test('fusão (N344): cópia evoluída (formaFase > 1) não entra como ingrediente', () => {
  const s = novoSave();
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 0, { formaFase: 3 })), /evoluída/);
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 1, { formaFase: 2 })), /evoluída/);
  assert.equal(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 2, { formaFase: 1 })), null);
  assert.equal(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 3)), null);
  // A fase canônica é formaEfetiva: espécie F2/F3 sem formaFase gravada também é evoluída
  // (invocar, chocar e breeding não gravam formaFase — só evoluirFormaPorFragmentos grava).
  assert.match(motivoBloqueioIngrediente(s, copia('Penarubra', 4, 10)), /evoluída/);
  assert.match(motivoBloqueioIngrediente(s, copia('Ignaraz', 4, 11)), /evoluída/);
  assert.match(motivoBloqueioIngrediente(s, copia('Solarin', 4, 12)), /evoluída/);
});

test('fusão (N356): cópia Brilhante (shiny) não entra como ingrediente', () => {
  const s = novoSave();
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 0, { shiny: true })), /Brilhante/);
  assert.match(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 1, { brilhante: true })), /Brilhante/);
  assert.equal(motivoBloqueioIngrediente(s, copia('Mentinho', 4, 2)), null);
});

test('fusão (N366): fusão por raça de dinossauros devolve espécies novas do catálogo', () => {
  const ing = ['Tiranox', 'Tricerax', 'Veloxar', 'Pteronox'].map((n, i) => copia(n, 5, i));
  const base = candidatosFusao('dinossauro', 4, ing, { porRaca: true });
  assert.ok(base.length > 4);
  assert.ok(base.every((n) => !ing.some((m) => m.especie === n)));
  const t5 = candidatosFusao('dinossauro', 5, ing, { porRaca: true });
  assert.deepEqual(t5, ['Dracotiran']);
  // Fim a fim com 4× T4 distintos: o resultado é uma espécie nova da raça, T4.
  const s = novoSave();
  const quatro = ['Pirolofo', 'Marissauro', 'Espinomar', 'Frondodoco'].map((n, i) => copia(n, 4, i));
  s.recompensas.gold = 100000;
  s.idle.equipe.push(...quatro);
  const r = fundir(s, quatro.map((m) => m.uid), seq(0.5, 0, 0.5), 1, { porRaca: true });
  assert.equal(r.ok, true);
  assert.equal(r.raca, 'dinossauro');
  assert.equal(r.onirico.tier, 4);
  assert.ok(!quatro.some((m) => m.especie === r.onirico.especie));
});

test('Torre de Estrelas: 6 torres de 20 andares, T4 após cap. 1, T5 e T6 após cap. 8, limite diário de vitórias', () => {
  assert.equal(TORRE_ESTRELAS_CATALOGO.length, 6);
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
  for (let i = 0; i < TORRE_ESTRELAS_CFG.tentativasPorDia - 2; i++) {
    const r = iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: agora + i + 1 });
    assert.equal(r.ok, true);
    assert.equal(concluirAndarTorreEstrelas(s, 1, 1, { venceu: true }, { agoraMs: agora + i + 1, batalhaId: r.batalhaId }).venceu, true);
  }
  assert.equal(tentativasRestantesTorreEstrelas(s, 1, agora), 0);
  assert.equal(iniciarAndarTorreEstrelas(s, 1, 1, { agoraMs: agora }).ok, false);
  assert.equal(tentativasRestantesTorreEstrelas(s, 1, agora + 86_400_000), TORRE_ESTRELAS_CFG.tentativasPorDia);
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

test('Fusão: retrato shiny sem arte própria recebe o filtro brilhante; inicial shiny usa a arte shiny', () => {
  const s = novoSave();
  s.idle.equipe.push(copia('Nebulimperatriz', 6, 9, { shiny: true }), copia('Brasinha', 1, 10, { shiny: true }));
  const hf = renderFusao(s, {});
  assert.match(hf, /nebulimperatriz-f5-banner-transparente\.webp" data-brilhante/);
  assert.match(hf, /brasinha-shiny\.webp/);
  assert.doesNotMatch(hf, /brasinha-shiny\.webp" data-brilhante/);
});

test('Torres → Fusão: bloqueia elemento incompatível e consome só os quatro UIDs confirmados', () => {
  const s = novoSave(), st = {};
  s.recompensas.gold = 123456;
  const ingredientes = mistos();
  s.idle.equipe.push(...ingredientes, copia('Brasinha', 1, 7), copia('Mentinho', 1, 8));
  const etapa = (d) => tratarCliqueTorres(d, { save:s, st, salvar(){}, render(){}, mostrarToast(){} });
  const html = () => renderizarPainelTorres(s, 3, st);
  assert.match(html(), /2% de chance de T5 e 1% de Shiny/);
  etapa({ fusItem:s.idle.equipe[0].uid });
  for (const m of ingredientes.slice(0, 3)) etapa({ fusItem:m.uid });
  etapa({ fusItem:'c_Brasinha_7' });
  assert.equal(st.fusIds.length, 3);
  etapa({ fusItem:ingredientes[3].uid });
  assert.deepEqual(st.fusIds, ingredientes.map((m)=>m.uid));
  etapa({fusFiltro:'elemento',fusValor:'planta'});
  assert.match(html(), /Hortinha/);
  assert.doesNotMatch(html(), /data-fus-item="c_Brasinha_7"/);
  etapa({fusFundir:'1'});
  assert.match(html(), /data-fus-confirmar="1"/);
  assert.equal(s.recompensas.gold,123456);
  etapa({fusConfirmar:'1'});
  assert.equal(s.recompensas.gold,23456);
  assert.match(html(), /data-fus-resultado/);
  assert(s.idle.equipe.some((m)=>m.uid==='c_Mentinho_8'));
  assert(!s.idle.equipe.some((m)=>ingredientes.some((i)=>i.uid===m.uid)));
  etapa({fusConfirmar:'1'});
  assert.equal(s.recompensas.gold,23456);
});

test('N474: fusão solta o vínculo da Arma Única sem apagar a peça', () => {
  const s = novoSave();
  s.recompensas.gold = 100_000;
  const itens = Array.from({ length: 4 }, (_, i) => copia('Brasinha', 1, i));
  s.idle.equipe.push(...itens);
  const principal = s.idle.formacao[0];
  const arma = { id: 'arma-x', reforco: 4 };
  s.idle.armasUnicas = { possuidas: [arma], equipadas: { [itens[0].uid]: arma.id, [principal]: 'outra' } };
  const r = fundir(s, itens.map(x => x.uid), () => 0.6);
  assert.equal(r.ok, true, r.motivo);
  assert.equal(s.idle.armasUnicas.equipadas[itens[0].uid], undefined);
  assert.equal(s.idle.armasUnicas.equipadas[principal], 'outra');
  assert.deepEqual(s.idle.armasUnicas.possuidas, [arma]);
});

test('Torre T6: entrada tardia, drop no saldo T6 e botão de uso sem custo em ouro', () => {
  const s = novoSave();
  s.recompensas.gold = 0;
  s.idle.equipe = [{ ...copia('Nebulimperatriz', 6, 100), estrelas: 5 }];
  const alvo = s.idle.equipe[0].uid;
  const agoraMs = 10 * 86_400_000;
  assert.match(renderTorreEstrelas(s, { tesTier: 6 }), /data-tes-bloqueada="6"/);
  assert.equal(iniciarAndarTorreEstrelas(s, 6, 1, { agoraMs }).ok, false);
  s.idle.campanhaMini = { capitulosConcluidos: { 8: true } };
  const antes = renderTorreEstrelas(s, { tesTier: 6 });
  assert.match(antes, /data-tes-lutar="6:1"/);
  assert.match(antes, new RegExp(`data-tes-estrela="${alvo}" disabled`));
  const ini = iniciarAndarTorreEstrelas(s, 6, 1, { agoraMs });
  assert.equal(ini.ok, true);
  assert.equal(ini.andar.inimigos.length, 3);
  const fim = concluirAndarTorreEstrelas(s, 6, 1, { venceu: true }, { agoraMs, batalhaId: ini.batalhaId, rng: () => 0.001 });
  assert.equal(fim.premios.tier, 6);
  assert.equal(fim.premios.fragmentosMiticos, 1);
  assert.equal(fragmentosMiticosDe(s)[5], 0);
  s.recompensas.gold = 0;
  const depois = renderTorreEstrelas(s, { tesTier: 6, tesAndar: 1 });
  assert.match(depois, /data-frag-mitico="6"[^>]*>✦ T6: <b>1/);
  assert.match(depois, /6★ · 1 ✦<\/button>/);
  assert.doesNotMatch(depois, new RegExp(`data-tes-estrela="${alvo}" disabled`));
  assert.equal(evoluirEstrela(s, 0).para, 6);
  assert.equal(fragmentosMiticosDe(s)[6], 0);
  assert.equal(s.recompensas.gold, 0);
});

test('Torre de Estrelas: tocar de novo no tier atual conserva o andar selecionado', () => {
  const save = novoSave();
  const st = {};
  let renders = 0;
  const ctx = { save, st, render() { renders++; } };
  assert.equal(tratarCliqueTorres({ tesAndar: '4' }, ctx), true);
  assert.match(renderTorreEstrelas(save, st), /data-tes-andar="4" aria-pressed="true"/);
  assert.equal(tratarCliqueTorres({ tesTier: '1' }, ctx), true);
  assert.equal(renders, 1, 'retocar a aba ativa preserva DOM e foco');
  assert.match(renderTorreEstrelas(save, st), /data-tes-andar="4" aria-pressed="true"/);
  assert.equal(tratarCliqueTorres({ tesTier: '2' }, ctx), true);
  assert.equal(st.tesAndar, null, 'uma torre diferente volta ao andar recomendado');
  assert.equal(renders, 2);
  assert.match(renderTorreEstrelas(save, st), /data-tes-tier="2" aria-pressed="true"/);
});

test('Torre de Estrelas explica o bloqueio por andar e por limite diário separadamente', () => {
  const save = novoSave();
  const st = { tesTier: 1, tesAndar: 3 };
  let html = renderTorreEstrelas(save, st);
  assert.match(html, /data-tes-lutar="1:3" disabled aria-describedby="tes-motivo-luta"/);
  assert.match(html, /id="tes-motivo-luta" role="status">Vença o andar 2 para liberar este andar/);
  save.idle.torreEstrelas.maiorAndar[1] = 2;
  html = renderTorreEstrelas(save, st);
  assert.doesNotMatch(html, /data-tes-lutar="1:3" disabled|id="tes-motivo-luta"/);

  const usados = save.idle.torreEstrelas.tentativas.usadas;
  usados[1] = TORRE_ESTRELAS_CFG.tentativasPorDia;
  html = renderTorreEstrelas(save, st);
  assert.match(html, /data-tes-lutar="1:3" disabled aria-describedby="tes-motivo-luta"/);
  assert.match(html, new RegExp(`Limite de ${TORRE_ESTRELAS_CFG.tentativasPorDia} vitórias de hoje atingido no T1`));
  assert.equal(usados[1], TORRE_ESTRELAS_CFG.tentativasPorDia);
});

test('N496 fusão remapeia equipeCombate (índices) para as mesmas unidades', () => {
  const s = novoSave(); s.recompensas.gold = 999999;
  s.idle.equipe = [copia('Sementil', 1, 0), copia('Brasinha', 1, 1), copia('Brasinha', 1, 2), copia('Brasinha', 1, 3), copia('Brasinha', 1, 4), copia('Gotalume', 1, 5)];
  s.idle.equipe.forEach((m, i) => { m.uid = `u${i}`; });
  s.idle.equipeCombate = [0, 5, 1]; // u1 é ingrediente: sai; u0/u5 ficam
  s.idle.formacao = ['u0', 'u5', null, null];
  const r = fundir(s, ['u1', 'u2', 'u3', 'u4'], seq(0.99));
  assert.equal(r.ok, true, r.motivo);
  assert.deepEqual(s.idle.equipeCombate.map((i) => s.idle.equipe[i]?.uid), ['u0', 'u5']);
});

test('Torre de Estrelas: duplo clique em subir estrela não gasta duas vezes (resíduo N367)', () => {
  const save = novoSave();
  save.recompensas.gold = 1000000;
  save.idle.equipe = [{ uid: 'tes-duplo-clique', especie: 'Brasinha', nivel: 1, tier: 1, estrelas: 1 }];
  save.idle.fragmentosMiticos = { 1: 100 };
  const ctx = { save, st: {}, salvar() {}, mostrarToast() {}, render() {} };
  assert.equal(tratarCliqueTorres({ tesEstrela: 'tes-duplo-clique' }, ctx), true);
  assert.equal(save.idle.equipe[0].estrelas, 2);
  const frags = save.idle.fragmentosMiticos[1], gold = save.recompensas.gold;
  // 2º clique imediato cai no botão recriado (já oferecendo 3★): não executa.
  assert.equal(tratarCliqueTorres({ tesEstrela: 'tes-duplo-clique' }, ctx), true);
  assert.equal(save.idle.equipe[0].estrelas, 2);
  assert.equal(save.idle.fragmentosMiticos[1], frags);
  assert.equal(save.recompensas.gold, gold);
});
