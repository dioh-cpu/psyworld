import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { criarBatalha, criarUnidade, atorAtual, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import {
  CAPITULOS_CAMPANHA_MINI,
  campanhaMiniDe,
  chancesPocaoVitoriaMini,
  gerarOndaEndlessMini,
  ouroDaFaseMini,
} from './regiao1-campanha-mini-regras.js';
import {
  CAPITULOS_IDLE_HUNTS,
  acumularPremiosHunt,
  concluirCicloHuntIdle,
  criarPremiosHuntVazio,
  gerarOndaHuntIdle,
  huntDesbloqueada,
  listarElementosCapituloHunt,
  listarHuntsDoCapitulo,
  montarConfigBatalhaHuntIdle,
  obterHuntIdle,
  progressoHuntIdle,
  registrarOndaHuntIdle,
} from './regiao1-idle-hunts-regras.js';

test('cada capítulo expõe somente elementos e formas que aparecem nele e cada hunt tem um único elemento', () => {
  assert.equal(CAPITULOS_IDLE_HUNTS.length, CAPITULOS_CAMPANHA_MINI.length);
  for (const capMini of CAPITULOS_CAMPANHA_MINI) {
    const elementosEsperados = new Set();
    const paresEsperados = new Set();
    for (const fase of capMini.fases) {
      for (const onda of fase.ondas) {
        for (const [esp, _nv, el, op] of onda) {
          if (op?.chefe) continue;
          elementosEsperados.add(el);
          paresEsperados.add(`${esp}|${el}|${Math.max(1, Number(op?.forma) || 1)}`);
        }
      }
    }
    const elsHunt = listarElementosCapituloHunt(capMini.capitulo);
    assert.deepEqual(
      new Set(elsHunt.map((e) => e.elemento)),
      elementosEsperados,
      `Cap. ${capMini.capitulo} deve listar exatamente os elementos do capítulo`,
    );
    for (const { elemento } of elsHunt) {
      const hunts = listarHuntsDoCapitulo(capMini.capitulo, elemento);
      assert.equal(hunts.length, capMini.fases.length, `Cap. ${capMini.capitulo}/${elemento} deve separar por todas as fases`);
      for (let i = 0; i < hunts.length; i++) {
        const h = hunts[i];
        const f = capMini.fases[i];
        assert.equal(h.faseId, f.id);
        assert.equal(h.nivel, f.nivel);
        assert.equal(h.ondas.length, f.ondas.length);
        for (const onda of h.ondas) {
          for (const [esp, _nv, el, op] of onda) {
            assert.equal(el, elemento, `Hunt ${h.id} só pode conter oníricos de ${elemento}`);
            assert.ok(!op?.chefe, `Hunt ${h.id} não deve incluir chefe de capítulo`);
            assert.ok(
              paresEsperados.has(`${esp}|${el}|${Math.max(1, Number(op?.forma) || 1)}`),
              `Hunt ${h.id} usou espécie/forma fora do capítulo: ${esp} (${el}, F${op?.forma})`,
            );
          }
        }
      }
    }
  }
});

test('desbloqueio de hunts segue a progressão da Campanha Mini', () => {
  const save = criarEstadoInicial();
  assert.equal(huntDesbloqueada(save, 'hunt:1-1:terra'), true);
  assert.equal(huntDesbloqueada(save, 'hunt:1-1:fogo'), true);
  assert.equal(huntDesbloqueada(save, 'hunt:1-2:agua'), false);
  campanhaMiniDe(save).fases['1-1'] = { vencida: true, estrelas: 3 };
  assert.equal(huntDesbloqueada(save, 'hunt:1-2:agua'), true);
});

test('ondas infinitas reaproveitam gerarOndaEndlessMini e o motor Endless existente além de 60 rodadas', () => {
  const hunt = obterHuntIdle('hunt:1-1:fogo');
  assert.ok(hunt);
  const rngFixo = () => 0.25;
  assert.deepEqual(
    gerarOndaHuntIdle(hunt, 1, { rng: rngFixo }),
    gerarOndaEndlessMini(hunt, 1, { rng: rngFixo, elemento: 'fogo' }),
  );
  assert.deepEqual(
    gerarOndaHuntIdle(hunt, 25, { rng: rngFixo }),
    gerarOndaEndlessMini(hunt, 25, { rng: rngFixo, elemento: 'fogo' }),
  );

  const aliado = criarUnidade({ id: 'a0', especie: 'Sementil', nivel: 50, lado: 'a' });
  aliado.hp = 40;
  aliado.atk = 999999;
  const criarOnda = (n) => gerarOndaHuntIdle(hunt, n).map(([especie, nivel, elemento, op], i) => {
    assert.equal(elemento, 'fogo');
    return { ...criarUnidade({ id: `w${n}_${i}`, especie, nivel, elemento, bonus: op.bonus, lado: 'i' }), hp: 1 };
  });
  const vencidas = [];
  const b = criarBatalha([aliado], criarOnda(1), {
    maxRodadas: 1,
    endless: { inicio: 1, aoVencer: (n) => vencidas.push(n), gerar: (n) => criarOnda(n) },
  });
  for (let i = 0; i < 400 && b.onda < 12; i++) {
    const u = atorAtual(b);
    const alvo = b.inimigos.find((x) => x.hp > 0);
    if (u.lado === 'a') executar(b, { tipo: 'atacar', alvo: alvo?.id }, () => 0);
    else executar(b, { tipo: 'defender' }, () => 0);
  }
  assert.equal(b.onda, 12);
  assert.equal(b.fim, null);
  assert.equal(aliado.hp, 40);
  assert.equal(resumoBatalha(b).ondasVencidas, 11);
  assert.deepEqual(vencidas, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test('checkpoint e recorde das hunts reutilizam o padrão Endless e sobrevivem ao save/reload', () => {
  const save = criarEstadoInicial();
  const id = 'hunt:1-1:agua';
  assert.deepEqual(progressoHuntIdle(save, id), { checkpoint: 0, recorde: 0, inicio: 1 });
  assert.equal(registrarOndaHuntIdle(save, id, 9), false);
  assert.equal(registrarOndaHuntIdle(save, id, 10), true);
  assert.equal(registrarOndaHuntIdle(save, id, 13, { fim: true }), true);
  const voltou = desserializarEstado(serializarEstado(save));
  assert.deepEqual(progressoHuntIdle(voltou, id), { checkpoint: 10, recorde: 13, inicio: 11 });
});

test('drop e chances da hunt seguem exatamente a Campanha Mini (ouro, XP, ovo do elemento, relíquia do elemento, poção)', () => {
  const save = criarEstadoInicial();
  const hunt = obterHuntIdle('hunt:1-1:fogo');
  const rngSempreDrop = () => 0.001;
  const res = concluirCicloHuntIdle(save, hunt, { venceu: true, shiniesDerrotados: [] }, {
    batalhaId: 'teste-hunt-1',
    rng: rngSempreDrop,
  });
  assert.equal(res.ok, true);
  assert.equal(res.premios.ouro, ouroDaFaseMini(hunt, save, 'repetir'));
  assert.ok(res.premios.xpFormacao > 0);
  assert.equal(res.premios.ovos, 1);
  assert.ok(
    hunt.especies.some((e) => e.especie === res.premios.ovoComum),
    `Ovo sorteado (${res.premios.ovoComum}) deve pertencer às espécies de fogo da hunt`,
  );
  assert.ok(res.premios.pocoes.pocao_xp_p >= 1, 'Com rng baixo deve dropar poção conforme chancesPocaoVitoriaMini');
  assert.ok(chancesPocaoVitoriaMini(hunt).pocao_xp_p > 0);
  // Idempotência por batalhaId
  const dup = concluirCicloHuntIdle(save, hunt, { venceu: true }, { batalhaId: 'teste-hunt-1', rng: rngSempreDrop });
  assert.equal(dup.jaPago, true);

  const total = criarPremiosHuntVazio();
  acumularPremiosHunt(total, res.premios);
  acumularPremiosHunt(total, res.premios);
  assert.equal(total.ouro, res.premios.ouro * 2);
  assert.equal(total.ovos, 2);
  assert.equal(total.pocoes.pocao_xp_p, res.premios.pocoes.pocao_xp_p * 2);
});

test('enquadramento da batalha de hunt é idêntico ao da Campanha 1 (campanhaMini + previaHudMini302 + panoramas)', () => {
  const hunt1 = obterHuntIdle('hunt:1-1:terra');
  const cfg1 = montarConfigBatalhaHuntIdle(hunt1, { aliados: [], save: criarEstadoInicial(), inicio: 1 });
  assert.equal(cfg1.campanhaMini, true);
  assert.equal(cfg1.previaHudMini302, true);
  assert.equal(cfg1.arenaPanorama, 'assets/confusion/interface/batalha-v2/cap-01-panorama.webp');
  assert.equal(cfg1.regiao, 1);
  assert.equal(typeof cfg1.endless?.gerar, 'function');
  assert.equal(cfg1.endless.inicio, 1);

  const hunt2 = obterHuntIdle('hunt:2-1:eletrico');
  const cfg2 = montarConfigBatalhaHuntIdle(hunt2, { aliados: [], save: criarEstadoInicial(), inicio: 1 });
  assert.equal(cfg2.campanhaMini, true);
  assert.equal(cfg2.previaHudMini302, true);
  assert.equal(cfg2.arenaPanorama, 'assets/confusion/interface/batalha-v2/cap-02-panorama.webp');
  assert.equal(cfg2.regiao, 2);
});
