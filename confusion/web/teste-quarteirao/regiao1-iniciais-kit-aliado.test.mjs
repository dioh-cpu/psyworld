import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, executar, kitDe, resumoBatalha } from './regiao1-estrategia-regras.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';

const inicial = (especie, id = 'a', lado = 'a', nivel = 5) => criarUnidade({
  id, especie, lado, nivel, tier: 4, estrelas: 1, curvaNivelMiniPiloto: true, baseClasseMini: lado === 'a',
});
const marcarTurno = (b, u) => { b.fila = [u.id]; assert.equal(atorAtual(b), u); };
const usar = (b, u, idx, alvo = 'i', rng = () => .1) => {
  marcarTurno(b, u);
  executar(b, { tipo: 'habilidade', idx, alvo }, rng);
  assert.equal(b.evento.hab.id, u.kit[idx].id);
};

test('Brasinha aplica queimadura e sangramento separadamente e ambas tiram HP no turno inimigo', () => {
  const a = inicial('Brasinha'), i = inicial('Tatuveludo', 'i', 'i');
  const j = inicial('Tatuveludo', 'j', 'i');
  for (const alvo of [i, j]) Object.assign(alvo, { hpMax: 1000, hp: 1000, def: 30 });
  const b = criarBatalha([a], [i, j], { campanhaMini: true });
  assert.equal(a.kit[0].mult, 1.3);
  usar(b, a, 0);
  assert.equal(a.cd[0], 1);
  assert.deepEqual(b.evento.alvos.map(e => e.efeitos), [['queimadura', 'sangramento']]);
  assert.equal(i.efeitos.queimadura.turnos, 3);
  assert.equal(i.efeitos.sangramento.turnos, 2);
  assert.equal(j.efeitos.sangramento, undefined, 'o sangramento fica restrito ao golpe de alvo único');
  const vida = i.hp, dot = i.efeitos.queimadura.valor + i.efeitos.sangramento.valor;
  marcarTurno(b, i);
  executar(b, { tipo: 'defender' }, () => .1);
  assert.equal(i.hp, vida - dot);
  assert.equal(i.efeitos.queimadura.turnos, 2);
  assert.equal(i.efeitos.sangramento.turnos, 1);
  assert.ok(resumoBatalha(b).estatisticas.find((row) => row.id === a.id).dano > 0);
  usar(b, a, 1);
  assert.deepEqual(b.evento.alvos.map((e) => e.efeitos), [['queimadura'], ['queimadura']], 'área conserva só queimadura');
});

test('Espora Verde cura agora, escuda por três turnos e regenera a equipe; Raiz Viva continua ofensiva', () => {
  const a = inicial('Sementil'), parceiro = inicial('Gotalume', 'p'), i = inicial('Tatuveludo', 'i', 'i');
  const b = criarBatalha([a, parceiro], [i], { campanhaMini: true });
  const hpAntes = new Map([a, parceiro].map((u) => [u.id, u.hp = Math.round(u.hpMax / 2)]));
  usar(b, a, 1);
  for (const u of [a, parceiro]) {
    assert.equal(u.hp - hpAntes.get(u.id), Math.round(u.hpMax * .05 + a.atk * .6));
    assert.equal(u.efeitos.escudo.valor, Math.round(u.hpMax * .12));
    assert.equal(u.efeitos.escudo.turnos, 3);
    assert.equal(u.efeitos.regeneracao.turnos, 3);
  }
  const vida = parceiro.hp;
  marcarTurno(b, parceiro);
  executar(b, { tipo: 'defender' }, () => .1);
  assert.equal(parceiro.hp - vida, Math.round(parceiro.hpMax * .07));
  Object.assign(i, { hpMax: 1000, hp: 1000 });
  usar(b, a, 0);
  assert.ok(i.hp < 1000, 'Raiz Viva ainda é um ataque');
  assert.deepEqual([i.efeitos.provocado?.fonte, i.efeitos.provocado?.turnos], [a.id, 2]);
  marcarTurno(b, i);
  executar(b, { tipo: 'atacar', alvo: parceiro.id }, () => .1);
  assert.equal(b.evento.alvos[0].id, a.id, 'o alvo único é redirecionado para Sementil');
});

test('Gotalume cura todos os aliados e purifica, Arco Ciano enfraquece; Vaelirion preserva e melhora a técnica', () => {
  const a = inicial('Gotalume'), parceiro = inicial('Sementil', 'p'), i = inicial('Tatuveludo', 'i', 'i');
  const b = criarBatalha([a, parceiro], [i], { campanhaMini: true });
  for (const u of [a, parceiro]) {
    u.hp = Math.round(u.hpMax / 2);
    u.efeitos.ataque_baixo = { turnos: 3, valor: 0, fonte: 'i' };
  }
  const hp = parceiro.hp;
  usar(b, a, 1);
  assert.equal(parceiro.hp - hp, Math.round(parceiro.hpMax * .24 + a.atk * .6));
  for (const u of [a, parceiro]) assert.equal(u.efeitos.ataque_baixo, undefined);
  assert.equal(a.cd[1], 3);
  usar(b, a, 0, i.id, () => .65); // 65% não passava com a chance de 60% no kit anterior.
  assert.equal(i.efeitos.ataque_baixo.turnos, 2);
  const f3 = inicial('Vaelirion', 'f3', 'a', 45);
  assert.equal(f3.classe, 'mago');
  assert.equal(f3.elemento, 'agua');
  assert.equal(f3.kit[1].id, 'veu_gelado');
  assert.equal(f3.kit[1].mult, .2592);
  assert.equal(f3.kit[1].limpa, true);
});

test('a ficha usa exatamente o kit aliado e dificuldade não ganha buff em clones inimigos', () => {
  for (const especie of ['Brasinha', 'Gotalume', 'Sementil', 'Ignaraz', 'Vaelirion', 'Florivel']) {
    const ficha = fichaOnirico({ uid: 'a', especie, nivel: 5, tier: 4, estrelas: 1 });
    assert.deepEqual(ficha.kitCombate, inicial(especie).kit);
    const inimigo = inicial(especie, 'i', 'i');
    assert.deepEqual(inimigo.kit, kitDe(especie, inimigo.papel, inimigo.elemento));
  }
  const brasinha = inicial('Brasinha', 'i', 'i');
  assert.equal(brasinha.kit[0].mult, 1.25);
  assert.deepEqual(brasinha.kit[0].efeitos.map((e) => e.id), ['queimadura']);
  assert.equal(inicial('Sementil', 'i', 'i').kit[1].escudo, .10);
  assert.equal(inicial('Sementil', 'i', 'i').kit[1].cura, undefined);
  assert.equal(inicial('Gotalume', 'i', 'i').kit[1].mult, .20);
  assert.equal(inicial('Gotalume', 'i', 'i').kit[0].efeitos[0].chance, .60);
});

test('N370: o Kit oferece as artes oficiais estáticas da Forma 2 de Vaelith e Brotavel', async () => {
  const { formasDoInicialKit } = await import('./regiao1-kit-boas-vindas.js');
  const { existsSync } = await import('node:fs');
  for (const [slug, nome] of [['gotalume','Vaelith'], ['sementil','Brotavel']]) {
    const f = formasDoInicialKit(slug)[1];
    assert.deepEqual(f, { nome, forma:2, clip:null, quadro:`../../../assets/monsters/${nome.toLowerCase()}/sprite-front.png` });
    assert.ok(existsSync(new URL(f.quadro, import.meta.url)));
  }
  assert.ok(formasDoInicialKit('brasinha')[1].clip);
});
