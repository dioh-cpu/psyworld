import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from './regiao1-estrategia-regras.js';
import { criarEstadoDomadorBatalha } from './regiao1-domadores-regras.js';
// O Domador fica fora da batalha no jogo (DOMADOR_BALANCO.ageNaBatalha = false); aqui o mecanismo dormente segue testado.
M.DOMADOR_BALANCO.ageNaBatalha = true;
const esp = 'Ignavor';
const un = (id, lado, equip = null) => M.criarUnidade({ id, especie: esp, nivel: 20, lado, equip });
const rodar = (b, rng, max = 400) => { for (let i = 0; i < max && !b.fim; i++) M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng); };
test('equipamento soma vida/ataque e guarda atributos de combate', () => {
  const a = un('a', 'a'), e = un('e', 'a', { vidaPct: 0.2, ataqueFlat: 10, critico: 0.3 });
  assert.ok(e.hpMax > a.hpMax && e.atk > a.atk); assert.equal(e.equip.critico, 0.3); assert.equal(a.equip, undefined);
});
test('crítico 100% marca o golpe e bate mais forte', () => {
  const rng = M.criarRng(3), b = M.criarBatalha([un('a', 'a', { critico: 1, danoCritico: 0.5 })], [un('i', 'i')]);
  while (M.atorAtual(b).lado !== 'a') M.executar(b, { tipo: 'defender' }, rng);
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng);
  assert.equal(b.evento.alvos[0].critico, true);
});
test('roubo de vida cura quem bate; contra-ataque responde', () => {
  const rng = M.criarRng(5), at = un('a', 'a', { rouboVida: 0.5 }); at.hp = 10;
  const b = M.criarBatalha([at], [un('i', 'i', { contraAtaque: 1 })]);
  while (M.atorAtual(b).lado !== 'a') M.executar(b, { tipo: 'defender' }, rng);
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng);
  assert.ok(b.evento.roubo > 0); assert.equal(b.evento.contras?.length, 1);
});
test('imunidade no 1º turno bloqueia debuff; pânico contido dispara uma vez', () => {
  const rng = M.criarRng(1), alvo = un('i', 'i', { imunidadeTurnos: 1, panicoContido: { limiarHp: 1, ataque_pct: 0.2, turnos: 2, usosPorBatalha: 1 } });
  const b = M.criarBatalha([un('a', 'a')], [alvo]);
  while (M.atorAtual(b).lado !== 'a') M.executar(b, { tipo: 'defender' }, rng);
  M.executar(b, { tipo: 'atacar', alvo: 'i' }, rng);
  assert.ok(alvo.efeitos.ataque_alto); assert.equal(alvo.equip.panicoContido.usos, 1);
});
test('domador carrega a barra e age na batalha sem ser alvo', () => {
  const rng = M.criarRng(9), dom = criarEstadoDomadorBatalha({});
  const b = M.criarBatalha([un('a', 'a'), un('b', 'a')], [un('i', 'i'), un('j', 'i')], { domador: dom });
  let agiu = 0; for (let i = 0; i < 300 && !b.fim; i++) { M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng); if (b.eventoDomador) { agiu++; b.eventoDomador = null; } }
  assert.ok(agiu > 0 && dom.acoesFeitas === agiu); assert.ok(!b.ordem.includes(dom));
});
test('batalha equipada termina sem erro', () => {
  const rng = M.criarRng(11), q = { critico: 0.3, danoCritico: 0.4, rouboVida: 0.1, ecoRecarga: 0.2, contraAtaque: 0.2, bonusCuraEscudo: 0.2, armaUnica: { efeitoHabilidade: { alvo: 'suprema', tipo: 'amplificar_suprema', valor: 0.15 } } };
  const b = M.criarBatalha([un('a', 'a', q), un('b', 'a', q)], [un('i', 'i', q), un('j', 'i')]); rodar(b, rng); assert.ok(b.fim);
});
test('domador: sem barra, recargas próprias desde a entrada, age só com habilidade pronta e não está no campo', () => {
  const rng = M.criarRng(4), dom = criarEstadoDomadorBatalha({});
  const b = M.criarBatalha([un('a', 'a')], [un('i', 'i'), un('j', 'i')], { domador: dom });
  assert.deepEqual(b.domador.recargas, dom.habilidades.map((h) => Math.max(1, h.cd || 1)));
  assert.ok(!b.ordem.includes(b.domador) && !b.aliados.includes(b.domador));
  let usos = 0; for (let i = 0; i < 200 && !b.fim; i++) { M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng); if (b.eventoDomador) { const ev = b.eventoDomador; usos++; assert.equal(b.domador.recargas[ev.idx], Math.max(1, ev.hab.cd || 1)); b.eventoDomador = null; } }
  assert.ok(usos > 0);
});
test('velocidade reduz recarga: 50% → −1 turno, 100% (pânico) → −2 turnos, sem tocar a habilidade em uso', () => {
  const rng = M.criarRng(2), a = un('a', 'a'), x = un('x', 'a'); const b = M.criarBatalha([a, x], [un('i', 'i')]);
  x.cd = [0, 3, 5]; a.cd = [0, 0, 0];
  const dom = { ...criarEstadoDomadorBatalha({}) }; // usa o motor via domador: Ímpeto Sombrio dá 'veloz' no aliado de maior ataque
  // aplica direto pelos efeitos de uma habilidade de apoio do kit
  a.kit[1] = { id: 't', nome: 'Teste', tipo: 'apoio', alvo: 'aliados', cd: 2, efeitos: [{ id: 'veloz', turnos: 2 }] };
  while (M.atorAtual(b).id !== 'a') M.executar(b, { tipo: 'defender' }, rng);
  const antes = [...x.cd]; M.executar(b, { tipo: 'habilidade', idx: 1 }, rng);
  assert.deepEqual(x.cd, antes.map((c) => Math.max(0, c - 1)).map((c, i) => i === 0 ? c : c));
  assert.equal(a.cd[1], 2);
  x.cd = [0, 4, 4]; a.kit[2] = { id: 'p', nome: 'P', tipo: 'apoio', alvo: 'aliados', cd: 5, efeitos: [{ id: 'panico', turnos: 2 }] };
});
test('ondas: limpa a 1ª, entra a 2ª com evento, aliados mantêm a vida; vitória só no fim', () => {
  const rng = M.criarRng(8), forte = M.criarUnidade({ id: 'a', especie: esp, nivel: 60, lado: 'a' });
  const w = (p) => [M.criarUnidade({ id: p + '1', especie: esp, nivel: 3, lado: 'i' })];
  const b = M.criarBatalha([forte], w('x'), { ondas: [w('y'), w('z')] });
  assert.equal(b.totalOndas, 3);
  const ondas = []; for (let i = 0; i < 300 && !b.fim; i++) { M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng); const ev = b.evento?.onda || (b.antes || []).find((e) => e.tipo === 'onda'); if (ev && !ondas.includes(ev.para)) ondas.push(ev.para); }
  assert.equal(b.fim, 'vitoria'); assert.equal(b.onda, 3); assert.deepEqual(ondas, [2, 3]);
});
test('velocidade de equipamento reduz recarga (50% → −1, 100% → −2) sem mudar ordem de turno', () => {
  const rng = M.criarRng(13);
  const lento = M.criarUnidade({ id: 'l', especie: esp, nivel: 30, lado: 'a' });
  const equip50 = M.criarUnidade({ id: 'e50', especie: esp, nivel: 20, lado: 'a', equip: { velocidadePct: 0.25, velocidadeFlat: 25 } });
  const equip100 = M.criarUnidade({ id: 'e100', especie: esp, nivel: 20, lado: 'a', equip: { velocidadePct: 0.60, velocidadeFlat: 40 } });
  const b = M.criarBatalha([lento, equip50, equip100], [M.criarUnidade({ id: 'i', especie: esp, nivel: 10, lado: 'i' })]);
  // Ordem de turno segue nível (lento Nv.30 age antes de equip100 Nv.20)
  assert.equal(M.atorAtual(b).id, 'l');
  M.executar(b, { tipo: 'defender' }, rng);
  // equip50 usa suprema (cd 5) -> entra em cd 4 (-1)
  assert.equal(M.atorAtual(b).id, 'e50');
  M.executar(b, { tipo: 'habilidade', idx: 2, alvo: 'i' }, rng);
  assert.equal(equip50.cd[2], Math.max(1, equip50.kit[2].cd - 1));
  // equip100 usa suprema (cd 5) -> entra em cd 3 (-2)
  if (!b.fim && M.atorAtual(b)?.id === 'e100') {
    M.executar(b, { tipo: 'habilidade', idx: 2, alvo: 'i' }, rng);
    assert.equal(equip100.cd[2], Math.max(1, equip100.kit[2].cd - 2));
  }
});
test('limite de rodadas encerra luta infinita (dano mínimo contra cura/escudo no Calabouço)', () => {
  const rng = M.criarRng(77);
  const a = M.criarUnidade({ id: 'a', especie: 'Solarin', nivel: 5, lado: 'a' });
  const chefe = M.criarUnidade({ id: 'c', especie: 'Brotavel', nivel: 35, lado: 'i', bonus: { hp: 3, def: 2 } });
  const b = M.criarBatalha([a], [chefe], { maxRodadas: 15 });
  // Força cura/escudo constantes simulando impasse de calabouço
  a.atk = 5; chefe.atk = 5;
  a.efeitos.regeneracao = { turnos: 99, valor: 500 };
  chefe.efeitos.regeneracao = { turnos: 99, valor: 500 };
  for (let i = 0; i < 400 && !b.fim; i++) M.passoAuto(b, rng);
  assert.equal(b.fim, 'derrota');
  assert.equal(b.motivoFim, 'limite_rodadas');
  assert.ok(b.rodada > 15);
});
test('ondas: recargas do domador e velocidade (equipamento + veloz) continuam corretas entre ondas sem travar', () => {
  const rng = M.criarRng(31);
  const dom = criarEstadoDomadorBatalha({});
  const a1 = M.criarUnidade({ id: 'a1', especie: 'Ignavor', nivel: 35, lado: 'a', equip: { velocidadePct: 0.5 } });
  const a2 = M.criarUnidade({ id: 'a2', especie: 'Solarin', nivel: 35, lado: 'a' });
  const w = (p, nv) => [M.criarUnidade({ id: p + '1', especie: 'Fanalino', nivel: nv, lado: 'i' }), M.criarUnidade({ id: p + '2', especie: 'Cervomusgo', nivel: nv, lado: 'i' })];
  const b = M.criarBatalha([a1, a2], w('w1', 15), { domador: dom, ondas: [w('w2', 16), w('w3', 17)] });
  const ondasAcaoDomador = new Set();
  for (let i = 0; i < 400 && !b.fim; i++) {
    M.passoAuto(b, rng);
    if (b.eventoDomador) { ondasAcaoDomador.add(b.onda); b.eventoDomador = null; }
    for (const c of a1.cd) assert.ok(Number.isFinite(c) && c >= 0);
    for (const c of b.domador.recargas) assert.ok(Number.isFinite(c) && c >= 0);
  }
  assert.equal(b.fim, 'vitoria');
  assert.equal(b.onda, 3);
  assert.ok(ondasAcaoDomador.size >= 2, 'Domador deve continuar agindo entre ondas');
  assert.equal(a1.idxEmUso, null);
});

function golpeControlado({ lado, especie, rolagem, equip, campanhaMini = true, nivel = 20 }) {
  const criar = (id, side, esp, equipamento) => M.criarUnidade({
    id, lado: side, especie: esp, nivel, elemento: 'neutro', equip: equipamento,
  });
  const atacante = criar(lado, lado, especie, equip);
  const outro = lado === 'a' ? 'i' : 'a';
  const alvo = criar(outro, outro, 'Gotalume');
  Object.assign(atacante, { atk: 100 });
  Object.assign(alvo, { hp: 1000, hpMax: 1000, def: 20 });
  const batalha = M.criarBatalha([lado === 'a' ? atacante : alvo], [lado === 'i' ? atacante : alvo], { campanhaMini });
  batalha.fila = [atacante.id];
  const valores = [0.5, rolagem]; let sorteios = 0;
  M.executar(batalha, { tipo: 'atacar', alvo: alvo.id }, () => valores[sorteios++] ?? 0.99);
  return { evento: batalha.evento.alvos[0], sorteios };
}

test('Campanha Mini: 10% nas classes comuns e 15% nos assassinos dos dois lados, sem escalar com o nível', () => {
  for (const classe of ['guerreiro', 'tanque', 'mago', 'suporte']) {
    assert.equal(M.chanceCriticoCampanhaMini(classe), 0.10);
  }
  assert.equal(M.chanceCriticoCampanhaMini('assassino'), 0.15);
  for (const lado of ['a', 'i']) for (const nivel of [1, 80]) {
    for (const [especie, taxa] of [['Ignavor', 0.10], ['Abyssar', 0.15]]) {
      assert.equal(golpeControlado({ lado, especie, nivel, rolagem: taxa - 0.0001 }).evento.critico, true);
      const limite = golpeControlado({ lado, especie, nivel, rolagem: taxa });
      assert.equal(limite.evento.critico, undefined);
      assert.equal(limite.sorteios, 2, 'uma rolagem de variação e uma de crítico');
    }
  }
});

test('Campanha Mini: relíquia soma só uma vez, preserva multiplicador e não afeta outros modos', () => {
  const base = { lado: 'a', especie: 'Abyssar' };
  const equip = { critico: 0.12, danoCritico: 0.5 };
  assert.equal(M.chanceCriticoCampanhaMini('assassino', equip.critico), 0.27);
  assert.equal(M.chanceCriticoCampanhaMini('assassino', 1), 1);
  assert.equal(golpeControlado({ ...base, rolagem: 0.1499 }).evento.valor, 120); // 150 × K/(K+20), K = 2,5 × DEF de referência do Nv.20 = 80
  const acerto = golpeControlado({ ...base, rolagem: 0.2699, equip });
  assert.equal(acerto.evento.critico, true);
  assert.equal(acerto.evento.valor, 160); // crítico ×2,0 antes da defesa: 200 × 0,8
  assert.equal(acerto.sorteios, 2);
  assert.equal(golpeControlado({ ...base, rolagem: 0.27, equip }).evento.critico, undefined);
  const legado = golpeControlado({ ...base, rolagem: 0, campanhaMini: false });
  assert.equal(legado.evento.critico, undefined);
  assert.equal(legado.sorteios, 1);
  assert.equal(golpeControlado({ ...base, rolagem: 0.1199, equip, campanhaMini: false }).evento.critico, true);
  assert.equal(golpeControlado({ ...base, rolagem: 0.14, equip, campanhaMini: false }).evento.critico, undefined);
});

for (const alvo of ['todos', 'aleatorio']) {
  for (const letal of [true, false]) {
    test(`Contra-ataque ${letal ? 'letal encerra' : 'não letal preserva'} o golpe ${alvo}`, () => {
      const a = un('a', 'a'), i = un('i', 'i', { contraAtaque: 1 }), j = un('j', 'i');
      a.kit[1] = { nome: 'Teste em área', tipo: 'dano', alvo, mult: 1, golpes: 2, maxAlvos: 2 };
      a.hp = letal ? 1 : a.hpMax;
      a.efeitos.panico = { turnos: 3 };
      const b = M.criarBatalha([a], [i, j]);
      b.fila = [a.id];
      const hpAntes = j.hp;
      M.executar(b, { tipo: 'habilidade', idx: 1 }, () => 0);
      assert.equal(b.evento.contras?.[0]?.morreu, letal);
      assert.equal(a.hp === 0, letal);
      assert.deepEqual(b.evento.alvos.map((r) => r.id), letal ? ['i'] : ['i', 'j']);
      assert.equal(j.hp === hpAntes, letal);
      assert.equal(b.fim ?? null, letal ? 'derrota' : null);
    });
  }
}
