import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, decidir, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import { INDICE_SUPREMA_MINI as SUP, estadoSupremaMini as estado } from './regiao1-mini-suprema.js';
import { avaliarEstrelasFase } from './regiao1-campanha-mini-regras.js';
const rng = () => 0.5;
const autoRng = () => 0.1;
const unidade = (id, lado) => {
  const u = criarUnidade({ id, especie: 'Brasinha', nivel: 5, lado });
  return Object.assign(u, { hp: 1000000, hpMax: 1000000, atk: lado === 'a' ? 10 : 1 });
};
const ataque = { tipo: 'atacar' }, defesa = { tipo: 'defender' }, esperar = { tipo: 'esperar' };
const usar = (idx = SUP) => ({ tipo: 'habilidade', idx });
function irAte(b, id) {
  for (let n = 0; n < 30; n++) {
    const u = atorAtual(b);
    if (u.id === id) return u;
    executar(b, ataque, rng);
  }
  assert.fail('O ator não chegou ao seu turno');
}
const setup = (ondas = []) => {
  const orig = unidade('a', 'a'), parceiro = unidade('b', 'a'), inimigo = unidade('i', 'i');
  const kitAnterior = orig.kit;
  const b = criarBatalha([orig, parceiro], [inimigo], { campanhaMini: true, ondas });
  return { b, kitAnterior, orig, parceiro: b.aliados[1], a: b.aliados[0], inimigo };
};

test('só Mini aliada tem quarto slot; os três golpes e a IA inimiga mantêm o kit', () => {
  const { b, kitAnterior, a, inimigo } = setup();
  assert.equal(a.kit.length, 4);
  assert.deepEqual(a.kit.slice(0, 3), kitAnterior);
  assert.equal(inimigo.kit.length, 3);
  assert.equal(criarBatalha([unidade('n', 'a')], [inimigo]).aliados[0].kit.length, 3);
  assert.equal(decidir(b, inimigo, autoRng).idx === SUP, false);
});

test('dois ataques próprios liberam; espera, defesa, dano de outro turno e terceira habilidade não contam como uso da Suprema', () => {
  const { b, a, parceiro } = setup();
  irAte(b, 'a');
  const turnos = b.turnos;
  executar(b, usar(), rng);
  assert.equal(b.turnos, turnos, 'uma tentativa travada não vira ataque e não gasta o turno');
  executar(b, defesa, rng);
  irAte(b, 'a'); executar(b, esperar, rng);
  irAte(b, 'a');
  assert.deepEqual(estado(a), { faltamAtaques: 2, recarga: 0, liberada: false });
  assert.equal(estado(parceiro).liberada, true, 'carga individual');
  executar(b, usar(2), rng);
  assert.equal(resumoBatalha(b).supremasUsadas, 0);
  assert.equal(estado(a).faltamAtaques, 2, 'o terceiro golpe do Brasinha é apoio');
  irAte(b, 'a'); executar(b, usar(0), rng);
  assert.equal(estado(a).faltamAtaques, 1);
  irAte(b, 'a'); executar(b, ataque, rng);
  assert.equal(estado(a).liberada, true);
  irAte(b, 'a'); executar(b, usar(), rng);
  assert.equal(resumoBatalha(b).supremasUsadas, 1);
  assert.equal(estado(a).recarga, 4);
  assert.equal(a.cd.length, 3);
  for (let resta = 3; resta >= 0; resta--) {
    irAte(b, 'a'); executar(b, defesa, rng);
    assert.equal(estado(a).recarga, resta);
  }
  irAte(b, 'a');
  assert.equal(estado(a).liberada, true);
});

test('Auto não usa travada, usa disponível, e a recarga persiste ao limpar a onda', () => {
  const { b, a, inimigo } = setup([[unidade('w2', 'i')]]);
  // Torna a quarta a melhor opção nesse cenário determinístico; demais testes cobrem kit intacto.
  a.kit[SUP] = { ...a.kit[SUP], mult: 3 };
  assert.notEqual(decidir(b, irAte(b, 'a'), autoRng).idx, SUP);
  executar(b, ataque, rng); irAte(b, 'a'); executar(b, ataque, rng); irAte(b, 'a');
  inimigo.hp = 1;
  const acao = decidir(b, a, autoRng);
  assert.equal(acao.idx, SUP);
  executar(b, acao, rng);
  assert.equal(b.onda, 2);
  assert.equal(estado(a).recarga, 4);
  assert.notEqual(decidir(b, irAte(b, 'a'), autoRng).idx, SUP);
});

test('terceira estrela por Suprema lê uso exclusivo da quarta na Mini', () => {
  const { b } = setup();
  irAte(b, 'a'); executar(b, usar(2), rng);
  const fase = { condicaoEstrela3: { tipo: 'suprema', minimo: 1 } };
  assert.equal(avaliarEstrelasFase(fase, { ...resumoBatalha(b), venceu: true }).estrela3, false);
  irAte(b, 'a'); executar(b, ataque, rng);
  irAte(b, 'a'); executar(b, ataque, rng);
  irAte(b, 'a'); executar(b, usar(), rng);
  assert.equal(avaliarEstrelasFase(fase, { ...resumoBatalha(b), venceu: true }).estrela3, true);
});

test('Suprema exclusiva do Abyssar sorteia cada efeito por inimigo e cura só pelo HP retirado', () => {
  const org = criarUnidade({ id: 'aby', especie: 'Abyssar', nivel: 50, lado: 'a', tier: 5 });
  Object.assign(org, { hp: 100, hpMax: 10000, atk: 500, equip: { precisao: 0.4 }, efeitos: { panico: { turnos: 3 } } });
  const ii = [unidade('i1', 'i'), unidade('i2', 'i'), unidade('i3', 'i'), unidade('i4', 'i')];
  ii[0].efeitos = { escudo: { turnos: 3, valor: 150 } }; ii[2].hp = 10; ii[3].hp = 0;
  const b = criarBatalha([org], ii, { campanhaMini: true });
  const a = irAte(b, 'aby');
  assert.equal(a.kit[2].id, 'hora_terror');
  assert.equal(a.kit[SUP].id, 'mini_suprema_abyssar');
  assert.equal(a.kit[2].nome, 'Death Time');
  assert.equal(a.kit[SUP].nome, 'Hora do Terror');
  a.supremaMini.ataques = 2;
  // Chance fixa mesmo sob bônus de Trevas, precisão e Pânico; RNG alternado dá resultados diferentes.
  const vetor = [.1, .9, .1, .9, .1, .9, .1, .9, .1, .9];
  let chamada = 0;
  const hpAntes = ii.slice(0, 3).map(x => x.hp);
  const especial = a.kit[SUP];
  const aHP = a.hp;
  executar(b, usar(), () => vetor[chamada++ % vetor.length]);
  assert.deepEqual(b.evento.alvos.map(x => x.id), ['i1', 'i2', 'i3']);
  const danoReal = hpAntes.reduce((s, x, i) => s + (x - ii[i].hp), 0);
  assert.ok(b.evento.alvos[0].absorvido > 0);
  assert.equal(ii[2].hp, 0);
  assert.equal(b.evento.roubo, Math.round(danoReal * 0.10));
  assert.equal(a.hp - aHP, Math.round(danoReal * 0.10));
  assert.ok(b.evento.alvos[0].efeitos.length > 0 && b.evento.alvos[0].efeitos.length < 5);
  assert.ok(b.evento.alvos[1].efeitos.length > 0 && b.evento.alvos[1].efeitos.length < 5);
  assert.equal(new Set(especial.efeitos.map(x => x.id)).size, 5);
  assert.equal(estado(a).recarga, 4);
  assert.equal(a.cd[2], 0, 'a quarta não usa a recarga de Death Time');
});

test('Abyssar: os cinco efeitos têm 50% individual sem bônus de Trevas', async () => {
  const { chanceEfeitoNegativo } = await import('./regiao1-estrategia-regras.js');
  const a = criarUnidade({ id: 'aby', especie: 'Abyssar', nivel: 50, lado: 'a', tier: 5 });
  const alvo = unidade('i', 'i');
  criarBatalha([a], [alvo], { campanhaMini: true });
  for (const efeito of a.kit[SUP].efeitos) assert.equal(chanceEfeitoNegativo(efeito, a, alvo), 0.5);
  const { clipeFormaAbyssar, duracaoEstimada } = await import('./regiao1-vfx.js');
  const ev = { especieAtor: 'Abyssar', arteAtor: 'assets/confusion/animacoes/abyssar-f3/idle-direita.webm', hab: a.kit[2] };
  assert.match(clipeFormaAbyssar(ev.especieAtor, ev.arteAtor, ev.hab.id).clip, /1000359486\.mp4$/);
  assert.equal(duracaoEstimada(ev, false, 1), 12700);
  assert.equal(duracaoEstimada(ev, false, 2), 6350);
  assert.equal(clipeFormaAbyssar('Inimigo', ev.arteAtor, 'hora_terror'), undefined);
  const quarta = a.kit[SUP];
  const cfg = clipeFormaAbyssar('Abyssar', ev.arteAtor, quarta.id);
  assert.match(cfg.clip, /1000359516\.mp4$/);
  assert.equal(cfg.cinema, true);
  assert.equal(clipeFormaAbyssar('Inimigo', ev.arteAtor, quarta.id), undefined);
  const eventoQuarta = { ...ev, hab: quarta };
  assert.equal(duracaoEstimada(eventoQuarta, false, 1), 10240);
  assert.equal(duracaoEstimada(eventoQuarta, false, 2), 5120);
});

test('Perseguição sorteia até três vivos e nunca atinge um quarto, inclusive após abates', async () => {
  const { clipeFormaAbyssar } = await import('./regiao1-vfx.js');
  const sorteio = (r, fragil) => {
    const a = criarUnidade({ id: 'aby', especie: 'Abyssar', nivel: 50, lado: 'a', tier: 5 });
    Object.assign(a, { hp: 100000, hpMax: 100000, atk: 150 });
    const alvos = Array.from({ length: 4 }, (_, i) => unidade('i' + i, 'i'));
    if (fragil) alvos.forEach(u => { u.hp = 1; });
    const b = criarBatalha([a], alvos, { campanhaMini: true });
    irAte(b, 'aby');
    executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i3' }, () => r);
    return { b, alvos };
  };
  const um = sorteio(.1, false), outro = sorteio(.9, false), abates = sorteio(.1, true);
  assert.deepEqual([...new Set(um.b.evento.alvos.map(x => x.id))], ['i0', 'i1', 'i2']);
  assert.deepEqual([...new Set(outro.b.evento.alvos.map(x => x.id))], ['i3', 'i2', 'i1']);
  assert.equal(um.b.evento.alvos.length, 5);
  assert.equal(um.alvos[3].hp, 1000000);
  assert.equal(abates.alvos[3].hp, 1);
  assert.equal(clipeFormaAbyssar('Abyssar', '', 'perseguicao')?.porAlvo, true);
});

test('Death Time provoca todos os inimigos, aplica os bônus próprios e adianta a Suprema uma vez', () => {
  const a = criarUnidade({ id: 'aby', especie: 'Abyssar', nivel: 50, lado: 'a', tier: 5 });
  Object.assign(a, { hp: 30000, hpMax: 100000, atk: 180, def: 0 });
  const aliado = unidade('parceiro', 'a'), foes = ['i0', 'i1', 'i2', 'i3'].map(id => unidade(id, 'i'));
  const b = criarBatalha([a, aliado], foes, { campanhaMini: true });
  const atual = b.aliados[0];
  const vez = id => { b.fila = [id]; b.iniciado = ''; b.jaIniciou = true; };
  vez('aby'); atorAtual(b); atual.cd[1] = 3;
  atual.supremaMini.ataques = 1;
  executar(b, usar(2), () => .99);
  assert.equal(atual.cd[1], 2);
  assert.equal(atual.cd[2], 6);
  assert.equal(atual.efeitos.panico.critico, .10);
  assert.equal(atual.efeitos.panico.rouboVida, .15);
  assert.deepEqual(b.evento.provocados, foes.map(u => u.id));
  assert.equal(estado(atual).liberada, true);
  for (const u of foes) {
    vez(u.id);
    executar(b, { tipo: 'atacar', alvo: 'parceiro' }, () => .99);
    assert.equal(b.evento.alvo, 'aby');
  }
  assert.equal(aliado.hp, aliado.hpMax);
  vez('aby');
  const antes = foes[0].hp;
  executar(b, { tipo: 'atacar', alvo: 'i0' }, (()=>{
    const rolls = [.5,.19,.99]; let i=0; return ()=> rolls[i++ % rolls.length];
  })());
  assert.equal(b.evento.alvos[0].critico, true);
  assert.equal(b.evento.roubo, Math.round((antes - foes[0].hp) * .15));
  atual.cd[2] = 0; atual.supremaMini.recarga = 4; vez('aby');
  executar(b, usar(2), () => .99);
  assert.equal(estado(atual).recarga, 2, 'turno normal mais um pelo uso de Death Time');
  vez('aby'); executar(b, defesa, () => .99);
  assert.equal(estado(atual).recarga, 1, 'o bônus não reaplica em outro turno');
});

test('Golpe Decisivo do Brasinha F1 atinge uma vez cada inimigo vivo em campo e ignora alvo escolhido', () => {
  for (const quantidade of [1, 3]) {
    const a = criarUnidade({ id: 'brasinha', especie: 'Brasinha', nivel: 5, lado: 'a', formaFase: 1, tier: 4 });
    const aliado = unidade('aliado', 'a');
    const vivos = Array.from({ length: quantidade }, (_, i) => unidade('inimigo-' + i, 'i'));
    const morto = unidade('morto', 'i');
    morto.hp = 0;
    const reforco = unidade('reforco', 'i');
    const kitBase = a.kit;
    const b = criarBatalha([a, aliado], [...vivos, morto], { campanhaMini: true, ondas: [[reforco]] });
    const h = a.kit[SUP];
    assert.deepEqual(a.kit.slice(0, SUP), kitBase);
    assert.equal(h.id, 'mini_suprema_guerreiro');
    assert.equal(h.nome, 'Golpe Decisivo');
    assert.equal(h.tipo, 'dano');
    assert.equal(h.alvo, 'todos');
    assert.equal(h.mult, 1.65);
    assert.equal(h.cd, 4);
    assert.equal(h.arteSuprema?.clip, 'assets/confusion/interface/vfx/flow-lote-10/fogo-plasma.mp4');
    assert.equal(h.arteSuprema?.impactoMs, 1600);
    assert.equal(estado(a).faltamAtaques, 2);
    irAte(b, a.id);
    a.supremaMini.ataques = 2;
    const antes = [a.hp, aliado.hp, reforco.hp];
    // O clique em um alvo específico não pode estreitar o ataque em área.
    executar(b, { ...usar(), alvo: vivos.at(-1).id }, rng);
    assert.deepEqual(b.evento.alvos.map(x => x.id), vivos.map(x => x.id));
    assert.equal(b.evento.area, quantidade > 1);
    assert.ok(vivos.every(x => x.hp < x.hpMax));
    assert.equal(morto.hp, 0);
    assert.deepEqual([a.hp, aliado.hp, reforco.hp], antes);
    assert.equal(estado(a).recarga, 4);
    assert.equal(resumoBatalha(b).supremasUsadas, 1);
  }
});

test('a Suprema em área independe da paleta do Brasinha; outras espécies, formas e técnicas permanecem como antes', () => {
  const alvo = unidade('inimigo', 'i');
  const habilidade = (especie, formaFase, brilhante = false) => {
    const u = criarUnidade({ id: 'atual', especie, nivel: 5, lado: 'a', tier: 4, formaFase });
    u.brilhante = brilhante;
    criarBatalha([u], [alvo], { campanhaMini: true });
    return u.kit[SUP];
  };
  assert.deepEqual(habilidade('Brasinha', 1, true), habilidade('Brasinha', 1));
  for (const [especie, forma] of [['Brasinha', 2], ['Brasinha', 3], ['Ignavor', 2], ['Ignaraz', 3], ['Olarinho', 1]]) {
    const h = habilidade(especie, forma);
    assert.equal(h.id, 'mini_suprema_guerreiro', especie + '/' + forma);
    assert.equal(h.alvo, 'um', especie + '/' + forma);
  }
  const outro = habilidade('Tatuveludo', 1);
  assert.equal(outro.id, 'mini_suprema_tanque');
  assert.equal(outro.alvo, 'aliados');
});
