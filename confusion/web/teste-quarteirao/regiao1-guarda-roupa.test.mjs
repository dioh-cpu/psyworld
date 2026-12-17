import test from 'node:test';
import assert from 'node:assert/strict';
import { definirVisualInicial, elementoDaRoupaInicial, guardaRoupaInicial, normalizarGuardaRoupaInicial, varianteInicialDe } from './regiao1-iniciais-visuais.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { prepararContaNova } from './regiao1-conta.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import {
  calcularBonusEquipamentoOnirico, concederReliquia, elementosDaUnidade, equiparReliquia,
  desequiparReliquia, equiparReliquiasRecomendadas, salvarPredefinicaoReliquias, aplicarPredefinicaoReliquias,
} from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';
import {
  adicionarEssencia, adicionarFragmentoSonho, consultarEvolucaoForma, evoluirFormaPorFragmentos,
  saldoEssencia, saldoFragmentoSonho,
} from './regiao1-regras-sonho.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { prepararAliadoDaArena, vestirRoupaInimigo } from './regiao1-batalha-tela.js';

test('guarda-roupa: normal e grátis de todos; shiny só depois de ter um shiny da espécie', () => {
  const save = { idle: { equipe: [{ uid: 'a', especie: 'Sementil', nivel: 5 }] } };
  assert.deepEqual(guardaRoupaInicial(save, 'Sementil'), ['normal', 'gratis']);
  const m = save.idle.equipe[0];
  assert.equal(definirVisualInicial(m, 'shiny', save), false);
  save.idle.equipe.push({ uid: 'b', especie: 'Brotavel', nivel: 20, shiny: true });
  assert.deepEqual(guardaRoupaInicial(save, 'Sementil'), ['normal', 'gratis', 'shiny']);
  assert.equal(definirVisualInicial(m, 'shiny', save), true);
  assert.equal(varianteInicialDe(m), 'shiny');
  assert.equal(m.shiny, undefined);
  // Registrada, a roupa shiny fica mesmo sem o shiny na equipe.
  normalizarGuardaRoupaInicial(save);
  save.idle.equipe.pop();
  assert.ok(guardaRoupaInicial(save, 'Brotavel').includes('shiny'));
  assert.deepEqual(guardaRoupaInicial(save, 'Gotalume'), ['normal', 'gratis']);
});

test('guarda-roupa: shiny pode vestir outra roupa e continua shiny', () => {
  const save = { idle: { equipe: [{ uid: 's', especie: 'Sementil', nivel: 5, shiny: true }] } };
  const m = save.idle.equipe[0];
  assert.equal(varianteInicialDe(m), 'shiny');
  assert.equal(definirVisualInicial(m, 'gratis', save), true);
  assert.equal(varianteInicialDe(m), 'gratis');
  assert.equal(m.shiny, true);
});

test('save antigo: shiny com roupa marcada continua aparecendo de shiny, uma vez só', () => {
  const save = { idle: { equipe: [{ uid: 's', especie: 'Gotalume', shiny: true, visualInicial: 'gratis' }, { uid: 'n', especie: 'Gotalume', visualInicial: 'gratis' }] } };
  normalizarGuardaRoupaInicial(save);
  assert.equal(save.idle.equipe[0].visualInicial, 'shiny');
  assert.equal(save.idle.equipe[1].visualInicial, 'gratis');
  assert.deepEqual(save.idle.guardaRoupa.Gotalume, ['shiny']);
  save.idle.equipe[0].visualInicial = 'normal';
  normalizarGuardaRoupaInicial(save);
  assert.equal(save.idle.equipe[0].visualInicial, 'normal');
});

test('a roupa define o elemento da F1 (lista aprovada em 16/12/2026)', () => {
  const casos = [
    ['Brasinha', 'gratis', 'trevas'], ['Brasinha', 'shiny', 'eletrico'],
    ['Gotalume', 'gratis', 'fogo'], ['Gotalume', 'shiny', 'fantasma'],
    ['Sementil', 'gratis', 'terra'], ['Sementil', 'shiny', 'psiquico'],
  ];
  for (const [especie, visualInicial, elemento] of casos) {
    const m = { uid: 'x', especie, nivel: 10, visualInicial };
    assert.equal(elementoDaRoupaInicial(m), elemento, `${especie} ${visualInicial}`);
    assert.equal(fichaOnirico(m).elemento, elemento);
    assert.equal(prepararAliadoDaArena(m, 0, {}).elemento, elemento);
  }
  for (const especie of ['Brasinha', 'Gotalume', 'Sementil']) {
    assert.equal(elementoDaRoupaInicial({ especie, visualInicial: 'normal' }), null);
  }
  // Forma evoluída sem arte da roupa mantém o elemento natural.
  assert.equal(elementoDaRoupaInicial({ especie: 'Brotavel', formaFase: 2, visualInicial: 'gratis' }), null);
  assert.equal(prepararAliadoDaArena({ especie: 'Brotavel', nivel: 20, formaFase: 2, visualInicial: 'gratis' }, 0, {}).elemento, 'planta');
});

function conta(inicial) {
  const save = prepararContaNova(criarEstadoInicial(), { inicial, agora: 1000 });
  const m = save.idle.equipe[0];
  const peca = (parte, elemento) => concederReliquia(save, {
    parte, elemento, raridade: 'rara', conjunto: 'furia', rng: () => 0.5,
  }).reliquia.id;
  return { save, m, peca };
}

for (const [especie, natural, gratis, shiny] of [
  ['Brasinha', 'fogo', 'trevas', 'eletrico'],
  ['Gotalume', 'agua', 'fogo', 'fantasma'],
  ['Sementil', 'planta', 'terra', 'psiquico'],
]) {
  test(especie + ' aceita as duas afinidades e mantém bônus e slots ao trocar de roupa e recarregar', () => {
    const { save, m, peca } = conta(especie);
    const { uid } = m;
    const coroa = peca('coroa', natural);
    const amuleto = peca('amuleto', gratis);
    const anel = peca('anel', shiny);
    assert.deepEqual(elementosDaUnidade(m), [natural]);
    assert.ok(definirVisualInicial(m, 'gratis', save));
    assert.deepEqual(elementosDaUnidade(m), [natural, gratis]);
    assert.deepEqual(elementosDaUnidade({ ...m, elemento: gratis }), [natural, gratis]);
    const html = renderizarPainelReliquias(save, 0, { uid, contextoEquipe: true });
    assert.ok(html.includes('<option value="' + natural + '+' + gratis + '" selected>'));
    for (const id of [coroa, amuleto]) {
      assert.ok(html.includes('data-rel-eq="' + id + '"'));
      assert.equal(equiparReliquia(save, uid, id).ok, true);
    }
    assert.ok(!html.includes('data-rel-eq="' + anel + '"'));
    assert.ok(equiparReliquia(save, uid, anel).elementoIncompativel);
    const bonus = calcularBonusEquipamentoOnirico(save, uid);
    assert.ok(bonus.atributos.ataque_flat > 0);
    assert.ok(definirVisualInicial(m, 'normal', save));
    const lido = desserializarEstado(serializarEstado(save));
    garantirEstadoIdle(lido, 1000);
    assert.deepEqual(lido.idle.reliquias.equipadas[uid], { coroa, amuleto });
    assert.deepEqual(calcularBonusEquipamentoOnirico(lido, uid), bonus);
    const bolsa = renderizarPainelReliquias(lido, 0, { uid, elemento: 'todos' });
    assert.ok(!bolsa.includes('data-rel-requer-elemento="' + gratis + '"'));
    assert.ok(desequiparReliquia(lido, uid, 'amuleto').ok);
    assert.ok(equiparReliquia(lido, uid, amuleto).elementoIncompativel);
    lido.idle.guardaRoupa = { [especie]: ['shiny'] };
    const relido = lido.idle.equipe[0];
    assert.ok(definirVisualInicial(relido, 'shiny', lido));
    assert.deepEqual(elementosDaUnidade(relido), [natural, shiny]);
    assert.ok(equiparReliquia(lido, uid, anel).ok);
    assert.ok(equiparReliquia(lido, uid, amuleto).elementoIncompativel);
    assert.deepEqual(elementosDaUnidade({ ...relido, formaFase: 2 }), [natural]);
  });

  test(especie + ' evolui gastando só os fragmentos e as essências naturais', () => {
    const { save, m } = conta(especie);
    m.nivel = 100;
    const original = consultarEvolucaoForma(save, 0);
    assert.ok(definirVisualInicial(m, 'gratis', save));
    const custo = consultarEvolucaoForma(save, 0);
    assert.equal(custo.elemento, natural);
    assert.equal(custo.parEssencia, original.parEssencia);
    assert.deepEqual(custo.custoEssencias, original.custoEssencias);
    assert.equal(custo.custo, original.custo);
    adicionarFragmentoSonho(save, gratis, custo.custo);
    assert.equal(evoluirFormaPorFragmentos(save, 0).ok, false);
    adicionarFragmentoSonho(save, natural, custo.custo);
    for (const [tam, qtd] of Object.entries(custo.custoEssencias)) {
      if (qtd) adicionarEssencia(save, natural, tam, qtd);
    }
    assert.ok(evoluirFormaPorFragmentos(save, 0).ok);
    assert.equal(saldoFragmentoSonho(save, gratis), custo.custo);
    assert.equal(saldoFragmentoSonho(save, natural), 0);
    assert.deepEqual(saldoEssencia(save, natural), { menor: 0, media: 0, maior: 0 });
  });
}

test('auto equipar e conjuntos salvos usam o elemento da roupa vestida', () => {
  const { save, m, peca } = conta('Gotalume');
  const coroa = peca('coroa', 'agua');
  const anel = peca('anel', 'fogo');
  peca('amuleto', 'trevas');
  definirVisualInicial(m, 'gratis', save);
  equiparReliquiasRecomendadas(save, m.uid);
  assert.deepEqual(save.idle.reliquias.equipadas[m.uid], { coroa, anel });
  assert.ok(salvarPredefinicaoReliquias(save, m.uid).ok);
  desequiparReliquia(save, m.uid, 'anel');
  definirVisualInicial(m, 'normal', save);
  assert.equal(aplicarPredefinicaoReliquias(save, m.uid).ok, false);
  definirVisualInicial(m, 'gratis', save);
  assert.ok(aplicarPredefinicaoReliquias(save, m.uid).ok);
  assert.deepEqual(save.idle.reliquias.equipadas[m.uid], { coroa, anel });
});

test('roupa shiny: Sementil vira Psíquico e Gotalume vira Fantasma, também nas habilidades', async () => {
  const { elementoFxRoupa, eventoComFxRoupa, FX_ROUPA_ELEMENTAL } = await import('./regiao1-vfx-roupa-elemental.js');
  for (const [especie, elemento] of [['Sementil', 'psiquico'], ['Gotalume', 'fantasma']]) {
    const m = { uid: especie, especie, nivel: 5, shiny: true, visualInicial: 'shiny' };
    const u = prepararAliadoDaArena(m, 0, {});
    assert.equal(u.elemento, elemento);
    assert.ok(u.kit.every((h) => !h.elemento || h.elemento === elemento), especie + ': kit no elemento da roupa');
    assert.equal(elementoFxRoupa(m), elemento);
    for (const h of u.kit) {
      const plano = eventoComFxRoupa({ tipo: 'habilidade', ator: 'a0', hab: h, alvos: [] }, elemento);
      assert.ok(plano?.ev.hab.arteSuprema?.clip, especie + ' ' + h.id + ': clipe do elemento');
      assert.equal(plano.ev.hab.id, h.id);
      assert.deepEqual(plano.ev.hab.arteSuprema.cut, FX_ROUPA_ELEMENTAL[elemento].cut);
    }
    // Roupa normal: kit e efeitos da espécie.
    const normal = prepararAliadoDaArena({ ...m, visualInicial: 'normal' }, 0, {});
    assert.ok(normal.kit.some((h) => h.elemento && h.elemento !== elemento));
    assert.equal(elementoFxRoupa({ ...m, visualInicial: 'normal' }), null);
  }
  // Golpe básico não troca de efeito.
  assert.equal(eventoComFxRoupa({ tipo: 'atacar', ator: 'a0', hab: null }, 'psiquico'), null);
});

test('Inimigo inicial F1 com roupa usa elemento, cor das habilidades e arte da roupa', () => {
  const kit = [{ nome: 'Brasa', elemento: 'fogo', tipo: 'dano' }, { nome: 'Guarda', tipo: 'apoio' }];
  const roxo = vestirRoupaInimigo({ especie: 'Brasinha', formaFase: 1, elemento: 'fogo', kit }, 'gratis');
  assert.equal(roxo.elemento, 'trevas');
  assert.equal(roxo.kit[0].elemento, 'trevas');
  assert.equal(roxo.kit[1].elemento, undefined);
  assert.match(roxo.arte, /brasinha-gratis\.webp$/);
  const azul = vestirRoupaInimigo({ especie: 'Brasinha', formaFase: 1, elemento: 'fogo', kit }, 'shiny');
  assert.equal(azul.elemento, 'eletrico');
  assert.equal(azul.visualInicial, 'shiny');
  const normal = vestirRoupaInimigo({ especie: 'Gotalume', formaFase: 1, elemento: 'agua', kit }, 'normal');
  assert.equal(normal.elemento, 'agua');
});
