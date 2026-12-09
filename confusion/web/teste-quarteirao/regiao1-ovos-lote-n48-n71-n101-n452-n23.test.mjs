// Lote ovos N48 + N71 + N101 + N452 + N23.
// N48 — chancesShiny sem entrada 'ovo': ovos normais nunca chocavam shiny.
// N71 — ovos sem tier chocavam sempre T2: tierDoOvo agora deriva o tier canônico
//   da espécie (ver log fix-lote-ovos-n48-n71-n101-n452-n23.md para as fontes).
// N101 — ovo de Solarin da Loja de Votos sem tier (Solarin é T5).
// N452 — chocarProntos perdia os ovos prontos restantes se a 1ª eclosão lançasse.
// N23 — onírico chocado nascia sem uid.
// Sem mudar chances, tiers de espécies, economia ou a Nebulimperatriz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, chocarOvo, resgatarLojaVoto } from './regiao1-idle.js';
import { tierDoOvo, tierDaEspecie } from './regiao1-ovos-regras.js';
import { sortearShiny, rolarMutacao } from './regiao1-mutacao-regras.js';
import { incubarOvo, chocarProntos, tempoChocarMs } from './regiao1-incubadora-regras.js';
import { abrirOvoPasse } from './regiao1-passe-regras.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import { NEBULIMPERATRIZ_TIER } from './regiao1-banner-semanal-nebulimperatriz-dados.js';

const T0 = Date.UTC(2026, 10, 23, 12, 0, 0);
const MIN = 60_000;
const rngFixo = (v) => () => v;
const rngSeq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const save = () => { const s = criarEstadoInicial(); garantirEstadoIdle(s, T0); return s; };

// ---------- N48 ----------
test('N48: ovo tem chance de shiny de 1% (igual a reproducao/fusao/inimigo)', () => {
  assert.equal(sortearShiny('ovo', rngFixo(0.005)), true, '0,5% < 1% sorteia shiny');
  assert.equal(sortearShiny('ovo', rngFixo(0.011)), false, '1,1% > 1% não sorteia');
  assert.equal(sortearShiny('ovo', rngFixo(0.999)), false);
});

test('N48: rolarMutacao(ovo) rola shiny à parte da mutação', () => {
  // 1ª chamada: mutação (3% corrupção + 3% bênção); 2ª: shiny 1%.
  assert.deepEqual(rolarMutacao('ovo', rngSeq([0.5, 0.005])), { mutacao: null, shiny: true });
  assert.deepEqual(rolarMutacao('ovo', rngSeq([0.01, 0.5])), { mutacao: 'corrupcao', shiny: false });
  assert.deepEqual(rolarMutacao('ovo', rngSeq([0.04, 0.5])), { mutacao: 'bencao', shiny: false });
});

// ---------- N71 ----------
test('N71: tierDoOvo deriva o tier canônico da espécie (finais dos iniciais T5)', () => {
  assert.equal(tierDaEspecie('Vaelirion'), 5);
  assert.equal(tierDaEspecie('Ignaraz'), 5);
  assert.equal(tierDaEspecie('Florivel'), 5);
  assert.equal(tierDaEspecie('Noctarion'), 5);
  assert.equal(tierDaEspecie('Helíssio'), 5);
  assert.equal(tierDoOvo({ especie: 'Vaelirion' }), 5, 'antes: 2');
  assert.equal(tierDoOvo({ especie: 'Ignaraz' }), 5, 'antes: 2');
});

test('N71: intermediárias das linhas iniciais T4; bases T1', () => {
  assert.equal(tierDaEspecie('Noctarn'), 4, 'NOCTARN_REGRA.tier = 4');
  assert.equal(tierDaEspecie('Brotavel'), 4);
  assert.equal(tierDaEspecie('Brasinha'), 1);
  assert.equal(tierDaEspecie('Gotalume'), 1);
  assert.equal(tierDaEspecie('Sementil'), 1);
  assert.equal(tierDaEspecie('Solinho'), 1);
  assert.equal(tierDoOvo({ especie: 'Brotavel' }), 4, 'antes: 2');
});

test('N71: espécies T5 do Passe saem 5 (Solarin, Ignavor, Vaelith, Tiranox)', () => {
  assert.equal(tierDaEspecie('Solarin'), 5);
  assert.equal(tierDaEspecie('Ignavor'), 5);
  assert.equal(tierDaEspecie('Vaelith'), 5);
  assert.equal(tierDaEspecie('Tiranox'), 5);
  assert.equal(tierDoOvo({ especie: 'Solarin' }), 5, 'antes: 2');
});

test('N71: linhas dos reinos seguem base T1 / intermediária T3 / final T4', () => {
  assert.equal(tierDaEspecie('Prisminha'), 1);
  assert.equal(tierDaEspecie('Prismaço'), 3);
  assert.equal(tierDaEspecie('Prismalito'), 4);
  assert.equal(tierDoOvo({ especie: 'Prismaço' }), 3, 'antes: 2');
});

test('N71: Halloween usa o tier da linhagem; sem dado, o mínimo é T1 (não T2)', () => {
  assert.equal(tierDaEspecie('Abobrisco'), 1);
  assert.equal(tierDaEspecie('Velalume'), 2);
  assert.equal(tierDaEspecie('Mortálio'), 3);
  assert.equal(tierDaEspecie('Vitrarco'), 4);
  assert.equal(tierDaEspecie('Abyssar'), 5);
  assert.equal(tierDaEspecie('Penumbrio'), 4, 'time inicial padrão');
  assert.equal(tierDaEspecie('Fanalino'), 1, 'espécie avulsa sem dado: T1, antes 2');
  assert.equal(tierDaEspecie('Cervomusgo'), 1);
  assert.equal(tierDoOvo({ especie: 'Fanalino' }), 1, 'antes: 2');
  assert.equal(tierDoOvo({}), 1, 'ovo sem espécie: T1, antes 2');
});

test('N71: tier explícito do ovo vence; Nebulimperatriz segue T6', () => {
  assert.equal(tierDoOvo({ especie: 'Brasinha', tier: 2 }), 2, 'ovo já carimbado não muda');
  assert.equal(tierDoOvo({ especie: 'Vaelirion', tier: 3 }), 3);
  assert.equal(tierDoOvo({ especie: 'Nebulimperatriz', origem: 'banner-semanal-nebulimperatriz' }), NEBULIMPERATRIZ_TIER);
  assert.equal(tierDoOvo({ especie: 'Solarin', tier: 5 }), 5);
});

test('N71: tempo de incubação segue o tier derivado', () => {
  assert.equal(tempoChocarMs({ especie: 'Solarin' }) / MIN, 50, 'T5: 50 min, antes 10');
  assert.equal(tempoChocarMs({ especie: 'Vaelirion' }) / MIN, 50);
  assert.equal(tempoChocarMs({ especie: 'Prismaço' }) / MIN, 20, 'T3: 20 min');
  assert.equal(tempoChocarMs({ especie: 'Fanalino' }) / MIN, 5, 'T1: 5 min');
});

// ---------- N101 ----------
test('N101: ovo de Solarin da Loja de Votos nasce com tier 5 e choca T5', () => {
  const s = save();
  s.idle.votos.voteCash = 10;
  const r = resgatarLojaVoto(s, 'ovo_evento');
  assert.equal(r.ok, true);
  assert.equal(s.idle.votos.voteCash, 7, '3 Vote Cash debitados');
  const ovo = s.idle.mochila.ovos[s.idle.mochila.ovos.length - 1];
  assert.equal(ovo.especie, 'Solarin');
  assert.equal(ovo.tier, 5, 'antes: sem tier, choca T2');
  assert.equal(tierDoOvo(ovo), 5);
  assert.equal(tempoChocarMs(ovo) / MIN, 50, 'incubação de T5, não 10 min');
  const nascido = chocarOvo(s, ovo, rngFixo(0.99));
  assert.equal(nascido.ok, true);
  assert.equal(nascido.onirico.tier, 5);
});

test('N101: sem Vote Cash não há ovo (regressão)', () => {
  const s = save();
  s.idle.votos.voteCash = 2;
  assert.equal(resgatarLojaVoto(s, 'ovo_evento').ok, false);
  assert.equal(s.idle.mochila.ovos.length, 0);
});

// ---------- N452 ----------
test('N452: chocarProntos não perde os ovos restantes se a 1ª eclosão lançar', () => {
  const s = save();
  s.idle.mochila.ovos = [
    { especie: 'Brasinha', forma: 'natural', obtidoEm: T0 },
    { especie: 'Sementil', forma: 'natural', obtidoEm: T0 },
  ];
  assert.equal(incubarOvo(s, 0, T0).ok, true);
  assert.equal(incubarOvo(s, 0, T0).ok, true);
  s.idle.incubadora.chocando[0].fim = 1;
  s.idle.incubadora.chocando[1].fim = 2;
  let chamadas = 0;
  const rngLanca = () => { chamadas++; if (chamadas === 1) throw new Error('throw simulado na 1a eclosao'); return 0.99; };
  const resultados = chocarProntos(s, 10, rngLanca);
  assert.equal(resultados.length, 2, 'um resultado por ovo pronto');
  assert.equal(resultados[0].ok, false, '1ª eclosão falhou sem propagar o throw');
  assert.equal(resultados[1].ok, true, '2ª eclosão seguiu');
  assert.equal(resultados[1].onirico.especie, 'Sementil');
  assert.ok(s.idle.equipe.some((m) => m.especie === 'Sementil'), 'Sementil na equipe');
  assert.ok(!s.idle.equipe.some((m) => m.especie === 'Brasinha'), 'Brasinha não chocou');
  assert.deepEqual(s.idle.incubadora.chocando.map((x) => x.ovo.especie), ['Brasinha'], 'Brasinha volta para chocando, ainda pronta');
});

test('N452: controle — 2 ovos prontos chocam normalmente', () => {
  const s = save();
  s.idle.mochila.ovos = [
    { especie: 'Brasinha', forma: 'natural', obtidoEm: T0 },
    { especie: 'Sementil', forma: 'natural', obtidoEm: T0 },
  ];
  incubarOvo(s, 0, T0);
  incubarOvo(s, 0, T0);
  s.idle.incubadora.chocando[0].fim = 1;
  s.idle.incubadora.chocando[1].fim = 2;
  const resultados = chocarProntos(s, 10, rngFixo(0.99));
  assert.deepEqual(resultados.map((r) => r.ok), [true, true]);
  assert.deepEqual(resultados.map((r) => r.onirico.especie), ['Brasinha', 'Sementil']);
  assert.equal(s.idle.incubadora.chocando.length, 0, 'nada fica chocando');
  assert.ok(s.idle.equipe.some((m) => m.especie === 'Brasinha'));
  assert.ok(s.idle.equipe.some((m) => m.especie === 'Sementil'));
});

// ---------- N23 ----------
test('N23: onírico chocado nasce com uid único e estável', () => {
  const s = save();
  assert.equal(s.idle.equipe.length, 1, 'equipe inicial: só o Penumbrio');
  const r1 = chocarOvo(s, { especie: 'Brasinha', forma: 'natural', obtidoEm: T0 }, rngFixo(0.99));
  assert.equal(r1.ok, true);
  assert.equal(r1.onirico.uid, 'ovo1_1', 'antes: undefined');
  const r2 = chocarOvo(s, { especie: 'Sementil', forma: 'natural', obtidoEm: T0 }, rngFixo(0.99));
  assert.equal(r2.onirico.uid, 'ovo2_2', 'contador monotônico, sem colisão');
  assert.notEqual(r1.onirico.uid, r2.onirico.uid);
});

test('N23: ovo T5 do Passe também nasce com uid; nascidos entram na formação', () => {
  const s = save();
  const r = chocarOvo(s, { tipo: 'ovoT5', temporada: '2026-12', tema: 'astral', elenco: ['Solarin'] }, rngFixo(0.99));
  assert.equal(r.ok, true);
  assert.equal(typeof r.onirico.uid, 'string', 'antes: undefined');
  assert.ok(r.onirico.uid.length > 0);
  const membros = membrosFormacao(s.idle).map(({ m }) => m.uid);
  assert.ok(membros.includes(r.onirico.uid), 'nascido com uid entra em membrosFormacao');
  assert.ok(membros.includes('ini0'), 'inicial segue na formação');
});

test('N23: abrirOvoPasse direto também devolve uid', () => {
  const ovo = abrirOvoPasse({ tipo: 'ovoT5', temporada: '2026-12', tema: 'astral', elenco: ['Solarin'] }, rngFixo(0.99));
  assert.equal(ovo.especie, 'Solarin');
  assert.equal(typeof ovo.uid, 'string');
  assert.ok(ovo.uid.length > 0);
  const outro = abrirOvoPasse({ tipo: 'ovoT5', temporada: '2026-12', tema: 'astral', elenco: ['Solarin'] }, rngFixo(0.99));
  assert.notEqual(ovo.uid, outro.uid, 'dois ovos do Passe não colidem');
});
