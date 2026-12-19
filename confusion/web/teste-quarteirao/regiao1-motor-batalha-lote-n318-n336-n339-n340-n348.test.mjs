import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from './regiao1-estrategia-regras.js';
import { criarEstadoDomadorBatalha } from './regiao1-domadores-regras.js';
// O Domador fica fora da batalha no jogo (DOMADOR_BALANCO.ageNaBatalha = false); aqui o mecanismo dormente segue testado.
M.DOMADOR_BALANCO.ageNaBatalha = true;
// Lote Motor de batalha (N318, N336, N339, N340, N348) — regiao1-estrategia-regras.js.
// Cada teste falha no HEAD antes do fix e passa depois; os controles fixam o
// comportamento que NÃO muda (efeito aplicado sem invencível, H2 com arma, etc.).
const rng0 = () => 0;
const un = (id, lado, especie = 'Ignavor', nivel = 20, equip = null) =>
  M.criarUnidade({ id, especie, nivel, lado, equip });
const ateLado = (b, lado) => { let g = 0; while (M.atorAtual(b)?.lado !== lado && g++ < 50) M.executar(b, { tipo: 'defender' }, rng0); };

// ---------- N318: golpe anulado por Invencível ----------
test('N318 golpe anulado por Invencível não aplica efeitos nem dispara contra-ataque', () => {
  const a = un('a', 'a'); a.kit[1] = { id: 'h', nome: 'H', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [{ id: 'sangramento', turnos: 2, chance: 1 }] };
  const i = un('i', 'i', 'Ignavor', 1, { contraAtaque: 1 });
  i.efeitos.invencivel = { turnos: 99 };
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i' }, rng0);
  assert.equal(b.evento.alvos[0]?.valor, 0);
  assert.equal(i.efeitos.sangramento, undefined);
  assert.equal(b.evento.contras, undefined);
  assert.equal(i.hp, i.hpMax);
});
test('N318 controle: sem invencível o efeito aplica e o contra-ataque dispara', () => {
  const a = un('a', 'a'); a.kit[1] = { id: 'h', nome: 'H', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [{ id: 'sangramento', turnos: 2, chance: 1 }] };
  const i = un('i', 'i', 'Ignavor', 1, { contraAtaque: 1 });
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i' }, rng0);
  assert.ok(i.efeitos.sangramento);
  assert.equal(b.evento.contras?.length, 1);
});
test('N318 domador: golpe anulado por Invencível não aplica efeito', () => {
  const a = un('a', 'a'); const i = un('i', 'i', 'Ignavor', 1);
  i.efeitos.invencivel = { turnos: 99 };
  const dom = criarEstadoDomadorBatalha({});
  const b = M.criarBatalha([a], [i], { domador: dom });
  b.domador.habilidades[0] = { nome: 'Golpe Domador', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [{ id: 'sangramento', turnos: 2, chance: 1 }] };
  b.domador.recargas = [0, 0, 0];
  ateLado(b, 'a');
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng0);
  assert.deepEqual(b.eventoDomador.alvos[0]?.efeitos, []);
});

// ---------- N336: ataque básico e efeitos de Arma Única ----------
test('N336 Atacar não dispara efeito de Arma Única com alvo tecnica', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'escudo_proprio', valor: 0.15 } } });
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 1)]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng0);
  assert.equal(b.evento.escudoProprio, undefined);
  assert.equal(a.efeitos.escudo, undefined);
});
test('N336 controle: a H2 (idx 1) com a mesma arma ganha o escudo_proprio', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'escudo_proprio', valor: 0.15 } } });
  a.kit[1] = { id: 'h', nome: 'H', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [] };
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 1)]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i' }, rng0);
  assert.equal(b.evento.escudoProprio, true);
  assert.ok(a.efeitos.escudo?.valor > 0);
});
test('N336 abate com Atacar não reduz a recarga da H2 (só o tick da rodada)', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'recarga_abate' } } });
  a.cd = [0, 2, 0];
  const i = un('i', 'i', 'Ignavor', 1); i.hp = 1;
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng0);
  assert.equal(i.hp, 0);
  assert.equal(a.cd[1], 1);
});
test('N336 controle: abate com a H2 reduz a recarga (recarga_abate de tecnica)', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'recarga_abate' } } });
  // H2 pronta (cd 0) e com cd 2 ao usar: o abate tira 1 da recarga que ela mesma gerou.
  a.kit[1] = { id: 'h', nome: 'H', tipo: 'dano', alvo: 'um', mult: 1, cd: 2, efeitos: [] };
  a.cd = [0, 0, 0];
  const i = un('i', 'i', 'Ignavor', 1); i.hp = 1;
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i' }, rng0);
  assert.equal(i.hp, 0);
  assert.equal(a.cd[1], 1);
});
test('N336 fallback de H3 em recarga não dispara efeito de alvo suprema num Atacar', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'suprema', tipo: 'recarga_abate' } } });
  a.cd = [0, 0, 2];
  const i = un('i', 'i', 'Ignavor', 1); i.hp = 1;
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 2, alvo: 'i' }, rng0);
  assert.equal(b.evento.tipo, 'atacar');
  assert.equal(a.cd[2], 1);
});

// ---------- N339: onda limpa por campo no início da rodada ----------
const batalhaComCampo = (cdAliado = [2, 2, 2]) => {
  const a = un('a', 'a'); a.cd = cdAliado;
  const i1 = un('i1', 'i', 'Ignavor', 1);
  const i2 = un('i2', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([a], [i1], { ondas: [[i2]] });
  b.rngCampo = rng0;
  b.campos = [{ id: 'c1', lado: 'i', fonte: 'a', turnos: 5, mult: 100, elemento: 'neutro', chance: 0, nome: 'Enxame' }];
  return { a, b };
};
test('N339 campo que limpa a onda no início da rodada avança a rodada só 1 vez', () => {
  const { a, b } = batalhaComCampo();
  const ator = M.atorAtual(b);
  assert.equal(b.rodada, 1);
  assert.equal(b.onda, 2);
  assert.deepEqual(a.cd, [1, 1, 1]);
  assert.equal(b.campos[0]?.turnos, 4);
  assert.ok(ator);
});
test('N339 pausarParaVisual: 2ª chamada após o VFX não avança a rodada de novo', () => {
  const { a, b } = batalhaComCampo();
  assert.equal(M.atorAtual(b, { pausarParaVisual: true }), null);
  assert.equal(b.rodada, 1);
  b.antes = []; // a tela consome b.antes no render() entre as chamadas (regiao1-batalha-tela.js:733-735)
  const ator = M.atorAtual(b, { pausarParaVisual: true });
  assert.equal(b.rodada, 1);
  assert.deepEqual(a.cd, [1, 1, 1]);
  assert.ok(ator);
});
test('N339 controle: rodada normal avança 1 após todos agirem', () => {
  const a = un('a', 'a'); const i = un('i', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([a], [i]);
  M.atorAtual(b); M.executar(b, { tipo: 'esperar' }, rng0);
  M.atorAtual(b); M.executar(b, { tipo: 'esperar' }, rng0);
  const ator = M.atorAtual(b);
  assert.equal(b.rodada, 2);
  assert.ok(ator);
});

// ---------- N340: Defender apagado na virada ----------
test('N340 postura de defesa sobrevive à virada da rodada e é consumida ao ser atingido', () => {
  const a = un('a', 'a', 'Ignavor', 1);
  const i = un('i', 'i', 'Ignavor', 20);
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'i');
  M.executar(b, { tipo: 'defender' }, rng0); // inimigo passa defendendo
  M.executar(b, { tipo: 'defender' }, rng0); // aliado defende por último na rodada 1
  const atorR2 = M.atorAtual(b); // virada para a rodada 2
  assert.equal(b.rodada, 2);
  assert.equal(atorR2?.id, 'i');
  assert.equal(a.defendendo, true);
  M.executar(b, { tipo: 'atacar', alvo: 'a' }, rng0);
  assert.equal(a.defendendo, false);
});
test('N340 postura dura até o próximo turno de quem defendeu (sem ser atingido)', () => {
  const a = un('a', 'a', 'Ignavor', 1);
  const i = un('i', 'i', 'Ignavor', 20);
  const b = M.criarBatalha([a], [i]);
  ateLado(b, 'i');
  M.executar(b, { tipo: 'esperar' }, rng0);
  M.executar(b, { tipo: 'defender' }, rng0); // aliado defende por último
  M.atorAtual(b); // rodada 2, inimigo
  M.executar(b, { tipo: 'esperar' }, rng0);
  assert.equal(a.defendendo, true);
  const ator = M.atorAtual(b); // turno do aliado na rodada 2
  assert.equal(ator?.id, 'a');
  assert.equal(a.defendendo, false);
});
test('N340 postura sobrevive à troca de onda', () => {
  const a = un('a', 'a', 'Ignavor', 1);
  const i1 = un('i1', 'i', 'Ignavor', 20);
  const i2 = un('i2', 'i', 'Ignavor', 20);
  const b = M.criarBatalha([a], [i1], { ondas: [[i2]] });
  ateLado(b, 'i'); // inimigo rápido da onda 1 age primeiro e passa defendendo
  M.executar(b, { tipo: 'defender' }, rng0);
  M.executar(b, { tipo: 'defender' }, rng0); // aliado defende por último na onda 1
  // O campo só entra agora: se já estivesse ativo, limparia a onda 1 no início
  // da rodada 1 (antes do aliado defender) e a onda 2 no início da rodada 2.
  b.rngCampo = rng0;
  b.campos = [{ id: 'c1', lado: 'i', fonte: 'a', turnos: 5, mult: 1000, elemento: 'neutro', chance: 0, nome: 'Enxame' }];
  const ator = M.atorAtual(b); // campo limpa a onda 1; onda 2 entra; inimigo rápido age primeiro
  assert.equal(b.onda, 2);
  assert.equal(ator?.id, 'i2');
  assert.equal(a.defendendo, true);
});

// ---------- N348: decidir ignora provocado ----------
test('N348 provocado não escolhe habilidade não-dano; o ataque forçado mira o tanque', () => {
  const t = M.criarUnidade({ id: 't', especie: 'Brotavel', nivel: 20, lado: 'a' });
  const e = un('e', 'i', 'Ignavor', 20);
  e.kit[1] = { id: 'inv', nome: 'Inv', tipo: 'apoio', alvo: 'si', cd: 0, efeitos: [{ id: 'invencivel', turnos: 1 }] };
  e.hp = Math.floor(e.hpMax * 0.4);
  const b = M.criarBatalha([t], [e]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 0, alvo: 'e' }, rng0); // Raiz Viva (provocado 2)
  assert.equal(e.efeitos.provocado?.fonte, 't');
  const dec = M.decidir(b, e, rng0);
  assert.ok(dec.tipo !== 'habilidade' || e.kit[dec.idx]?.tipo === 'dano');
  M.executar(b, dec, rng0);
  assert.equal(b.evento.alvos[0]?.id, 't');
});
test('N348 controle: sem provocado, o inimigo ferido pode escolher a habilidade não-dano', () => {
  const t = M.criarUnidade({ id: 't', especie: 'Brotavel', nivel: 20, lado: 'a' });
  const e = un('e', 'i', 'Ignavor', 20);
  e.kit[1] = { id: 'inv', nome: 'Inv', tipo: 'apoio', alvo: 'si', cd: 0, efeitos: [{ id: 'invencivel', turnos: 1 }] };
  e.hp = Math.floor(e.hpMax * 0.4);
  const b = M.criarBatalha([t], [e]);
  const dec = M.decidir(b, e, rng0);
  assert.deepEqual(dec, { tipo: 'habilidade', idx: 1, alvo: 'e' });
});
test('N348 provocado não escolhe Defender', () => {
  const t = M.criarUnidade({ id: 't', especie: 'Brotavel', nivel: 20, lado: 'a' });
  const e = M.criarUnidade({ id: 'e', especie: 'Ignavor', nivel: 20, lado: 'i', papeis: { Ignavor: 'defesa' } });
  const f = un('f', 'i', 'Ignavor', 1); f.hp = Math.floor(f.hpMax * 0.3);
  e.kit = [
    { id: 'c1', nome: 'C1', tipo: 'cura', alvo: 'si', mult: 0.5, cd: 0, efeitos: [] },
    { id: 'c2', nome: 'C2', tipo: 'cura', alvo: 'si', mult: 0.5, cd: 0, efeitos: [] },
  ];
  e.cd = [0, 0, 0]; e.hp = e.hpMax;
  e.efeitos.provocado = { turnos: 2, fonte: 't' };
  const b = M.criarBatalha([t], [e, f]);
  assert.notEqual(M.decidir(b, e, () => 0.1).tipo, 'defender');
});
test('N348 controle: sem provocado, o defensor ferido pode escolher Defender', () => {
  const t = M.criarUnidade({ id: 't', especie: 'Brotavel', nivel: 20, lado: 'a' });
  const e = M.criarUnidade({ id: 'e', especie: 'Ignavor', nivel: 20, lado: 'i', papeis: { Ignavor: 'defesa' } });
  const f = un('f', 'i', 'Ignavor', 1); f.hp = Math.floor(f.hpMax * 0.3);
  e.kit = [
    { id: 'c1', nome: 'C1', tipo: 'cura', alvo: 'si', mult: 0.5, cd: 0, efeitos: [] },
    { id: 'c2', nome: 'C2', tipo: 'cura', alvo: 'si', mult: 0.5, cd: 0, efeitos: [] },
  ];
  e.cd = [0, 0, 0]; e.hp = e.hpMax;
  const b = M.criarBatalha([t], [e, f]);
  assert.equal(M.decidir(b, e, () => 0.1).tipo, 'defender');
});
test('N348 auto-Suprema aliada de cura/apoio não dispara com provocado', () => {
  // Classe suporte explícita: a Suprema Mini é o Pulso Restaurador (cura), não dano.
  const a = M.criarUnidade({ id: 'a', especie: 'Ignavor', nivel: 20, lado: 'a', classe: 'suporte' });
  const i = un('i', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([a], [i], { campanhaMini: true });
  a.supremaMini = { ataques: 2, recarga: 0 }; // Suprema liberada (suporte: Pulso Restaurador, cura)
  a.efeitos.provocado = { turnos: 2, fonte: 'i' };
  const dec = M.decidir(b, a, rng0);
  assert.ok(dec.idx !== 3, `decisao=${JSON.stringify(dec)}`);
  assert.ok(dec.tipo === 'atacar' || a.kit[dec.idx]?.tipo === 'dano');
});
test('N348 controle: sem provocado, a auto-Suprema aliada liberada dispara', () => {
  const a = M.criarUnidade({ id: 'a', especie: 'Ignavor', nivel: 20, lado: 'a', classe: 'suporte' });
  const i = un('i', 'i', 'Ignavor', 1);
  const b = M.criarBatalha([a], [i], { campanhaMini: true });
  a.supremaMini = { ataques: 2, recarga: 0 };
  a.hp = Math.floor(a.hpMax * 0.5); // N201: Suprema de cura só dispara com alguém ferido
  assert.deepEqual(M.decidir(b, a, rng0), { tipo: 'habilidade', idx: 3, alvo: 'a' });
});

test('N453: IA não mira o adversário invencível quando há alvo vulnerável', () => {
  const imune = un('imune', 'a');
  imune.efeitos.invencivel = { turnos: 2 };
  imune.hp = 1;
  const livre = un('livre', 'a');
  const inimigo = un('i', 'i');
  inimigo.kit = [{ tipo: 'dano', alvo: 'um', mult: 1, cd: 0, efeitos: [] }];
  const b = M.criarBatalha([imune, livre], [inimigo]);
  assert.equal(M.decidir(b, inimigo, () => 0.2).alvo, livre.id);
  livre.efeitos.invencivel = { turnos: 2 };
  assert.equal(M.decidir(b, inimigo, () => 0.2).alvo, imune.id);
});

// ---------- N170: escudo novo menor não apaga escudo maior ativo ----------
test('N170 habilidade de escudo menor mantém o escudo maior já ativo', () => {
  const a = un('a', 'a');
  a.kit[1] = { id: 'h', nome: 'Casca', tipo: 'apoio', alvo: 'si', mult: 0, cd: 1, escudo: 0.15, escudoTurnos: 3, efeitos: [] };
  a.efeitos.escudo = { valor: 9999, turnos: 3, fonte: 'x' };
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 1)]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'a' }, rng0);
  assert.equal(a.efeitos.escudo.valor, 9999);
  assert.equal(a.efeitos.escudo.fonte, 'x');
});
test('N170 controle: escudo novo maior substitui o menor', () => {
  const a = un('a', 'a');
  a.kit[1] = { id: 'h', nome: 'Muralha', tipo: 'apoio', alvo: 'si', mult: 0, cd: 1, escudo: 0.4, escudoTurnos: 3, efeitos: [] };
  a.efeitos.escudo = { valor: 10, turnos: 3, fonte: 'x' };
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 1)]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'a' }, rng0);
  assert.ok(a.efeitos.escudo.valor > 10, `escudo=${JSON.stringify(a.efeitos.escudo)}`);
  assert.equal(a.efeitos.escudo.fonte, 'a');
});
test('N170 escudo_proprio da Arma Única menor mantém o escudo maior', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'escudo_proprio', valor: 0.15 } } });
  a.kit[1] = { id: 'h', nome: 'H', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [] };
  a.efeitos.escudo = { valor: 9999, turnos: 3, fonte: 'x' };
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 1)]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i' }, rng0);
  assert.equal(a.efeitos.escudo.valor, 9999);
  assert.equal(b.evento.escudoProprio, undefined);
});

// ---------- N225: duração anunciada não perde 1 turno no próprio turno ----------
test('N225 escudo_proprio da Arma Única dura os 3 turnos após o próprio turno', () => {
  const a = un('a', 'a', 'Ignavor', 20, { armaUnica: { efeitoHabilidade: { alvo: 'tecnica', tipo: 'escudo_proprio', valor: 0.15 } } });
  a.kit[1] = { id: 'h', nome: 'H', tipo: 'dano', alvo: 'um', mult: 1, cd: 1, efeitos: [] };
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 1)]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'habilidade', idx: 1, alvo: 'i' }, rng0);
  assert.equal(a.efeitos.escudo.turnos, 3, `escudo=${JSON.stringify(a.efeitos.escudo)}`);
});
test('N225 Pânico Contido por contra-ataque no próprio turno dura os 2 turnos anunciados', () => {
  const panico = { limiarHp: 0.3, ataque_pct: 0.2, turnos: 2, usosPorBatalha: 1 };
  const a = un('a', 'a', 'Ignavor', 20, { panicoContido: { ...panico } });
  a.hp = Math.floor(a.hpMax * 0.3) + 1;
  const b = M.criarBatalha([a], [un('i', 'i', 'Ignavor', 20, { contraAtaque: 1 })]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng0);
  assert.equal(a.efeitos.ataque_alto.turnos, 2, `ataque_alto=${JSON.stringify(a.efeitos.ataque_alto)}`);
});
test('N225 controle: Pânico Contido por golpe direto continua com 2 turnos', () => {
  const panico = { limiarHp: 0.3, ataque_pct: 0.2, turnos: 2, usosPorBatalha: 1 };
  const i = un('i', 'i', 'Ignavor', 20, { panicoContido: { ...panico } });
  i.hp = Math.floor(i.hpMax * 0.3) + 1;
  const b = M.criarBatalha([un('a', 'a', 'Ignavor', 1)], [i]);
  ateLado(b, 'a');
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng0);
  assert.equal(i.efeitos.ataque_alto.turnos, 2, `ataque_alto=${JSON.stringify(i.efeitos.ataque_alto)}`);
});
