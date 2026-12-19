import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './regiao1-estrategia-regras.js';
import { CATALOGO_DINOSSAUROS } from './regiao1-dinossauros-dados.js';
import { FASES_CAMPANHA_POR_ID, avaliarEstrelasFase } from './regiao1-campanha-mini-regras.js';
import { prepararAliadoDaArena } from './regiao1-batalha-tela.js';
import { avisoComposicaoPreviaMini } from './regiao1-campanha-mini-equipe.js';
// O Domador fica fora da batalha no jogo (DOMADOR_BALANCO.ageNaBatalha = false); aqui o mecanismo dormente segue testado.
M.DOMADOR_BALANCO.ageNaBatalha = true;

// Lote Motor de Batalha — N27 (escudo 0 do Despertar Jurássico), N99 (chefes
// craftados neutro/ataque), N186 (3ª estrela ignora o secundário), N438
// (nível string gera stats NaN). Base lab 19891afe.

const rng = M.criarRng(7);

test('N27: Despertar Jurássico cria escudo com valor (espelho de hab.escudo)', () => {
  const s3 = CATALOGO_DINOSSAUROS.find((d) => d.nome === 'Solariodon').kit[2];
  assert.equal(s3.nome, 'Despertar Jurássico');
  assert.deepEqual(s3.efeitos[1], { id: 'escudo', turnos: 2, pct: 0.16 });
  const aliado = M.criarUnidade({ id: 'a0', especie: 'Solariodon', nivel: 10, lado: 'a' });
  const aliado2 = M.criarUnidade({ id: 'a1', especie: 'Brasinha', nivel: 10, lado: 'a' });
  const inimigo = M.criarUnidade({ id: 'i0', especie: 'Tatuveludo', nivel: 3, lado: 'i' });
  aliado.kit[2] = { ...s3 }; aliado.cd = [0, 0, 0];
  // Escudo real pré-existente no segundo aliado: o S3 atinge 'aliados',
  // mas o escudo novo (30) é menor que o ativo (50) — N170 mantém o maior,
  // nunca zerado nem rebaixado.
  aliado2.efeitos.escudo = { turnos: 3, valor: 50, fonte: 'a1' };
  const b = M.criarBatalha([aliado, aliado2], [inimigo]);
  let giros = 0;
  while (!b.fim && M.atorAtual(b)?.id !== 'a0' && giros++ < 50) M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng);
  assert.equal(M.atorAtual(b)?.id, 'a0');
  M.executar(b, { tipo: 'habilidade', idx: 2 }, rng);
  // O conjurador montado pelo jogo é 'neutro' (Solariodon não está no ovo do
  // Passe, então criarUnidade não resolve o elemento luz do catálogo): sem
  // o 1.5× de luz — o valor é hpMax × pct. O 1.5× é coberto no teste abaixo,
  // com o conjurador de luz explícito.
  const esperado = Math.round(aliado.hpMax * 0.16);
  assert.equal(aliado.efeitos.escudo?.valor, esperado);
  assert.equal(aliado2.efeitos.escudo?.valor, 50); // N170: mantém o maior
  // N524: o escudo por efeito entra nas estatísticas (o do aliado2, barrado
  // pelo N170, não conta).
  assert.equal(b.estatisticas.a0.escudo, esperado);
});

test('N27: escudo por efeito usa o 1.5× do conjurador de luz (espelho de hab.escudo)', () => {
  const s3 = CATALOGO_DINOSSAUROS.find((d) => d.nome === 'Solariodon').kit[2];
  const aliado = M.criarUnidade({ id: 'a0', especie: 'Solariodon', nivel: 10, lado: 'a', elemento: 'luz' });
  const inimigo = M.criarUnidade({ id: 'i0', especie: 'Tatuveludo', nivel: 3, lado: 'i' });
  aliado.kit[2] = { ...s3 }; aliado.cd = [0, 0, 0];
  const b = M.criarBatalha([aliado], [inimigo]);
  let giros = 0;
  while (!b.fim && M.atorAtual(b)?.id !== 'a0' && giros++ < 50) M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng);
  M.executar(b, { tipo: 'habilidade', idx: 2 }, rng);
  assert.equal(aliado.efeitos.escudo?.valor, Math.round(aliado.hpMax * 0.16 * 1.5));
  assert.equal(b.estatisticas.a0.escudo, Math.round(aliado.hpMax * 0.16 * 1.5)); // N524
});

test('N27: efeito escudo em efeitosSi (S1 de luz) também ganha valor', () => {
  const s1 = CATALOGO_DINOSSAUROS.find((d) => d.nome === 'Solariodon').kit[0];
  assert.deepEqual(s1.efeitos, [{ id: 'escudo', turnos: 2, chance: 0.45 }]);
  const u = M.criarUnidade({ id: 'a0', especie: 'Solariodon', nivel: 10, lado: 'a', elemento: 'luz' });
  const inimigo = M.criarUnidade({ id: 'i0', especie: 'Tatuveludo', nivel: 3, lado: 'i' });
  // kitDe move efeitos benéficos de golpe para efeitosSi; reproduzido aqui.
  u.kit[0] = { ...u.kit[0], efeitos: [], efeitosSi: [{ id: 'escudo', turnos: 2, chance: 1 }] };
  u.cd = [0, 0, 0];
  const b = M.criarBatalha([u], [inimigo]);
  let giros = 0;
  while (!b.fim && M.atorAtual(b)?.id !== 'a0' && giros++ < 50) M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng);
  M.executar(b, { tipo: 'habilidade', idx: 0 }, rng);
  // Sem pct declarado: o fallback 0.1 é o mesmo do caminho do Domador.
  assert.equal(u.efeitos.escudo?.valor, Math.round(u.hpMax * 0.1 * 1.5));
  assert.equal(b.estatisticas.a0.escudo, Math.round(u.hpMax * 0.1 * 1.5)); // N524
});

test('N99: chefes craftados lutam com o elemento e o papel declarados', () => {
  const cfg = { papeis: {}, bonus: {}, campanhaMini: false, save: null };
  const casos = [
    ['Espírito da Floresta', 'planta', 'suporte'],
    ['Rei Fungo', 'trevas', 'defesa'],
    ['Siren', 'agua', 'suporte'],
    // Golem: elemento declarado 'neutro' (divergente do chefe do Reino 7,
    // 'pedra') — fica fora; só o papel muda.
    ['Golem de Ametista', 'neutro', 'defesa'],
  ];
  for (const [especie, elemento, papel] of casos) {
    const u = prepararAliadoDaArena({ especie, nivel: 1, elemento, papel, tier: 5, estrelas: 1, chefeRecrutado: true }, 0, cfg);
    assert.equal(u.elemento, elemento, especie);
    assert.equal(u.papel, papel, especie);
  }
  // Membro normal, sem elemento/papel no save: cai no default de sempre.
  const normal = prepararAliadoDaArena({ especie: 'Brasinha', nivel: 5 }, 0, cfg);
  assert.equal(normal.elemento, 'fogo');
  assert.equal(normal.papel, 'ataque');
});

test('N186: resumoBatalha conta o elemento secundário (sem contar duas vezes)', () => {
  const riscoar = M.criarUnidade({ id: 'a0', especie: 'Riscoar', nivel: 5, lado: 'a' });
  const brasinha = M.criarUnidade({ id: 'a1', especie: 'Brasinha', nivel: 5, lado: 'a' });
  assert.equal(riscoar.elemento, 'voador');
  assert.equal(riscoar.elementoSecundario, 'fogo');
  const b = M.criarBatalha([riscoar, brasinha], []);
  b.fim = 'vitoria';
  const resumo = M.resumoBatalha(b);
  assert.equal(resumo.elementos.fogo, 2);
  assert.equal(resumo.elementos.voador, 1);
  // Secundário igual ao primário conta uma só vez.
  const mesmo = M.resumoBatalha({ aliados: [{ elemento: 'fogo', elementoSecundario: 'fogo', hp: 10, especie: 'X', classe: 'guerreiro' }], fim: 'vitoria' });
  assert.equal(mesmo.elementos.fogo, 1);
});

test('N186: fase 2-8 dá 3★ com Riscoar (fogo secundário) + Brasinha', () => {
  assert.deepEqual(FASES_CAMPANHA_POR_ID['2-8'].condicaoEstrela3, { tipo: 'elemento', valor: 'fogo', minimo: 2, texto: 'Levar ao menos 2 Oníricos do elemento Fogo' });
  const riscoar = M.criarUnidade({ id: 'a0', especie: 'Riscoar', nivel: 5, lado: 'a' });
  const brasinha = M.criarUnidade({ id: 'a1', especie: 'Brasinha', nivel: 5, lado: 'a' });
  const b = M.criarBatalha([riscoar, brasinha], []);
  b.fim = 'vitoria';
  assert.equal(avaliarEstrelasFase('2-8', b).total, 3);
  assert.equal(avaliarEstrelasFase('2-8', b).estrela3, true);
  // Só o Brasinha continua 2★.
  const soBrasinha = M.criarBatalha([brasinha], []);
  soBrasinha.fim = 'vitoria';
  assert.equal(avaliarEstrelasFase('2-8', soBrasinha).total, 2);
});

test('N186: prévia da Mini usa a mesma classificação da arena', () => {
  const fase = FASES_CAMPANHA_POR_ID['2-8'];
  const slots = [{ especie: 'Riscoar' }, { especie: 'Brasinha' }];
  assert.equal(avisoComposicaoPreviaMini(fase, slots, slots), '');
  const soBrasinha = [{ especie: 'Brasinha' }];
  assert.match(avisoComposicaoPreviaMini(fase, soBrasinha, soBrasinha), /3ª estrela/);
});

test('N438: nível string não gera stats NaN', () => {
  assert.deepEqual(M.statsDoNivel('x', 'ataque'), M.statsDoNivel(1, 'ataque'));
  assert.deepEqual(M.statsDoNivel('5', 'ataque'), M.statsDoNivel(5, 'ataque'));
  assert.deepEqual(M.statsDoNivel(null, 'ataque'), M.statsDoNivel(1, 'ataque'));
  assert.deepEqual(M.statsDoNivel(undefined, 'ataque'), M.statsDoNivel(1, 'ataque'));
  const u = M.criarUnidade({ id: 'a0', especie: 'Penumbrio', nivel: 'x', lado: 'a' });
  assert.equal(u.nivel, 1);
  for (const k of ['hpMax', 'hp', 'atk', 'def']) assert.ok(Number.isFinite(u[k]), `${k}=${u[k]}`);
  const u5 = M.criarUnidade({ id: 'a1', especie: 'Penumbrio', nivel: '5', lado: 'a' });
  assert.equal(u5.nivel, 5);
  assert.deepEqual([u5.hpMax, u5.atk, u5.def],
    [M.criarUnidade({ id: 'a2', especie: 'Penumbrio', nivel: 5, lado: 'a' }).hpMax,
     M.criarUnidade({ id: 'a2', especie: 'Penumbrio', nivel: 5, lado: 'a' }).atk,
     M.criarUnidade({ id: 'a2', especie: 'Penumbrio', nivel: 5, lado: 'a' }).def]);
});

test('N257: dano, cura e escudo do Domador entram nas estatísticas e no resumo', () => {
  const domBase = { id: 'azazel', nome: 'Azazel', elemento: 'trevas', stats: { atk: 50, poderApoio: 1 } };
  const agirAliado = (b) => {
    M.atorAtual(b);
    b.fila = ['a0', ...b.fila.filter((x) => x !== 'a0')];
    b.iniciado = `${b.rodada}:a0`;
    M.executar(b, { tipo: 'defender' }, M.criarRng(7));
  };
  // Dano
  const b1 = M.criarBatalha(
    [M.criarUnidade({ id: 'a0', especie: 'Noctarn', nivel: 30, lado: 'a' })],
    [M.criarUnidade({ id: 'i0', especie: 'Brotavel', nivel: 30, lado: 'i' })],
    { domador: { ...domBase, habilidades: [{ id: 'golpe', nome: 'Golpe', tipo: 'dano', mult: 1, cd: 1, elemento: 'trevas' }] } });
  b1.domador.recargas = [0];
  const hpAntes = b1.inimigos[0].hp;
  agirAliado(b1);
  assert.ok(b1.eventoDomador);
  const perdido = hpAntes - b1.inimigos[0].hp;
  assert.ok(perdido > 0);
  assert.equal(b1.estatisticas.dom_azazel.danoHp, perdido);
  assert.equal(b1.estatisticas.dom_azazel.dano, perdido);
  const noResumo = M.resumoBatalha(b1).estatisticas.find((s) => s.id === 'dom_azazel');
  assert.equal(noResumo?.nome, 'Azazel');
  assert.equal(noResumo?.danoHp, perdido);
  // Cura + escudo de apoio
  const b2 = M.criarBatalha(
    [M.criarUnidade({ id: 'a0', especie: 'Noctarn', nivel: 30, lado: 'a' })],
    [M.criarUnidade({ id: 'i0', especie: 'Brotavel', nivel: 30, lado: 'i' })],
    { domador: { ...domBase, habilidades: [{ id: 'apoio', nome: 'Apoio', tipo: 'apoio', cura: 0.5, cd: 1, efeitos: [{ id: 'escudo', turnos: 2, pct: 0.1 }] }] } });
  b2.aliados[0].hp = 1;
  b2.domador.recargas = [0];
  agirAliado(b2);
  assert.ok(b2.eventoDomador);
  assert.ok(b2.estatisticas.dom_azazel.cura > 0);
  assert.equal(b2.estatisticas.dom_azazel.hpRecuperado, b2.estatisticas.dom_azazel.cura);
  assert.ok(b2.estatisticas.dom_azazel.escudo > 0);
});

test('N260: Enxame continua picando na onda seguinte, mesmo com a fonte fora de b.ordem', () => {
  const rngN260 = M.criarRng(7);
  const aliado = M.criarUnidade({ id: 'a0', especie: 'Ignavor', nivel: 40, lado: 'a' });
  aliado.hpMax *= 50; aliado.hp = aliado.hpMax;
  const rainha = M.criarUnidade({ id: 'i0', especie: 'Rainha da Colmeia Dourada', nivel: 40, lado: 'i', elemento: 'aco' });
  assert.equal(rainha.kit[1].nome, 'Enxame Dourado');
  const reserva = M.criarUnidade({ id: 'i1', especie: 'Brotavel', nivel: 40, lado: 'i' });
  reserva.hpMax *= 50; reserva.hp = reserva.hpMax;
  const b = M.criarBatalha([aliado], [rainha], { ondas: [[reserva]] });
  M.atorAtual(b);
  b.fila = ['i0', ...b.fila.filter((id) => id !== 'i0')]; b.iniciado = `${b.rodada}:i0`;
  M.executar(b, { tipo: 'habilidade', idx: 1 }, rngN260);
  assert.equal(b.campos.length, 1);
  rainha.hp = 0; // a onda vira e a fonte sai de b.ordem
  let guard = 0;
  while (b.onda === 1 && guard++ < 50) { const at = M.atorAtual(b); if (!at) break; M.executar(b, M.decidir(b, at, rngN260), rngN260); }
  assert.equal(b.onda, 2);
  assert.ok(!b.ordem.some((x) => x.id === 'i0'));
  const hpAntes = aliado.hp;
  let picadas = 0;
  guard = 0;
  while (b.campos.length && guard++ < 100) {
    const at = M.atorAtual(b); if (!at) break;
    for (const e of b.antes || []) if (e.efeito === 'enxame') picadas++;
    b.antes = [];
    M.executar(b, M.decidir(b, at, rngN260), rngN260);
  }
  assert.ok(picadas > 0, 'o campo pica na onda seguinte');
  assert.ok(aliado.hp < hpAntes, 'o dano do enxame entra no HP');
  assert.equal(b.campos.length, 0);
});

test('N169: sono quebra com dano totalmente absorvido pelo escudo', () => {
  const rngN169 = M.criarRng(7);
  const aliado = M.criarUnidade({ id: 'a0', especie: 'Brasinha', nivel: 10, lado: 'a' });
  const inimigo = M.criarUnidade({ id: 'i0', especie: 'Tatuveludo', nivel: 10, lado: 'i' });
  aliado.efeitos.sono = { turnos: 3, fonte: 'i0' };
  aliado.efeitos.escudo = { turnos: 3, valor: 99999, fonte: 'a0' };
  const hpAntes = aliado.hp;
  const b = M.criarBatalha([aliado], [inimigo]);
  b.ordem = [inimigo, aliado]; b.turno = 0;
  M.executar(b, { tipo: 'habilidade', idx: 0, alvo: 'a0' }, rngN169);
  assert.equal(aliado.hp, hpAntes, 'o escudo absorveu tudo');
  assert.ok(aliado.efeitos.escudo.valor < 99999, 'o golpe chegou no escudo');
  assert.equal(aliado.efeitos.sono, undefined, 'quebraAoDano acorda mesmo sem perder HP');
});
