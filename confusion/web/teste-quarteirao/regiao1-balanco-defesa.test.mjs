import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './regiao1-estrategia-regras.js';
import * as P from './regiao1-progressao.js';

const CLASSES = ['guerreiro', 'tanque', 'suporte', 'mago', 'assassino'];
const aliado = (especie, nivel, extra = {}) => M.criarUnidade({ id: 'a', especie, nivel, lado: 'a', tier: 4, formaFase: 1, curvaNivelMiniPiloto: true, baseClasseMini: true, ...extra });
const inimigo = (especie, nivel, extra = {}) => M.criarUnidade({ id: 'i', especie, nivel, lado: 'i', curvaNivelMiniPiloto: true, ...extra });

test('defesa percentual: DEF = K corta 50%, nunca zera e triplicar a DEF rende cada vez menos', () => {
  const at = { kDef: 1000 };
  const corte = (def) => 1 - M.aplicarDefesa(1000, at, { def }) / 1000;
  assert.equal(corte(1000), 0.5);
  assert.ok(corte(3000) === 0.75 && corte(9000) === 0.9);
  assert.ok(M.aplicarDefesa(1000, at, { def: 1e15 }) > 0);
  assert.equal(M.aplicarDefesa(1000, at, { def: 0 }), 1000);
  // Defender dobra a DEF; ignorar defesa a reduz na mesma proporção.
  assert.equal(M.aplicarDefesa(1000, at, { def: 500, defendendo: true }), 500);
  assert.equal(M.aplicarDefesa(1000, at, { def: 1000 }, 0.5), M.aplicarDefesa(1000, at, { def: 500 }));
});

test('Brasinha Nv.340 T4 F1 (caso do save): o inimigo do mesmo nível aguenta vários golpes e não um centésimo de golpe', () => {
  const b = aliado('Brasinha', 340), e = inimigo('Tatuveludo', 340);
  assert.equal(b.atk, 34643534); // o ATQ do guerreiro não muda
  const golpe = M.aplicarDefesa(b.atk, b, e);
  assert.ok(e.hpMax / golpe > 3 && e.hpMax / golpe < 5, `golpes ${e.hpMax / golpe}`);
  assert.ok(b.def > 15e6, 'a DEF acompanha o ATQ');
});

test('mesmo nível, mesma luta: golpes para derrubar ficam estáveis do Nv.60 ao Nv.600', () => {
  const golpes = [60, 120, 200, 300, 340, 450, 600].map((nv) => {
    const b = aliado('Brasinha', nv), e = inimigo('Tatuveludo', nv);
    return e.hpMax / M.aplicarDefesa(b.atk, b, e);
  });
  const [min, max] = [Math.min(...golpes), Math.max(...golpes)];
  assert.ok(max / min < 1.1, golpes.join(', '));
});

test('nenhuma classe perde VIDA, ATQ ou DEF na curva nova da Mini, em nenhum nível', () => {
  const cfg = M.BALANCO_DEFESA_CFG;
  try {
    for (const classe of CLASSES) for (let nv = 1; nv <= 600; nv += 7) {
      cfg.versao = 1; const v1 = M.atributosBaseNivelPiloto(nv, classe);
      cfg.versao = 2; const v2 = M.atributosBaseNivelPiloto(nv, classe);
      for (const k of ['hp', 'atk', 'def']) assert.ok(v2[k] >= v1[k] - 1e-9, `${classe} Nv.${nv} ${k}`);
    }
  } finally { cfg.versao = 2; }
});

test('K acompanha nível e tier de quem ataca: mesmo tier corta a mesma fração em qualquer tier', () => {
  const corteRef = (tier) => {
    const at = M.criarUnidade({ id: 'a', especie: 'Brasinha', nivel: 80, lado: 'a', tier });
    const df = M.criarUnidade({ id: 'd', especie: 'Brasinha', nivel: 80, lado: 'i', tier });
    return 1 - M.aplicarDefesa(1000, at, df) / 1000;
  };
  assert.ok(Math.abs(corteRef(1) - corteRef(5)) < 0.01);
});

test('inimigo da Mini evolui como o aliado: F3 ×1,50 sobre a F1', () => {
  const f1 = inimigo('Cervomusgo', 90, { formaFase: 1 }), f3 = inimigo('Cervomusgo', 90, { formaFase: 3 });
  assert.equal(f3.hpMax, Math.round(f1.hpMax * 1.5));
});

test('ritmo de nível: igual até o Nv.100, mais lento depois, sem tirar nível nem XP de quem já passou', () => {
  for (const n of [1, 40, 100]) assert.equal(P.xpParaReal(n), P.xpPara(n));
  assert.ok(P.fatorRitmoXp(200) > 2 && P.fatorRitmoXp(340) > 3);
  const antigo = { nivel: 340, xp: P.xpTotal(340) + 1234 }; // save de antes da mudança
  P.aplicarXp(antigo, 0);
  assert.equal(antigo.nivel, 340); assert.equal(antigo.xp, P.xpTotal(340) + 1234);
  const r = P.aplicarXp(antigo, P.xpParaReal(340));
  assert.equal(r.depois, 341);
});

test('painel do turno mostra vida em milhões de forma compacta (cabe em 568×320)', async () => {
  const { vidaCompactaHud } = await import('./regiao1-batalha-tela.js');
  assert.equal(vidaCompactaHud(324371, 324371), '324371 / 324371');
  assert.equal(vidaCompactaHud(56835535, 62380758), '56,8/62,3 mi');
  assert.equal(vidaCompactaHud(900000, 62380758), '900000 / 62,3 mi');
  assert.equal(vidaCompactaHud(1234567890), '1,2 bi');
});

test('Domador fora da batalha: só a passiva e os pontos entram; ele não age nem aparece no resultado', async () => {
  const { criarEstadoDomadorBatalha } = await import('./regiao1-domadores-regras.js');
  assert.equal(M.DOMADOR_BALANCO.ageNaBatalha, false);
  const dom = criarEstadoDomadorBatalha({ idle: { domadores: { equipado: 'azazel', colecao: { azazel: { nivel: 30, xp: 0 } } } } });
  const a = M.criarUnidade({ id: 'a', especie: 'Brasinha', nivel: 30, lado: 'a' });
  const semDom = M.criarUnidade({ id: 'a', especie: 'Brasinha', nivel: 30, lado: 'a' });
  const i = M.criarUnidade({ id: 'i', especie: 'Tatuveludo', nivel: 30, lado: 'i' });
  const b = M.criarBatalha([a], [i], { domador: dom, campanhaMini: true });
  const p = b.domador.passivaAplicada || {};
  if (p.ataquePct) assert.ok(a.atk > semDom.atk, 'passiva do Domador continua valendo');
  const rng = M.criarRng(7);
  for (let k = 0; k < 400 && !b.fim; k++) M.executar(b, M.decidir(b, M.atorAtual(b), rng), rng);
  assert.equal(b.domador.acoesFeitas || 0, 0);
  assert.equal(b.estatisticas[`dom_${dom.id}`], undefined);
  assert.ok(!M.resumoBatalha(b).estatisticas.some((x) => x.domador));
});
