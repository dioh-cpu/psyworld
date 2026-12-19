import test from 'node:test';
import { velocidadeFichaOnirico } from './regiao1-progressao.js';
import assert from 'node:assert/strict';
import { TIER_CFG, bonusTier } from './regiao1-progressao.js';
import { BONUS_POR_CADENCIA_EVENTO, bonusCategoriaPoder } from './regiao1-revanche-regras.js';
import { BONUS_TIER as bonusTierHalloween, EDICAO, LINHAGENS_HW } from './regiao1-halloween-dados.js';
import { bonusDoMembro, invocarHW } from './regiao1-halloween-regras.js';
import { PODER_EXCLUSIVO } from './regiao1-batalha-habilidades.js';
import * as M from './regiao1-estrategia-regras.js';
// O Domador fica fora da batalha no jogo (DOMADOR_BALANCO.ageNaBatalha = false); aqui o mecanismo dormente segue testado.
M.DOMADOR_BALANCO.ageNaBatalha = true;

test('tiers T1–T5 aplicam os percentuais aprovados igualmente a HP, ATQ e DEF', () => {
  const esperado = [0.10, 0.20, 0.30, 0.50, 0.80];
  for (let tier = 1; tier <= 5; tier++) {
    const bonus = { hp: esperado[tier - 1], atk: esperado[tier - 1], def: esperado[tier - 1] };
    assert.deepEqual(TIER_CFG.bonusPorTier[tier], bonus);
    assert.deepEqual(bonusTier(tier), bonus);
  }
  assert.deepEqual(bonusTierHalloween(5), { hp: 0.8, atk: 0.8, def: 0.8 });
});

test('cada cadência de evento fornece o bônus definido; Halloween e seus Oníricos são sazonais', () => {
  assert.deepEqual(BONUS_POR_CADENCIA_EVENTO, { sazonal: 0.30, mensal: 0.20, quinzenal: 0.15, semanal: 0.10 });
  for (const [cadencia, bonus] of Object.entries(BONUS_POR_CADENCIA_EVENTO)) {
    const categoria = bonusCategoriaPoder({ categoriaPoder: 'exclusivo_banner', cadencia });
    assert.equal(categoria.cadencia, cadencia);
    assert.deepEqual({ hp: categoria.hp, atk: categoria.atk, def: categoria.def }, { hp: bonus, atk: bonus, def: bonus });
  }
  assert.ok(LINHAGENS_HW.every((linha) => linha.cadencia === 'sazonal'));
  assert.match(EDICAO.nome, /sazonal/i);
  assert.ok(LINHAGENS_HW.every((linha) => PODER_EXCLUSIVO[linha.especie]?.cadencia === linha.cadencia));
  assert.ok(!LINHAGENS_HW.some((linha) => ['mensal', 'quinzenal', 'semanal'].includes(linha.cadencia)));
  const save = { idle: { campanhaMini: { capitulosConcluidos: { 8: true } }, hw: { tickets: 1 } } };
  invocarHW(save, 1, () => 0.99);
  assert.equal(save.idle.equipe[0].cadencia, 'sazonal');
});

test('bônus sazonal soma ao tier na criação de unidade de evento', () => {
  const tier2Sazonal = M.criarUnidade({
    id: 'evento', especie: 'Fanalino', nivel: 20, lado: 'a', tier: 2,
    categoriaPoder: 'exclusivo_banner', cadencia: 'sazonal',
  });
  const base = M.statsDoNivel(20, tier2Sazonal.papel);
  assert.equal(tier2Sazonal.hpMax, Math.round(base.hp * 1.5));
  assert.equal(tier2Sazonal.atk, Math.round(base.atk * 1.5));
  assert.equal(tier2Sazonal.def, Math.round(base.def * 1.5));
  assert.equal(tier2Sazonal.cadencia, 'sazonal');
});

test('cadência salva no membro chega ao combate pelos bônus normais da equipe', () => {
  const membro = { especie: 'EventoMensalFuturo', nivel: 20, tier: 2, estrelas: 1, cadencia: 'mensal' };
  const unidade = M.criarUnidade({
    id: 'evento-mensal', especie: membro.especie, nivel: membro.nivel, lado: 'a', tier: membro.tier,
    bonus: bonusDoMembro(membro),
  });
  const base = M.statsDoNivel(membro.nivel, unidade.papel);
  assert.equal(unidade.hpMax, Math.round(base.hp * 1.4));
  assert.equal(unidade.atk, Math.round(base.atk * 1.4));
  assert.equal(unidade.def, Math.round(base.def * 1.4));
  assert.equal(unidade.cadencia, 'mensal');
});

test('T1 explícito recebe +10%; unidades sem tier ficam sem bônus de raridade', () => {
  const tier1 = M.criarUnidade({ id: 't1', especie: 'Fanalino', nivel: 20, lado: 'a', tier: 1 });
  const semTier = M.criarUnidade({ id: 'base', especie: 'Fanalino', nivel: 20, lado: 'i' });
  const base = M.statsDoNivel(20, semTier.papel);
  assert.equal(tier1.hpMax, Math.round(base.hp * 1.1));
  assert.equal(tier1.atk, Math.round(base.atk * 1.1));
  assert.equal(tier1.def, Math.round(base.def * 1.1));
  assert.deepEqual([semTier.hpMax, semTier.atk, semTier.def], [base.hp, base.atk, base.def]);
});

function batalhaComCura({ elemento = 'luz', efeitos = [] } = {}) {
  const curador = M.criarUnidade({ id: 'cura', especie: 'Solarin', nivel: 30, lado: 'a', elemento });
  curador.kit = [{ id: 'cura_teste', nome: 'Cura teste', tipo: 'cura', alvo: 'aliado', mult: 0.2, cd: 1, efeitos }];
  const aliado = M.criarUnidade({ id: 'aliado', especie: 'Brotavel', nivel: 10, lado: 'a' });
  aliado.hp = 1;
  const inimigo = M.criarUnidade({ id: 'inimigo', especie: 'Ignavor', nivel: 1, lado: 'i' });
  const batalha = M.criarBatalha([curador, aliado], [inimigo]);
  return { batalha, curador, aliado };
}

test('habilidades que curam recebem +50% somente quando o Onírico é de luz', () => {
  const curar = (elemento, habilidade = {}) => {
    const { batalha, curador, aliado } = batalhaComCura({ elemento });
    assert.equal(M.atorAtual(batalha).id, curador.id);
    curador.kit[0] = { ...curador.kit[0], ...habilidade };
    M.executar(batalha, { tipo: 'habilidade', idx: 0, alvo: aliado.id }, () => 0);
    return { valor: batalha.evento.alvos.find((alvo) => alvo.id === aliado.id).valor, curador, aliado };
  };
  const luz = curar('luz');
  const outroElemento = curar('fogo');
  const curaBase = ({ curador, aliado }) => aliado.hpMax * 0.2 + curador.atk * 0.6;
  assert.equal(luz.valor, Math.round(curaBase(luz) * 1.5));
  assert.equal(outroElemento.valor, Math.round(curaBase(outroElemento)));
  assert.equal(curar('luz', { tipo: 'apoio', mult: undefined, cura: 0.2 }).valor, luz.valor);
});

test('escudos de habilidade recebem +50% só quando o conjurador é de Luz', () => {
  for (const [elemento, alvo, multiplicador] of [['luz', 'agua', 1.5], ['fogo', 'luz', 1]]) {
    const { batalha, curador, aliado } = batalhaComCura({ elemento });
    curador.equip = { ...curador.equip, bonusCura: 0.2 };
    curador.kit[0] = {
      id: 'escudo_teste', nome: 'Escudo teste', tipo: 'apoio', alvo: 'aliado', cd: 1,
      escudo: 0.2, escudoTurnos: 2, elemento: 'fogo', efeitos: [],
    };
    aliado.elemento = alvo;
    const hp = aliado.hp;
    assert.equal(M.atorAtual(batalha).id, curador.id);
    M.executar(batalha, { tipo: 'habilidade', idx: 0, alvo: aliado.id }, () => 0);
    // N385 — o aliado ainda vai agir nesta rodada, então o escudo anunciado de 2 turnos
    // nasce com +1 (3) e cai para 2 no fim do turno dele, cobrindo 2 fases inimigas.
    assert.deepEqual(aliado.efeitos.escudo, {
      turnos: 3, valor: Math.round(aliado.hpMax * 0.2 * 1.2 * multiplicador), fonte: curador.id,
    });
    assert.equal(aliado.hp, hp);
    assert.ok(batalha.evento.alvos.find((item) => item.id === aliado.id).efeitos.includes('escudo'));
  }
});

test('a regra de luz não aumenta a regeneração por turno nem a cura do Domador', () => {
  const { batalha, curador, aliado } = batalhaComCura({ elemento: 'luz', efeitos: [{ id: 'regeneracao', turnos: 2, chance: 1 }] });
  M.atorAtual(batalha);
  M.executar(batalha, { tipo: 'habilidade', idx: 0, alvo: aliado.id }, () => 0);
  assert.equal(aliado.efeitos.regeneracao.valor, Math.max(2, Math.round(aliado.hpMax * 0.07)));

  const fonte = M.criarUnidade({ id: 'fonte', especie: 'Solarin', nivel: 30, lado: 'a', elemento: 'luz' });
  const alvo = M.criarUnidade({ id: 'alvo', especie: 'Brotavel', nivel: 10, lado: 'a' });
  alvo.hp -= 100;
  const inimigo = M.criarUnidade({ id: 'inimigo', especie: 'Ignavor', nivel: 1, lado: 'i' });
  const domador = {
    id: 'domador', nome: 'Domador', elemento: 'luz', stats: { atk: 40, poderApoio: 1 },
    habilidades: [{ nome: 'Cura do Domador', tipo: 'apoio', alvo: 'aliados', cd: 1, cura: 0.2, elemento: 'luz' }],
  };
  const batalhaDomador = M.criarBatalha([fonte, alvo], [inimigo], { domador });
  M.atorAtual(batalhaDomador);
  M.executar(batalhaDomador, { tipo: 'atacar', alvo: inimigo.id }, () => 0);
  const curaDomador = batalhaDomador.eventoDomador.alvos.find((x) => x.id === alvo.id).valor;
  assert.equal(curaDomador, Math.round(alvo.hpMax * 0.2 * M.DOMADOR_BALANCO.apoio));
});

test('Trevas multiplica a chance de debuff por 1,5 e respeita o teto de 100%', () => {
  const efeito = { id: 'sangramento', chance: 0.4 };
  const alvo = { equip: { resistencia: 0.1 } };
  const fonteClara = { elemento: 'luz', equip: { precisao: 0.1 } };
  const fonteTrevas = { elemento: 'trevas', equip: { precisao: 0.1 } };
  assert.equal(M.chanceEfeitoNegativo(efeito, fonteClara, alvo), 0.4);
  assert.ok(Math.abs(M.chanceEfeitoNegativo(efeito, fonteTrevas, alvo) - 0.6) < 1e-9);
  assert.equal(M.chanceEfeitoNegativo({ chance: 0.9 }, { elemento: 'trevas', equip: { precisao: 0.2 } }, { equip: {} }), 1);

  const aplicar = (elemento) => {
    const fonte = M.criarUnidade({ id: 'fonte', especie: 'Noctarn', nivel: 30, lado: 'a', elemento });
    fonte.kit = [{ id: 'golpe_teste', nome: 'Golpe', tipo: 'dano', alvo: 'um', mult: 0.01, cd: 1, efeitos: [{ id: 'sangramento', turnos: 2, chance: 0.5 }] }];
    const inimigo = M.criarUnidade({ id: 'inimigo', especie: 'Brotavel', nivel: 10, lado: 'i' });
    const batalha = M.criarBatalha([fonte], [inimigo]);
    M.atorAtual(batalha);
    const rolls = [0, 0.7]; let idx = 0;
    M.executar(batalha, { tipo: 'habilidade', idx: 0, alvo: inimigo.id }, () => rolls[idx++] ?? 0.7);
    return Boolean(inimigo.efeitos.sangramento);
  };
  assert.equal(aplicar('trevas'), true);
  assert.equal(aplicar('fogo'), false);
});

test('Curva padrão Mini: ficha bate com motor e perfis legados continuam para comparações', async () => {
  const { fichaOnirico } = await import('./regiao1-criacao-regras.js');
  const nomes = ['Âmbarasa', 'Ventassol', 'Bronzelo', 'Trovoresta', 'Melifalcão'];
  for (const nivel of [1, 5, 60, 100]) {
    const fichas = nomes.map((especie) => {
      const m = { especie, nivel, tier: 1, estrelas: 1, formaFase: 1 };
      const f = fichaOnirico(m);
      const u = M.criarUnidade({ id: especie, lado: 'a', baseClasseMini: true, ...m });
      const curva = M.criarUnidade({ id: especie, lado: 'a', baseClasseMini: true, curvaNivelMiniPiloto: true, ...m });
      assert.deepEqual([f.hp, f.ataque, f.defesa, f.velocidade], [curva.hpMax, curva.atk, curva.def, Math.round(curva.velocidadeNivel)]);
      return { hp:u.hpMax, ataque:u.atk, defesa:u.def, velocidade: velocidadeFichaOnirico(u.classe, nivel) };
    });
    const [g, s, t, mg, a] = fichas;
    assert.ok(t.hp > s.hp && s.hp > g.hp);
    assert.ok(t.defesa > s.defesa && s.defesa > g.defesa);
    assert.ok(g.ataque > s.ataque && g.ataque > t.ataque);
    assert.ok(a.velocidade > g.velocidade && g.velocidade > s.velocidade && g.velocidade > t.velocidade);
    if (nivel === 1) assert.deepEqual(fichas.map(f => [f.hp, f.ataque, f.defesa, f.velocidade]),
      [[78,15,6,111], [86,11,8,106], [101,10,10,91], [68,17,6,106], [78,17,6,121]]);
    assert.equal(mg.defesa, g.defesa);
  }
});

test('Mini preserva a curva fora da Mini, crit, fila, papéis e os inimigos', () => {
  const mk = (especie, args = {}) => M.criarUnidade({ id: especie, especie, lado: 'a', nivel: 5, tier: 4, estrelas: 1, formaFase: 1, ...args });
  for (const nome of ['Brasinha', 'Gotalume', 'Sementil', 'Vaelirion', 'Abyssar']) {
    assert.deepEqual(mk(nome), mk(nome, { baseClasseMini: true }));
  }
  const stats = u => [u.hpMax, u.atk, u.def, u.papel, u.classe, u.kit];
  const old = mk('Bronzelo', { lado:'i', nivel:60 });
  assert.deepEqual(mk('Bronzelo', { lado:'i', nivel:60, baseClasseMini:true }), old);
  for (const nome of ['Âmbarasa','Bronzelo','Ventassol','Trovoresta','Melifalcão']) {
    const a = mk(nome, { nivel:60, curvaNivelMiniPiloto:true, baseClasseMini:true });
    const b = mk(nome, { nivel:60, curvaNivelMiniPiloto:true });
    assert.deepEqual(stats(a).slice(3), stats(b).slice(3));
    assert.equal(a.velocidadeNivel, b.velocidadeNivel);
    assert.deepEqual(mk(nome, { lado:'i', nivel:60, curvaNivelMiniPiloto:true, baseClasseMini:true }), mk(nome,{lado:'i', nivel:60, curvaNivelMiniPiloto:true}));
  }
  assert.deepEqual(stats(mk('Ventassol')).slice(3), stats(mk('Ventassol', {baseClasseMini:true})).slice(3));
  assert.equal(M.chanceCriticoCampanhaMini('assassino'), .15);
  assert.equal(M.chanceCriticoCampanhaMini('mago'), .10);
  const baixo = mk('Melifalcão',{nivel:5,baseClasseMini:true});
  const alto = mk('Bronzelo',{lado:'i',nivel:6,baseClasseMini:true});
  assert.equal(M.atorAtual(M.criarBatalha([baixo],[alto],{campanhaMini:true})).id,'Bronzelo');
});
