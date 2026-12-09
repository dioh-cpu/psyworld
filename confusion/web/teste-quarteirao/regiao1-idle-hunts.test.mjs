import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { criarBatalha, criarUnidade, atorAtual, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import {
  CAPITULOS_CAMPANHA_MINI,
  campanhaMiniDe,
  concederReliquiaCampanha,
  chancesPocaoVitoriaMini,
  ouroDaFaseMini,
} from './regiao1-campanha-mini-regras.js';
import {
  CAPITULOS_IDLE_HUNTS,
  acumularPremiosHunt,
  compactarPremiosHunt,
  reterShiniesNaoPagosHunt,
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

test('Hunt repete os exatos slots da Mini sem escalar; o motor mantém ondas infinitas', () => {
  const hunt = obterHuntIdle('hunt:1-1:fogo');
  const fase = CAPITULOS_CAMPANHA_MINI[0].fases[0];
  for (const n of [1, 2, 25, 400]) {
    const molde = fase.ondas[(n - 1) % fase.ondas.length];
    const onda = gerarOndaHuntIdle(hunt, n);
    assert.deepEqual(onda.map(x => x[1]), molde.map(x => x[1]));
    assert.deepEqual(onda.map(x => x[3].referenciaHunt), molde);
    assert.ok(onda.every(x => x[2] === 'fogo'));
  }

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

test('Hunt mantém 1000 recompensas em grupos pequenos com contagens exatas, sem IDs de itens', () => {
  const resumo = criarPremiosHuntVazio();
  for (let id = 0; id < 1000; id++) {
    acumularPremiosHunt(resumo,{ ouro: 43, xpFormacao: 12, ovos: 2, ovoComum:id % 2 ? 'Gotalume' : 'Salinho',
      ovosBrilhantes:['Pexinho'], reliquias:[{ id: 'rel_'+id, parte:'anel', raridade:'incomum', elemento:'agua',
        conjunto:'cacador', principal:{attr:'ataque_pct',base:.01}, secundarios:[{attr:'outro',base:42}] }] });
  }
  assert.equal(resumo.ouro,43000);
  assert.equal(resumo.xpFormacao,12000);
  assert.equal(resumo.ovos,2000);
  assert.deepEqual(resumo.ovosBrilhantesPorEspecie,{Pexinho:1000});
  assert.deepEqual(resumo.ovosComunsPorEspecie,{Gotalume:500,Salinho:500});
  assert.deepEqual(resumo.reliquiasAgrupadas,[{parte:'anel',raridade:'incomum',elemento:'agua',conjunto:'cacador',qtd:1000}]);
  assert.ok(Buffer.byteLength(JSON.stringify(resumo))<650);
});

test('Hunt migra o resumo velho uma vez e mantém vivos e shinies derrotados ainda não pagos', () => {
  const legado = {ovos:3,ovoComum:'Salinho',ovosBrilhantes:['Pexinho'],reliquias:[
    {id:'rel_1',parte:'anel',raridade:'incomum',elemento:'agua',conjunto:'cacador'},
  ]};
  const resumo=compactarPremiosHunt(legado);
  assert.deepEqual(resumo.ovosComunsPorEspecie,{'':2});
  assert.deepEqual(resumo.ovosBrilhantesPorEspecie,{Pexinho:1});
  assert.equal(resumo.reliquiasAgrupadas[0].qtd,1);
  const antes=JSON.stringify(resumo);
  assert.equal(JSON.stringify(compactarPremiosHunt(resumo)),antes);
  const b={shiniesReais:[
    {id:'i0',hp:0},{id:'w5_1',hp:0},{id:'w6_0',hp:0},{id:'w6_1',hp:4},
  ]};
  reterShiniesNaoPagosHunt(b,{inicio:4,ultimaOndaPaga:5});
  assert.deepEqual(b.shiniesReais.map(u=>u.id),['w6_0','w6_1']);
});

test('com bolsa quase cheia, resumo conta só o drop que entrou e repetição não duplica', () => {
  const save=criarEstadoInicial(), hunt=obterHuntIdle('hunt:1-1:fogo'), resumo=criarPremiosHuntVazio();
  for(let i=0;i<199;i++) assert.ok(concederReliquiaCampanha(save,{elemento:'fogo',rng:()=>.01}).ok);
  const pagar=(batalhaId)=>concluirCicloHuntIdle(save,hunt,{venceu:true},{ batalhaId,rng:()=>.001 });
  const r=pagar('proximo');
  acumularPremiosHunt(resumo,r.premios);
  assert.equal(save.idle.reliquias.bolsa.length,200);
  assert.equal(resumo.reliquiasAgrupadas[0].qtd,1);
  assert.equal(pagar('proximo').jaPago,true);
  acumularPremiosHunt(resumo,pagar('lotada').premios);
  assert.equal(save.idle.reliquias.bolsa.length,200);
  assert.equal(resumo.reliquiasAgrupadas[0].qtd,1);
});

test('N113: migração guarda todos os checkpoints e recordes das Hunts sem mudar o limite do save', async () => {
  const { HUNTS_IDLE_POR_ID } = await import('./regiao1-idle-hunts-regras.js');
  const { validateSave } = await import('../../../api/_lib/confusion-save-lib.js');
  const s = criarEstadoInicial();
  s.idle = { campanhaMini: { fases: {} } };
  const ids = Object.keys(HUNTS_IDLE_POR_ID);
  assert.ok(ids.length > 512);
  for (const id of ids) s.idle.campanhaMini.fases[id] = { checkpointEndless: 20, recordeEndlessOnda: 24 };
  s.idle.campanhaMini.fases['1-escondida'] = { checkpointEndless:90, recordeEndlessOnda:95 };
  s.idle.campanhaMini.fases['hunt:1-11:fogo'] = { checkpointEndless:50 };
  s.idle.progressoHunts = { '1': { [ids[0]]: { checkpointEndless:30, recordeEndlessOnda:34 } } };
  const salvo = desserializarEstado(serializarEstado(s));
  assert.equal(Object.values(salvo.idle.progressoHunts).reduce((n, grupo) => n + Object.keys(grupo).length, 0), ids.length);
  assert.ok(Object.values(salvo.idle.progressoHunts).every(grupo => Object.keys(grupo).length <= 500));
  assert.deepEqual(progressoHuntIdle(salvo, ids[0]), { checkpoint:30, recorde:34, inicio:31 });
  assert.deepEqual(progressoHuntIdle(salvo, ids.at(-1)), { checkpoint:20, recorde:24, inicio:21 });
  assert.equal(salvo.idle.campanhaMini.fases['1-escondida'].recordeEndlessOnda, 95);
  assert.equal(salvo.idle.progressoHunts[1]['hunt:1-11:fogo'], undefined);
  assert.ok(Object.keys(salvo.idle.campanhaMini.fases).every(id => !id.startsWith('hunt:')));
  assert.ok(registrarOndaHuntIdle(salvo, ids.at(-1), 30));
  const nuvem = validateSave({ game:'confusion-waves', regiao1:JSON.parse(serializarEstado(salvo)) });
  assert.ok(nuvem.ok);
  const reaberto = desserializarEstado(JSON.stringify(nuvem.save.regiao1));
  assert.deepEqual(progressoHuntIdle(reaberto, ids.at(-1)), { checkpoint:30, recorde:30, inicio:31 });
});
