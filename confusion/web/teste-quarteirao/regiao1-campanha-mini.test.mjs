import test from 'node:test';
import assert from 'node:assert/strict';
import { licaoDomadorMiniPendente } from './regiao1-tutorial-domador-mini.js';
import {
  ENERGIA_CFG,
  CAPITULOS_CAMPANHA_MINI,
  FASES_CAMPANHA_POR_ID,
  ouroDaFaseMini,
  ESPECIES_CAPITULO_2,
  energiaDe,
  gastarEnergia,
  darPocaoEnergia,
  usarPocaoEnergia,
  saldoEssencia,
  faseDesbloqueada,
  statusCapitulo,
  fasesDoCapitulo,
  ultimaFaseDoCapitulo,
  avaliarEstrelasFase,
  iniciarFaseCampanhaMini,
  concluirFaseCampanhaMini,
  batalhaRapidaCampanhaMini, comprarTicketsRapidaMini, saldoTicketsRapidaMini,
  coletarBauFase,
  coletarBauCapitulo,
  bausDeFaseDisponiveisCampanhaMini,
  coletarBausDeFaseDisponiveisCampanhaMini,
  campanhaMiniDe,
  elementosCombatidosCapituloMini, poolOniricosCapituloMini, concederDropsRepeticaoMini, registrarGeradorReliquiaCampanha,
} from './regiao1-campanha-mini-regras.js';
import { ELEMENTO_DA_ESPECIE, HABILIDADES_DA_ESPECIE } from '../species.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { chocarPrimeiroOvo, garantirEstadoIdle } from './regiao1-idle.js';
import { criarUnidade, criarBatalha, resumoBatalha } from './regiao1-estrategia-regras.js';
import { hwDe } from './regiao1-halloween-regras.js';
import { bannerLuzTrevasLiberado, expDe, poolBanner } from './regiao1-exp-regras.js';
import { ENCONTROS_ALTOS_AMBAR } from './regiao2-altos-ambar.js';
import { previaFase } from './regiao1-campanha-mini-previa.js';
import { sortearInimigosShiny } from './regiao1-mutacao-regras.js';
import { OVOS_DROP_CFG, sortearOvo } from './regiao1-ovos-regras.js';
import { adicionarFragmentoSonho, adicionarEssencia, saldoFragmentoSonho, consultarEvolucaoForma, evoluirFormaPorFragmentos } from './regiao1-regras-sonho.js';
import { iniciarAndarTorreElemental } from './regiao1-torres-regras.js';
import { validateSave } from '../../../api/_lib/confusion-save-lib.js';

const novoSave = () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, 10_000_000);
  s.idle.equipe = [
    { uid: 'a0', especie: 'Brasinha', nivel: 30, xp: 0, tier: 4, estrelas: 1 },
    { uid: 'a1', especie: 'Gotalume', nivel: 30, xp: 0, tier: 4, estrelas: 1 },
  ];
  s.idle.formacao = ['a0', 'a1', null, null];
  return s;
};

test('Campanha Mini: 12 capítulos × 10 fases + fase escondida e elenco real do Capítulo 2 (Altos do Âmbar)', () => {
  assert.equal(CAPITULOS_CAMPANHA_MINI.length, 12);
  // Âncora: a tabela de fases por capítulo é 10/13/15/20 e a última fase é o chefe.
  assert.equal(fasesDoCapitulo(1), 10);
  assert.equal(fasesDoCapitulo(2), 13);
  assert.equal(fasesDoCapitulo(3), 15);
  assert.equal(fasesDoCapitulo(4), 20);
  assert.equal(fasesDoCapitulo(12), 20);
  assert.equal(ultimaFaseDoCapitulo(1), 10);
  assert.equal(ultimaFaseDoCapitulo(2), 13);
  assert.equal(ultimaFaseDoCapitulo(3), 15);
  assert.equal(ultimaFaseDoCapitulo(4), 20);
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    const total = fasesDoCapitulo(cap.capitulo);
    assert.equal(cap.fases.length, total);
    assert.equal(cap.fases[4].tipo, 'elite');
    assert.equal(cap.fases[4].energia, 0);
    assert.equal(cap.fases[total - 1].tipo, 'chefe');
    assert.equal(cap.fases[total - 1].energia, 0);
    assert.equal(cap.faseEscondida.escondida, true);
    assert.equal(cap.faseEscondida.requisitoEstrelas, total * 3);
    assert.equal(cap.fases[total - 1].inimigos[0][3].chefe, true);
  }

  // A fauna original de Altos do Âmbar ainda inclui 18; a Mini usa as 14
  // linhagens próprias da região, sem copiar os quatro visitantes do Vale.
  const faunaOriginal = new Set(ENCONTROS_ALTOS_AMBAR.map((e) => e.especie));
  const comunsCap1 = new Set(CAPITULOS_CAMPANHA_MINI[0].fases.flatMap(f =>
    f.ondas.flat().filter(([, , , op]) => !op?.chefe).map(([nome]) => nome)));
  assert.equal(faunaOriginal.size, 18);
  assert.equal(ESPECIES_CAPITULO_2.length, 18);
  const cap2 = CAPITULOS_CAMPANHA_MINI[1];
  const vistasCap2 = new Set();
  for (const f of cap2.fases) for (const onda of f.ondas) {
    const comuns = onda.filter(([, , , op]) => !op?.chefe).map(([nome]) => nome);
    assert.equal(new Set(comuns).size, comuns.length, f.id);
    for (const esp of comuns) {
      assert.ok(faunaOriginal.has(esp) && !comunsCap1.has(esp), `${f.id} · ${esp}`);
      vistasCap2.add(esp);
    }
  }
  assert.equal(vistasCap2.size, 14);

  // Mantém forma mecânica e modifica apenas a apresentação (teste separado).
  assert.equal(cap2.fases[0].inimigos.every(([, , , op]) => op.forma === 1), true);
  assert.equal(cap2.fases[1].inimigos.every(([, , , op]) => op.forma === 1), true);
  assert.equal(cap2.fases[5].inimigos.every(([, , , op]) => op.forma === 2), true);
  assert.equal(cap2.fases[8].inimigos.slice(1).every(([, , , op]) => op.forma === 2), true);

  // Fases especiais do Cap 2 e Rainha na fase 10 (alinhados com CHEFES_REGIAO/CHEFES_REINOS do Reino 2)
  assert.equal(cap2.fases[2].inimigos[0][0], 'Ferroada Rubra');
  assert.equal(cap2.fases[2].inimigos[0][2], 'fogo');
  assert.equal(cap2.fases[2].inimigos[0][3].arte, 'assets/confusion/interface/regioes/r2/chefe-ferroada.webp');
  assert.equal(cap2.fases[2].ondas.at(-1)[0][3].arte, cap2.fases[2].inimigos[0][3].arte);
  assert.equal(cap2.fases[2].inimigos[0][3].chefe, true);
  assert.ok(cap2.fases[2].inimigos[0][3].bonus?.hp > 0);
  assert.equal(cap2.fases[4].inimigos[0][0], 'Matriarca de Resina');
  assert.equal(cap2.fases[4].inimigos[0][2], 'voador');
  assert.equal(cap2.fases[4].inimigos[0][3].chefe, true);
  assert.ok(cap2.fases[4].inimigos[0][3].bonus?.hp > 0);
  assert.equal(cap2.fases[7].inimigos[0][0], 'Sentinela de Geoda');
  assert.equal(cap2.fases[7].inimigos[0][2], 'eletrico');
  assert.equal(cap2.fases[7].inimigos[0][3].chefe, true);
  assert.ok(cap2.fases[7].inimigos[0][3].bonus?.hp > 0);
  assert.equal(cap2.fases[12].inimigos[0][0], 'Rainha da Colmeia Dourada');
  assert.equal(cap2.fases[12].inimigos[0][2], 'aco');
  assert.equal(cap2.fases[12].inimigos[0][3].chefe, true);
  assert.ok(cap2.fases[12].inimigos[0][3].bonus?.hp > 0);
});

test('Campanha Mini: 4 vagas bloqueiam entrada manual/rápida; 5 passam pelo gate', () => {
  const s = novoSave();
  const bolsa = s.idle.reliquias;
  bolsa.bolsa = Array.from({ length: 196 }, (_, i) => ({ id: `gate-mini-${i}` }));
  const antesEnergia = energiaDe(s).atual;
  const inicioBloqueado = iniciarFaseCampanhaMini(s, '1-1');
  assert.equal(inicioBloqueado.lotada, true);
  assert.match(inicioBloqueado.motivo, /5 vagas livres/);
  const rapidaBloqueada = batalhaRapidaCampanhaMini(s, '1-1');
  assert.equal(rapidaBloqueada.lotada, true);
  assert.equal(energiaDe(s).atual, antesEnergia, 'gate não consome energia');
  bolsa.bolsa.length = 195;
  assert.equal(iniciarFaseCampanhaMini(s, '1-1').ok, true);
  assert.notEqual(batalhaRapidaCampanhaMini(s, '1-1').lotada, true);
});

test('Campanha Mini: 3 estrelas via resumoBatalha(b) (reviver conta), liberação em fila, escondida em 30★ e recompensas únicas', () => {
  const s = novoSave();
  const t0 = 50_000_000;

  assert.equal(faseDesbloqueada(s, '1-1'), true);
  assert.equal(faseDesbloqueada(s, '1-2'), false);
  assert.equal(faseDesbloqueada(s, '1-escondida'), false);
  assert.equal(faseDesbloqueada(s, '2-1'), false);

  // Monta batalha real e usa resumoBatalha(b) para avaliar 3★ com reviver
  const u = (id, especie, elemento, classe) => criarUnidade({ id, especie, nivel: 20, lado: 'a', elemento, classe });
  const aliados = [
    u('a0', 'Brasinha', 'fogo', 'guerreiro'),
    u('a1', 'Ignavor', 'fogo', 'tanque'),
    u('a2', 'Gotalume', 'agua', 'mago'),
    u('a3', 'Solinho', 'luz', 'suporte'),
  ];
  const ini = criarUnidade({ id: 'i0', especie: 'Fanalino', nivel: 5, lado: 'i' });
  const b = criarBatalha(aliados, [ini]);
  // Caiu e foi revivido antes do fim -> todos vivos no último turno!
  b.aliados[2].hp = 0;
  b.aliados[2].hp = 40;
  b.inimigos[0].hp = 0;
  b.fim = 'vitoria';
  b.supremas = { a: 2, i: 0 };

  // Verifica 3★ garantidas no resumo real
  const resumo = resumoBatalha(b);
  assert.equal(resumo.todosVivos, true);

  // Joga fases 1..10 do Cap 1 (forçando 3★ com equipe cobrindo classe/elemento/suprema)
  const aliadosFull = [
    u('x0', 'Cervomusgo', 'planta', 'tanque'),
    u('x1', 'Brotavel', 'planta', 'guerreiro'),
    u('x2', 'Mortalio', 'fantasma', 'mago'),
    u('x3', 'Noctarn', 'trevas', 'assassino'),
    u('x4', 'Solarin', 'luz', 'suporte'),
  ].slice(0, 4);

  const recarregueEnergia = (ts) => { darPocaoEnergia(s, 5); usarPocaoEnergia(s, 5, ts); };
  recarregueEnergia(t0);

  for (let num = 1; num <= 10; num++) {
    const faseId = `1-${num}`;
    const iniF = iniciarFaseCampanhaMini(s, faseId, { agoraMs: t0 + num * 1000, batalhaId: `b_${faseId}` });
    assert.equal(iniF.ok, true, `Falhou ao iniciar ${faseId}: ${iniF.motivo}`);

    const fDef = iniF.fase;
    // Ajusta time para satisfazer a condição da fase
    const cond = fDef.condicaoEstrela3;
    const eq = [
      u('e0', 'Brasinha', cond.tipo === 'elemento' ? cond.valor : 'planta', cond.tipo === 'classe' ? cond.valor : 'guerreiro'),
      u('e1', 'Cervomusgo', cond.tipo === 'elemento' ? cond.valor : 'planta', 'suporte'),
    ];
    const bFase = criarBatalha(eq, [ini]);
    bFase.inimigos[0].hp = 0;
    bFase.fim = 'vitoria';
    bFase.supremas = { a: 1, i: 0 };
    if (num === 5) bFase.aliados[1].hp = 10; // todos vivos
    void aliadosFull;

    const xpPasseAntes = s.idle.passe?.xp || 0;
    const fim = concluirFaseCampanhaMini(s, faseId, bFase, { batalhaId: `b_${faseId}`, agoraMs: t0 + num * 1000 });
    assert.equal(fim.ok, true);
    assert.equal(fim.estrelas, 3);
    assert.equal(fim.premios.xpPasse, 10);
    assert.equal(s.idle.passe.xp, xpPasseAntes + 10);
    // Repetição com mesmo batalhaId não paga novamente
    const dup = concluirFaseCampanhaMini(s, faseId, bFase, { batalhaId: `b_${faseId}` });
    assert.equal(dup.jaPago, true);
    assert.equal(s.idle.passe.xp, xpPasseAntes + 10);
  }

  // Após 10 fases 3★: Cap 2 abriu, fase escondida do Cap 1 abriu, 10 tickets permanentes pagos 1×, relíquia comum da elite caiu
  assert.equal(faseDesbloqueada(s, '2-1'), true);
  assert.equal(faseDesbloqueada(s, '1-escondida'), true);
  assert.equal(expDe(s).tickets, 10);
  assert.ok(s.idle.reliquias.bolsa.some((r) => r.fonte === 'cm:1-5' && r.raridade === 'comum'));
  assert.ok(hwDe(s).pocoes.pocao_xp_p >= 10);
  assert.equal(hwDe(s).pocoes.pocao_xp_m || 0, 0);

  // Fase escondida garante relíquia rara na 1ª vitória
  const escRes = concluirFaseCampanhaMini(s, '1-escondida', b, { batalhaId: 'b_esc_1' });
  assert.equal(escRes.ok, true);
  assert.ok(s.idle.reliquias.bolsa.some((r) => r.fonte === 'cm:1-escondida' && r.raridade === 'rara'));

  // Baús 3★ de fase e 10/20/30★ de capítulo pagam uma única vez
  const diamAntes = s.recompensas.diamantes;
  const bf1 = coletarBauFase(s, '1-1');
  assert.equal(bf1.ok, true);
  assert.equal(s.recompensas.diamantes, diamAntes + 20);
  assert.equal(coletarBauFase(s, '1-1').ok, false);

  assert.equal(coletarBauCapitulo(s, 1, 10).premios.diamantes, 100);
  assert.deepEqual(coletarBauCapitulo(s, 1, 20).premios.essencias, {
    par: CAPITULOS_CAMPANHA_MINI[0].parEssencia, menor: 4, media: 1,
  });
  assert.equal(coletarBauCapitulo(s, 1, 30).premios.reliquia.raridade, 'rara');
  assert.equal(coletarBauCapitulo(s, 1, 30).ok, false);

  // Batalha rápida em 3★ usa ticket em vez de energia
  const enAntes = energiaDe(s, t0 + 60_000).atual;
  assert.equal(comprarTicketsRapidaMini(s, 1).ok, true);
  const rap = batalhaRapidaCampanhaMini(s, '1-1', { agoraMs: t0 + 60_000, rng: () => 0.1 });
  assert.equal(rap.ok, true);
  assert.equal(rap.energiaRestante, enAntes);
  assert.equal(rap.premios.ouro, 500);
  assert.equal(rap.premios.essencia.qtd, 1);

  // Capítulos 3, 6, 9, 12 dão +10 tickets semanais cada
  const cm = s.idle.campanhaMini;
  for (const c of [2, 3]) {
    cm.fases[`${c}-${ultimaFaseDoCapitulo(c) - 1}`] = { vencida: true, estrelas: 3, concluidas: 1 };
    cm.fases[`${c - 1}-${ultimaFaseDoCapitulo(c - 1)}`] = { vencida: true, estrelas: 3, concluidas: 1 };
    const rChefe = concluirFaseCampanhaMini(s, `${c}-${ultimaFaseDoCapitulo(c)}`, b, { batalhaId: `b_${c}_${ultimaFaseDoCapitulo(c)}` });
    assert.equal(rChefe.ok, true);
  }
  assert.equal(expDe(s).tickets, 30); // Cap 1 + 2 + 3
  assert.equal(expDe(s).ticketsSemanais, 10); // Cap 3
  assert.equal(statusCapitulo(s, 1).estrelas, fasesDoCapitulo(1) * 3);
});

test('Campanha Mini: ovo tem 3% fixos por missão vencida e não duplica ao liquidar a mesma batalha', () => {
  assert.equal(OVOS_DROP_CFG.campanhaMini, 0.03);
  assert.equal(sortearOvo(() => 0.0299, OVOS_DROP_CFG.campanhaMini), true);
  assert.equal(sortearOvo(() => 0.03, OVOS_DROP_CFG.campanhaMini), false);
  const s = novoSave();
  const bMini = { fim: 'vitoria', todosVivos: true, classes: { guerreiro: 1 }, elementos: { fogo: 1 }, supremasUsadas: 1 };
  const ganho = concluirFaseCampanhaMini(s, '1-1', bMini, { batalhaId: 'ovo-cm-ok', agoraMs: 1234, rng: () => 0 });
  assert.equal(ganho.premios.ovos, 1);
  assert.equal(s.idle.mochila.ovos.length, 1);
  assert.equal(s.idle.mochila.ovos[0].origem, 'campanha-mini');
  assert.ok(s.idle.mochila.ovos[0].especie);

  const duplicado = concluirFaseCampanhaMini(s, '1-1', bMini, { batalhaId: 'ovo-cm-ok', rng: () => 0 });
  assert.equal(duplicado.jaPago, true);
  assert.equal(s.idle.mochila.ovos.length, 1);

  const sSemDrop = novoSave();
  const sem = concluirFaseCampanhaMini(sSemDrop, '1-1', bMini, { batalhaId: 'ovo-cm-sem', rng: () => 1 });
  assert.equal(sem.premios.ovos, 0);
  assert.equal(sSemDrop.idle.mochila.ovos.length, 0);
});

test('Baú 10★ paga 100 diamantes por capítulo sem reaplicar resgates antigos', () => {
  const s = novoSave();
  const cm = campanhaMiniDe(s);
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    const n = cap.capitulo;
    for (const f of cap.fases.slice(0, 3)) cm.fases[f.id] = { vencida: true, estrelas: 3, concluidas: 1 };
    const antes = s.recompensas.diamantes;
    assert.equal(coletarBauCapitulo(s, n, 10).ok, false);
    assert.equal(s.recompensas.diamantes, antes);
    cm.fases[cap.fases[3].id] = { vencida: true, estrelas: 1, concluidas: 1 };
    if (n === 1) {
      const legado = desserializarEstado(serializarEstado(s));
      campanhaMiniDe(legado).bausCapituloPagos['1:10'] = true;
      legado.recompensas.diamantes = 50;
      const rec = desserializarEstado(serializarEstado(legado));
      assert.equal(coletarBauCapitulo(rec, 1, 10).jaColetado, true);
      assert.equal(rec.recompensas.diamantes, 50);
    }
    assert.deepEqual(coletarBauCapitulo(s, n, 10).premios, { diamantes: 100 * n });
    assert.equal(s.recompensas.diamantes, antes + 100 * n);
    assert.equal(coletarBauCapitulo(s, n, 10).jaColetado, true);
    assert.equal(s.recompensas.diamantes, antes + 100 * n);
  }
});

test('Baú 20★ do capítulo 1 mantém essência e os capítulos 2/3 dão P, 4–7 dão M e 8+ dão G, sem reabrir resgates antigos', () => {
  const s = novoSave();
  const cm = campanhaMiniDe(s);
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    for (const f of cap.fases.slice(0, 7)) cm.fases[f.id] = { vencida: true, estrelas: 3, concluidas: 1 };
  }
  const par = CAPITULOS_CAMPANHA_MINI[0].parEssencia;
  hwDe(s).pocoes.pocao_xp_g = 2;
  const legado = desserializarEstado(serializarEstado(s));
  campanhaMiniDe(legado).bausCapituloPagos['1:20'] = true;
  const rec = desserializarEstado(serializarEstado(legado));
  assert.equal(coletarBauCapitulo(rec, 1, 20).jaColetado, true);
  assert.equal(hwDe(rec).pocoes.pocao_xp_g, 2);
  assert.equal(saldoEssencia(rec, par, 'menor'), 0);
  assert.equal(saldoEssencia(rec, par, 'media'), 0);

  const novo = coletarBauCapitulo(s, 1, 20);
  assert.deepEqual(novo.premios, { essencias: { par, menor: 4, media: 1 } });
  assert.equal(cm.bausCapituloPagos['1:20'], true);
  assert.equal(saldoEssencia(s, par, 'menor'), 4);
  assert.equal(saldoEssencia(s, par, 'media'), 1);
  assert.equal(hwDe(s).pocoes.pocao_xp_g, 2);
  assert.equal(coletarBauCapitulo(s, 1, 20).jaColetado, true);
  for (const { capitulo } of CAPITULOS_CAMPANHA_MINI.slice(1)) {
    const id = capitulo >= 8 ? 'pocao_xp_g' : capitulo >= 4 ? 'pocao_xp_m' : 'pocao_xp_p';
    const antes = hwDe(s).pocoes[id] || 0;
    assert.deepEqual(coletarBauCapitulo(s, capitulo, 20).premios, { [id]: 1 });
    assert.equal(hwDe(s).pocoes[id], antes + 1);
    assert.equal(coletarBauCapitulo(s, capitulo, 20).jaColetado, true);
  }
});

test('Chefe do capítulo 4 concede um ovo de Penumbrio ou Solinho; banner continua no capítulo 8', () => {
  const win = { fim: 'vitoria', aliados: [{ hp: 10 }], supremas: { a: 1 } };
  const prepararChefe = (save, cap) => {
    const cm = save.idle.campanhaMini ||= {};
    const fases = cm.fases ||= {};
    fases[`${cap}-${ultimaFaseDoCapitulo(cap) - 1}`] = { vencida: true, estrelas: 1 };
    return `${cap}-${ultimaFaseDoCapitulo(cap)}`;
  };
  const op = (id, rng) => ({ batalhaId: id, agoraMs: Date.UTC(2026, 11, 1), rng });
  const salvarEReabrir = (save) => desserializarEstado(serializarEstado(save));
  for (const [sorte, especie] of [[0.4, 'Penumbrio'], [0.6, 'Solinho']]) {
    const save = novoSave();
    const donoAntigo = { uid: 'preexistente', especie: 'Penumbrio', nivel: 5, xp: 220, tier: 4, estrelas: 1, origem: 'inicial', inicial: true };
    save.idle.equipe.push(donoAntigo);
    const fim3 = concluirFaseCampanhaMini(save, prepararChefe(save, 3), win, op('chefe3', () => 0.99));
    assert.equal(fim3.venceu, true);
    assert.equal(fim3.premios.ovos, 0);
    assert.equal(bannerLuzTrevasLiberado(save), false);
    const chefe4 = prepararChefe(save, 4);
    assert.equal(faseDesbloqueada(save, '4-1'), true);
    assert.equal(bannerLuzTrevasLiberado(save), false);
    const derrota = concluirFaseCampanhaMini(save, chefe4, { fim: 'derrota' }, op('chefe4d', () => sorte));
    assert.equal(derrota.venceu, false);
    assert.equal(bannerLuzTrevasLiberado(save), false);
    const fim4 = concluirFaseCampanhaMini(save, chefe4, win, op('chefe4', () => sorte));
    assert.equal(fim4.venceu, true);
    assert.equal(fim4.premios.ticketsPermanentes, 10);
    assert.equal(fim4.premios.ovos, 1);
    assert.equal(fim4.premios.ovoLuzTrevas, especie);
    assert.equal(bannerLuzTrevasLiberado(save), false);
    assert.equal(save.idle.mochila.ovos[0].especie, especie);
    assert.equal(save.idle.equipe.find((m) => m.uid === donoAntigo.uid), donoAntigo);
    assert.equal(concluirFaseCampanhaMini(save, chefe4, win, op('chefe4', () => sorte)).jaPago, true);

    const fim8 = concluirFaseCampanhaMini(save, prepararChefe(save, 8), win, op('chefe8', () => 0.99));
    assert.equal(fim8.premios.ovoLuzTrevas, undefined);
    const rec = salvarEReabrir(save);
    assert.equal(bannerLuzTrevasLiberado(rec), true);
    assert.equal(rec.idle.equipe.find((m) => m.uid === donoAntigo.uid)?.especie, donoAntigo.especie);
    const hatch = chocarPrimeiroOvo(rec);
    assert.equal(hatch.ok, true);
    assert.equal(hatch.onirico.especie, especie);
    const rep = concluirFaseCampanhaMini(rec, chefe4, win, op('chefe4rep', () => sorte));
    assert.equal(rep.premios.ovos, 0);
    assert.equal(rep.premios.ticketsPermanentes, 0);
  }

  // Save anterior à novidade: abre pelo progresso existente e recebe só o ovo
  // ao vencer o chefe de novo, junto do drop normal quando ele é sorteado.
  const antigo = novoSave();
  const chefe = prepararChefe(antigo, 4);
  antigo.idle.campanhaMini.capitulosConcluidos = { 4: true };
  antigo.idle.campanhaMini.primeiraVitoriaPagas = { [chefe]: true };
  assert.equal(bannerLuzTrevasLiberado(antigo), false);
  const rec = concluirFaseCampanhaMini(antigo, chefe, win, op('legado', () => 0));
  assert.equal(rec.premios.ovos, 2);
  assert.equal(rec.premios.ticketsPermanentes, 0);
  assert.deepEqual(antigo.idle.mochila.ovos.map((ovo) => ovo.origem), ['campanha-mini', 'campanha-mini-capitulo-4']);

  // O marcador histórico continua valendo mesmo quando o ovo do capítulo 8 já foi chocado.
  const legadoPago = novoSave();
  const chefe4 = prepararChefe(legadoPago, 4);
  legadoPago.idle.campanhaMini.ovoLuzTrevasPago = true;
  const replay = concluirFaseCampanhaMini(salvarEReabrir(legadoPago), chefe4, win, op('legado-pago', () => 0.99));
  assert.equal(replay.premios.ovoLuzTrevas, undefined);
});

test('Campanha Mini em ondas: fases 1-3 têm 2 ondas, 4-10 e escondida têm 3 ondas, sem custo de energia', async () => {
  const { CAPITULOS_CAMPANHA_MINI, ENERGIA_TEXTO_EXPLICATIVO } = await import('./regiao1-campanha-mini-regras.js');
  assert.equal(ENERGIA_CFG.ativa, false);
  assert.ok(ENERGIA_TEXTO_EXPLICATIVO.resumo.includes('livres'));
  assert.ok(ENERGIA_TEXTO_EXPLICATIVO.custos.length >= 4);
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    for (const f of cap.fases) {
      const esp = f.numero <= 3 ? 2 : 3;
      assert.equal(f.ondas.length, esp, `Fase ${f.id} deveria ter ${esp} ondas`);
      assert.ok(f.ondas.every((o) => Array.isArray(o) && o.length >= 1));
      assert.deepEqual(f.inimigos, f.ondas[f.ondas.length - 1]);
    }
    assert.equal(cap.faseEscondida.ondas.length, 3);
  }
});

test('1-1: todo inicial de uma conta nova vence as duas ondas sozinho no automático', async () => {
  const { INICIAIS, prepararContaNova } = await import('./regiao1-conta.js');
  const { bonusDoMembro } = await import('./regiao1-halloween-regras.js');
  const { formaDoEncontro } = await import('./regiao1-batalha-tela.js');
  const { atorAtual, decidir, executar, criarRng } = await import('./regiao1-estrategia-regras.js');
  const fase = CAPITULOS_CAMPANHA_MINI[0].fases[0];
  assert.deepEqual(fase.ondas.map((onda) => onda.map(([especie]) => especie)), [['Tatuveludo'], ['Olarinho', 'Tatuveludo']]);
  for (const { especie } of INICIAIS) {
    const save = prepararContaNova(criarEstadoInicial(), { inicial: especie, agora: 10_000_000 });
    assert.equal(save.idle.equipe.length, 1);
    const [membro] = save.idle.equipe;
    assert.equal(membro.nivel, 5);
    assert.equal(membro.tier, 4);
    assert.equal(membro.estrelas, 1);
    for (let i = 1; i <= 300; i++) {
      const seed = i * 1543 + 811;
      const rng = criarRng(seed);
      const aliado = criarUnidade({ ...membro, id: 'a0', lado: 'a', bonus: bonusDoMembro(membro) });
      const ondas = fase.ondas.map((onda, w) => onda.map(([esp, nv, el, op], j) => {
        const forma = formaDoEncontro(esp, nv, op, 1);
        return criarUnidade({
          id: `w${w}_${j}`, especie: forma.especie, nivel: nv, lado: 'i',
          elemento: forma.substituido ? undefined : el, bonus: op?.bonus,
        });
      }));
      const batalha = criarBatalha([aliado], ondas[0], { ondas: ondas.slice(1) });
      while (!batalha.fim) {
        const ator = atorAtual(batalha);
        if (ator) executar(batalha, decidir(batalha, ator, rng), rng);
      }
      assert.equal(batalha.fim, 'vitoria', `${especie} perdeu no automático (semente ${seed})`);
      assert.equal(batalha.onda, 2);
    }
  }
});

test('Dificuldade do Cap.1 calibrada em ondas: 1-1..1-3 >= 95% para CADA um dos 5 iniciais (time realista de 4)', async () => {
  const { CAPITULOS_CAMPANHA_MINI } = await import('./regiao1-campanha-mini-regras.js');
  const { criarUnidade, criarBatalha, passoAuto, criarRng } = await import('./regiao1-estrategia-regras.js');
  const { criarEstadoDomadorBatalha } = await import('./regiao1-domadores-regras.js');
  const INICIAIS = ['Brasinha', 'Gotalume', 'Sementil', 'Solinho', 'Penumbrio'];
  const NIVEIS_INICIAL = [5, 7, 8]; // alinhado a tools/simular_iniciais_cap1.mjs e ECONOMIA_PRIMEIRA_HORA.md
  const cap1 = CAPITULOS_CAMPANHA_MINI[0];
  for (let idx = 0; idx < 3; idx++) {
    const fase = cap1.fases[idx];
    const nvIni = NIVEIS_INICIAL[idx];
    for (const ini of INICIAIS) {
      let wins = 0;
      for (let s = 0; s < 50; s++) {
        const rng = criarRng(100 + s * 17 + fase.numero);
        const sv = novoSave();
        const dom = criarEstadoDomadorBatalha(sv, 'azazel');
        const aliados = [
          criarUnidade({ id: 'a0', especie: ini, nivel: nvIni, lado: 'a', tier: 4, estrelas: 1 }),
          criarUnidade({ id: 'a1', especie: 'Cervomusgo', nivel: Math.max(3, nvIni - 1), lado: 'a', tier: 3, estrelas: 1 }),
          criarUnidade({ id: 'a2', especie: 'Tatuveludo', nivel: Math.max(2, nvIni - 2), lado: 'a', tier: 2, estrelas: 1 }),
          criarUnidade({ id: 'a3', especie: 'Fanalino', nivel: Math.max(2, nvIni - 2), lado: 'a', tier: 2, estrelas: 1 }),
        ];
        const ondasUn = fase.ondas.map((o, w) => o.map(([esp, nv, el, opts], i) => criarUnidade({ id: `w${w}_${i}`, especie: esp, nivel: nv, lado: 'i', elemento: el, chefe: Boolean(opts?.chefe), bonus: opts?.bonus || {} })));
        const b = criarBatalha(aliados, ondasUn[0], { domador: dom, ondas: ondasUn.slice(1) });
        while (!b.fim) passoAuto(b, rng);
        if (b.fim === 'vitoria') wins++;
      }
      assert.ok(wins >= 48, `Fase ${fase.id} com ${ini} ficou abaixo de 95%: ${wins * 2}%`);
    }
  }
});

test('Campanha Mini: sem bloqueio de energia e whitelist no save/nuvem sem perdas', () => {
  const s = novoSave();
  const t0 = 100_000_000;
  s.idle.energia = { atual: 0, max: 120, pocoes: 0, ultimoTickMs: t0 };
  const g = gastarEnergia(s, 18, t0);
  assert.equal(g.ok, true);
  assert.equal(g.gasto, 0);
  assert.equal(iniciarFaseCampanhaMini(s, '1-1', { agoraMs: t0 }).ok, true);

  // Save serializa, desserializa na whitelist e passa na validação da nuvem
  concluirFaseCampanhaMini(s, '1-1', { fim: 'vitoria', aliados: [{ hp: 10, classe: 'guerreiro', elemento: 'fogo' }], supremas: { a: 1 } }, { batalhaId: 'w1', agoraMs: t0 });
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(rec.idle.campanhaMini.fases['1-1'].vencida, true);
  assert.equal(rec.idle.energia.atual, 0);
  assert.ok(saldoEssencia(rec, 'verde') !== undefined);
  const val = validateSave({ game: 'confusion-waves', regiao1: JSON.parse(serializarEstado(rec)), conta: rec.conta });
  assert.equal(val.ok, true);
  assert.equal(avaliarEstrelasFase('1-1', { fim: 'derrota', aliados: [] }).total, 0);
});

test('Calibração dos Capítulos 2–12 cobre todos os 11 capítulos com bônus válidos nas ondas', async () => {
  const { CALIBRACAO_CAPITULOS_2_12, CAPITULOS_CAMPANHA_MINI } = await import('./regiao1-campanha-mini-regras.js');
  for (let cap = 2; cap <= 12; cap++) {
    const cfg = CALIBRACAO_CAPITULOS_2_12[cap];
    assert.ok(cfg, `Faltou calibração do Cap. ${cap}`);
    for (const k of ['inicio', 'meio', 'fim', 'chefe']) assert.equal(typeof cfg[k], 'number');
    const c = CAPITULOS_CAMPANHA_MINI[cap - 1];
    for (const f of c.fases) {
      for (const onda of f.ondas) {
        for (const [, , , op] of onda) {
          assert.ok(op && op.bonus && Number.isFinite(op.bonus.hp) && Number.isFinite(op.bonus.atk) && Number.isFinite(op.bonus.def), `Bônus inválido em ${f.id}`);
        }
      }
    }
  }
});

test('tipos de Cervomusgo e Cobrabúfalo: catálogo, permanente, ondas e conta anterior', () => {
  for (const [esp, antes, depois, golpe] of [
    ['Cervomusgo', 'planta', 'veneno', 'Espinho de Cervomusgo'],
    ['Cobrabúfalo', 'agua', 'neutro', 'Jato de Cobrabúfalo'],
  ]) {
    assert.equal(ELEMENTO_DA_ESPECIE[esp], depois);
    assert.equal(poolBanner().find((x) => x.especie === esp).elemento, depois);
    assert.equal(HABILIDADES_DA_ESPECIE[esp][0], golpe);
    assert.equal(criarUnidade({ id:'teste', especie:esp, nivel:10, lado:'i' }).elemento, depois);
    const ondas = [...CAPITULOS_CAMPANHA_MINI[0].fases, CAPITULOS_CAMPANHA_MINI[0].escondida].flatMap((f) => f?.ondas || []).flat();
    const entradas = ondas.filter(([nome]) => nome === esp);
    if (esp === 'Cervomusgo') assert.ok(entradas.length > 0);
    assert.ok(entradas.every(([, , elemento]) => elemento === depois));
    const save = novoSave();
    const membro = { ...save.idle.equipe[0], especie: esp, elemento: antes, tier: 3 };
    save.idle.equipe[0] = membro;
    const id = membro.uid;
    garantirEstadoIdle(save, 10_000_000);
    assert.equal(save.idle.equipe[0].elemento, depois);
    assert.equal(save.idle.equipe[0].uid, id);
    assert.equal(save.idle.equipe[0].nivel, 30);
    assert.equal(save.idle.formacao[0], id);
    assert.equal(save.idle.equipe[1].especie, 'Gotalume');
  }
});


test('coleta global só paga baús 3★ de fases liberadas, uma vez e entre capítulos', () => {
  const s = novoSave(), cm = campanhaMiniDe(s);
  const pendente = (id, estrelas, vencida = true) => (cm.fases[id] = { estrelas, vencida });
  pendente('1-1', 3); pendente('1-2', 3); cm.bausFasePagos['1-2'] = true;
  pendente('1-3', 2, false); pendente('1-4', 3); // sem pré-requisito
  pendente(`1-${ultimaFaseDoCapitulo(1)}`, 1); // desbloqueia C2
  pendente('2-1', 3); pendente('3-1', 3); // C3 ainda bloqueado
  pendente(CAPITULOS_CAMPANHA_MINI[0].faseEscondida.id, 3);
  const antes = s.recompensas.diamantes;
  const esperados = ['1-1', '2-1'];
  assert(statusCapitulo(s, 1).baus[0].atingido, 'marco 10★ deve estar disponível nesta fixture');
  assert.deepEqual(bausDeFaseDisponiveisCampanhaMini(s).map(f => f.faseId), esperados);
  const r = coletarBausDeFaseDisponiveisCampanhaMini(s);
  assert.deepEqual(r.coletados.map(f => f.faseId), esperados);
  assert.deepEqual(r.falhas, []);
  assert.equal(s.recompensas.diamantes, antes + 40);
  assert.deepEqual(cm.bausCapituloPagos, {});
  assert.deepEqual(Object.keys(cm.bausFasePagos).sort(), ['1-1', '1-2', '2-1']);
  assert.deepEqual(coletarBausDeFaseDisponiveisCampanhaMini(s), { coletados: [], falhas: [] });
  assert.equal(s.recompensas.diamantes, antes + 40);
});

test('XP do protagonista da Mini: vitória normal e rápida, Vínculo, sem derrotas nem pagamentos repetidos', () => {
  const s = novoSave();
  const agoraMs = 51_000_000;
  const rng = () => 0.99;
  s.idle.jogador.xp = 0;
  const ganhou = { venceu: true, todosVivos: true, classes: {}, elementos: {} };
  const vitoria = concluirFaseCampanhaMini(s, '1-1', ganhou, { batalhaId: 'xp-1', agoraMs, rng });
  assert.equal(vitoria.premios.xpFormacao, 78);
  assert.equal(vitoria.premios.xpDomador, 8);
  assert.equal(s.idle.jogador.xp, 8);
  assert.equal(s.recompensas.xp, 8);
  const pago = concluirFaseCampanhaMini(s, '1-1', ganhou, { batalhaId: 'xp-1', agoraMs, rng });
  assert.equal(pago.jaPago, true);
  const derrota = concluirFaseCampanhaMini(s, '1-1', { venceu: false, derrota: true, classes: {}, elementos: {} }, { batalhaId: 'xp-2', agoraMs, rng });
  assert.equal(derrota.venceu, false);
  assert.ok(derrota.premios.xpFormacao > 0);
  assert.equal(derrota.premios.xpDomador, undefined);
  assert.equal(s.idle.jogador.xp, 8);
  assert.equal(batalhaRapidaCampanhaMini(s, '1-1', { agoraMs, rng }).ok, false);
  assert.equal(s.idle.jogador.xp, 8);
  campanhaMiniDe(s).fases['1-1'].estrelas = 3;
  s.idle.jogador.atributos.vin = 10;
  assert.equal(comprarTicketsRapidaMini(s, 1).ok, true);
  const rapida = batalhaRapidaCampanhaMini(s, '1-1', { agoraMs, rng });
  assert.equal(rapida.premios.xpFormacao, 51);
  assert.equal(rapida.premios.xpDomador, 5);
  assert.equal(s.idle.jogador.xp, 13);
  assert.equal(s.recompensas.xp, 13);
  assert.equal(desserializarEstado(serializarEstado(s)).idle.jogador.xp, 13);

  // O protagonista usa o XP base, não os 101 XP já multiplicados dos Oníricos.
  const comVinculo = novoSave();
  comVinculo.idle.jogador.atributos.vin = 10;
  const v = concluirFaseCampanhaMini(comVinculo, '1-1', ganhou, { batalhaId: 'xp-vin', agoraMs, rng });
  assert.equal(v.premios.xpFormacao, 101);
  assert.equal(v.premios.xpDomador, 10);
  assert.equal(comVinculo.idle.jogador.xp, 10);
  const derrotaComVinculo = concluirFaseCampanhaMini(comVinculo, '1-1', { venceu: false, derrota: true, classes: {}, elementos: {} }, { batalhaId: 'xp-vin-d', agoraMs, rng });
  assert.equal(derrotaComVinculo.premios.xpFormacao, derrota.premios.xpFormacao);
  assert.equal(comVinculo.idle.jogador.xp, 10);
});

test('Ouro Mini avança +100 por etapa regular até o capítulo 12 e mantém descontos históricos', () => {
  const p = (id, modo) => ouroDaFaseMini(FASES_CAMPANHA_POR_ID[id], null, modo);
  assert.deepEqual(['1-1','1-2','1-10','2-1','2-13','3-1'].map(id => p(id)), [1000,1100,1900,2000,3200,3300]);
  const trilha = CAPITULOS_CAMPANHA_MINI.flatMap(c => c.fases);
  for (const [i, fase] of trilha.entries()) assert.equal(ouroDaFaseMini(fase), 1000 + i * 100);
  assert.equal(p('1-escondida'), p('1-10'));
  assert.deepEqual(['1-1','1-2','1-5','1-10','2-1'].map(id => p(id,'repetir')), [500,550,350,317,1000]);
  // O desconto original da rápida não inclui as três ondas: 50%/1.15 na elite, 16,7%/1.15 no chefe.
  assert.deepEqual(['1-1','1-2','1-5','1-10','2-1'].map(id => p(id,'rapida')), [500,550,609,275,1000]);
});

test('Mini usa Sorte uma vez no ouro de primeira, repetição e rápida, sem pagar lutas antigas ou derrotas', () => {
  const s = novoSave();
  s.idle.jogador.atributos.sor = 2;
  const saldo = () => s.recompensas.gold;
  const vencer = { venceu: true, todosVivos: true, supremasUsadas: 1, classes: {}, elementos: {} };
  const res = (batalhaId, resultado = vencer) => concluirFaseCampanhaMini(s, '1-1', resultado, { batalhaId, rng: () => 0.99 });
  const antes = saldo();
  assert.notEqual(res('derrota', { venceu: false }).venceu, true);
  assert.equal(saldo(), antes);
  const primeira = res('ouro1');
  assert.equal(primeira.premios.ouro, 1060);
  assert.equal(primeira.premios.xpFormacao, 78);
  assert.equal(primeira.premios.diamantes, 10);
  assert.equal(saldo(), antes + 1060);
  assert.ok(res('ouro1').jaPago);
  assert.equal(saldo(), antes + 1060);
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(concluirFaseCampanhaMini(rec, '1-1', vencer, { batalhaId: 'ouro3', rng: () => 0.99 }).premios.ouro, 530);
  const repeticao = res('ouro2');
  assert.equal(repeticao.premios.ouro, 530);
  assert.equal(repeticao.premios.diamantes, 0);
  campanhaMiniDe(s).fases['1-1'].estrelas = 3;
  assert.equal(comprarTicketsRapidaMini(s, 1).ok, true);
  const rapida = batalhaRapidaCampanhaMini(s, '1-1', { rng: () => 0.99 });
  assert.equal(rapida.premios.ouro, 530);
  assert.equal(saldo(), antes + 2120);
});

test('Capítulo 1: a terceira estrela em 1-3, 1-6 e 1-9 exige só um Planta', () => {
  const criar = (id, especie) => criarUnidade({ id, especie, nivel: 5, lado: 'a' });
  const brasinha = criar('a1', 'Brasinha'), gotalume = criar('a2', 'Gotalume'), sementil = criar('a3', 'Sementil');
  const semPlanta = criarBatalha([brasinha, gotalume], []);
  const umPlanta = criarBatalha([brasinha, gotalume, sementil], []);
  semPlanta.fim = umPlanta.fim = 'vitoria';
  const sem = resumoBatalha(semPlanta), um = resumoBatalha(umPlanta);
  assert.equal(sem.elementos.planta, undefined);
  assert.equal(um.elementos.planta, 1);
  for (const id of ['1-3', '1-6', '1-9']) {
    assert.equal(avaliarEstrelasFase(id, sem).total, 2);
    assert.equal(avaliarEstrelasFase(id, um).total, 3);
    assert.equal(avaliarEstrelasFase(id, { ...um, todosVivos: false }).total, 2);
    assert.equal(avaliarEstrelasFase(id, { ...um, venceu: false }).total, 0);
  }
  assert.equal(FASES_CAMPANHA_POR_ID['8-2'].condicaoEstrela3.minimo, 2);
});

test('aliado de linhagem dos Reinos 1 e 2 entra na batalha com a arte da própria forma', async () => {
  const { arteDaFormaAliado } = await import('./regiao1-batalha-tela.js');
  const { criarUnidade } = await import('./regiao1-estrategia-regras.js');
  for (const especie of ['Âmbarasa', 'Trovoresta', 'Melifalcão', 'Fanalino', 'Xistolim']) {
    const u = criarUnidade({ id: 'a0', especie, nivel: 5, lado: 'a' });
    assert.equal(u.formaFase, 1, especie);
    assert.match(arteDaFormaAliado(especie, u.formaFase), /\/01\.png$/, especie);
    assert.match(arteDaFormaAliado(especie, 2), /\/02\.png$/, especie);
  }
  // Linhas com nome por forma (iniciais, Reinos 3–12) mantêm a arte da espécie.
  assert.equal(arteDaFormaAliado('Ignavor', 2), null);
  assert.equal(arteDaFormaAliado('Grifinho', 1), null);
});

test('1-1: Sementil solo Nv.5 ou Nv.6 carrega a Suprema com dois ataques e consegue 3★', async () => {
  const { prepararContaNova } = await import('./regiao1-conta.js');
  const { formaDoEncontro } = await import('./regiao1-batalha-tela.js');
  const { estadoSupremaMini, INDICE_SUPREMA_MINI } = await import('./regiao1-mini-suprema.js');
  const { atorAtual, decidir, executar, criarRng } = await import('./regiao1-estrategia-regras.js');
  const fase = FASES_CAMPANHA_POR_ID['1-1'];
  assert.equal(fase.condicaoEstrela3.tipo, 'suprema');
  assert.deepEqual(fase.ondas.map((onda) => onda.length), [1, 2]);
  assert.deepEqual(fase.ondas.map(onda => onda.map(([especie, nivel, , op]) => [especie, nivel, op.forma])),
    [[['Tatuveludo', 2, 1]], [['Olarinho', 3, 1], ['Tatuveludo', 3, 1]]]);
  for (const nivel of [5, 6]) {
    for (let semente = 1; semente <= 100; semente++) {
      const rng = criarRng(semente * 8137);
      const [m] = prepararContaNova(criarEstadoInicial(), { inicial: 'Sementil', agora: 1000 }).idle.equipe;
      const sementil = criarUnidade({ ...m, id:'a0', lado:'a', nivel, curvaNivelMiniPiloto:true, baseClasseMini:true });
      const ondas = fase.ondas.map((onda, w) => onda.map(([especie, nv, el, op], i) => {
        const f = formaDoEncontro(especie, nv, op, 1);
        return criarUnidade({ id:`w${w}-${i}`, especie:f.especie, lado:'i', nivel:nv,
          elemento:f.substituido ? undefined : el, bonus:op.bonus, curvaNivelMiniPiloto:true });
      }));
      const b = criarBatalha([sementil], ondas[0], { ondas:ondas.slice(1), campanhaMini:true });
      let ataques = 0, usada = false;
      while (!b.fim) {
        const u = atorAtual(b);
        if (!u) continue;
        if (u.lado === 'i') { executar(b, decidir(b, u, rng), rng); continue; }
        const liberada = estadoSupremaMini(sementil).liberada;
        if (!usada) assert.equal(liberada, ataques >= 2);
        if (!usada && liberada) {
          usada = true;
          executar(b, { tipo:'habilidade', idx:INDICE_SUPREMA_MINI }, rng);
        } else {
          ataques++;
          executar(b, { tipo:'atacar' }, rng);
        }
      }
      assert.equal(usada, true, `Sem turno para Suprema · Nv.${nivel}, semente ${semente}`);
      assert.equal(resumoBatalha(b).supremasUsadas, 1);
      assert.equal(avaliarEstrelasFase(fase,b).total, 3);
    }
  }
});

test('Mini: só a primeira derrota real apresenta a dica, sem alterar XP nem perder a marca ao recarregar', () => {
  const s = novoSave();
  const simular = (save, resumo, batalhaId, op) =>
    concluirFaseCampanhaMini(save, '1-1', resumo, { batalhaId, ...op });
  const antesFuga = serializarEstado(s);
  const fuga = simular(s, { venceu: false, derrota: false, motivoFim: 'fuga' }, 'fuga', { rng: () => assert.fail('Fuga não sorteia prêmio') });
  assert.equal(fuga.primeiraDerrota, false);
  assert.equal(fuga.fugiu, true);
  assert.deepEqual(fuga.premios, {});
  assert.equal(serializarEstado(s), antesFuga);
  const derrota = resumoBatalha({ aliados: [], fim: 'derrota' });
  assert.equal(simular(s, derrota, 'previa', { previa: true }).primeiraDerrota, false);
  assert.notEqual(s.idle.campanhaMini.dicaPrimeiraDerrotaVista, true);
  const primeira = simular(s, derrota, 'primeira');
  assert.equal(primeira.primeiraDerrota, true);
  assert.ok(primeira.premios.xpFormacao > 0);
  const restaurado = desserializarEstado(serializarEstado(s));
  assert.equal(restaurado.idle.campanhaMini.dicaPrimeiraDerrotaVista, true);
  assert.equal(licaoDomadorMiniPendente(restaurado), true);
  restaurado.idle.campanhaMini.licaoDomadorMiniPendente = false;
  assert.equal(licaoDomadorMiniPendente(desserializarEstado(serializarEstado(restaurado))), false);
  assert.equal(licaoDomadorMiniPendente(novoSave()), false);
  assert.equal(simular(restaurado, derrota, 'segunda').primeiraDerrota, false);
  assert.equal(simular(restaurado, derrota, 'primeira').jaPago, true);
  assert.equal(simular(novoSave(), derrota, 'outro-save').primeiraDerrota, true);
});

test('Mini C1 separa os quatro elementos nas fases, sem mudá-los na 1-10', () => {
  const { fases } = CAPITULOS_CAMPANHA_MINI[0];
  const tipos = ['terra','agua','fogo','planta',null,'terra','agua','fogo','planta'];
  for (let i=0; i<tipos.length; i++) {
    const mobs = fases[i].ondas.flat();
    const elementos = new Set(mobs.map(([, , el]) => el));
    assert.deepEqual(elementos, new Set(tipos[i] ? [tipos[i]] : tipos.slice(0,4)), fases[i].id);
    assert.ok(mobs.every(([sp,nv,el,op]) => ELemOk(sp,el,op)), fases[i].id);
  }
  assert.deepEqual(fases[9].ondas.map(o=>o.map(([sp,nv])=>[sp,nv])),
    [[['Xistolim',23],['Cervomusgo',23]],[['Cervomusgo',24],['Fanalino',24],['Xistolim',24]],
      [['Guardião do Sino',24],['Xistolim',24],['Cervomusgo',24]]]);
  assert.equal(fases[9].inimigos[0][3].chefe,true);
  for (const onda of fases[9].ondas) {
    for (const [especie, , , op] of onda) {
      if (!op.chefe) assert.equal(op.forma, 1, `${especie} deve ser F1 na 1-10`);
    }
  }
});
const ELemOk = (sp,el,op) => ELEMENTO_DA_ESPECIE[sp] === el && op.forma === 1;

test('Luz e Trevas: Torres e F2 no capítulo 4, F3 só no capítulo 8; materiais e formas persistem', () => {
  for (const [f1, f2, f3, el, torre] of [
    ['Penumbrio', 'Noctarn', 'Noctarion', 'trevas', 'umbra'],
    ['Solinho', 'Solarin', 'Helíssio', 'luz', 'aurora'],
  ]) {
    let s = criarEstadoInicial();
    garantirEstadoIdle(s);
    s.idle.equipe = [{ uid: 'ini0', especie: f1, inicial: true, formaFase: 1, tier: 2, nivel: 81 }];
    s.idle.campanhaMini = { fases: {} };
    const vencerChefe = (n) => { s.idle.campanhaMini.fases[`${n}-${ultimaFaseDoCapitulo(n)}`] = { vencida: true }; };
    const consultar = () => consultarEvolucaoForma(s, 0);
    const evoluir = () => evoluirFormaPorFragmentos(s, 0);
    for (const [tam, qtd] of [['menor', 20], ['media', 35], ['maior', 10]]) adicionarEssencia(s, el, tam, qtd);
    adicionarFragmentoSonho(s, el, 40);
    assert.equal(iniciarAndarTorreElemental(s, torre, 1).ok, false);
    assert.equal(consultar().para, f2);
    assert.match(consultar().motivo, /capítulo 4/);
    assert.equal(evoluir().ok, false);
    assert.equal(saldoFragmentoSonho(s, el), 40);
    assert.equal(saldoEssencia(s, el, 'menor'), 20);
    vencerChefe(4);
    assert.equal(iniciarAndarTorreElemental(s, torre, 1).ok, true);
    assert.equal(evoluir().ok, true);
    s = desserializarEstado(serializarEstado(s));
    garantirEstadoIdle(s);
    assert.equal(s.idle.equipe[0].especie, f2);
    assert.equal(s.idle.equipe[0].tier, 2);
    assert.equal(consultar().para, f3);
    assert.match(consultar().motivo, /capítulo 8/);
    assert.equal(evoluir().ok, false);
    assert.equal(saldoFragmentoSonho(s, el), 30);
    assert.equal(saldoEssencia(s, el, 'media'), 30);
    vencerChefe(8);
    s.idle.equipe[0].nivel = 80;
    assert.match(consultar().motivo, /nível 81/);
    s.idle.equipe[0].nivel = 81;
    assert.equal(evoluir().ok, true);
    assert.equal(s.idle.equipe[0].especie, f3);
    assert.equal(s.idle.equipe[0].tier, 2);

    // Saves que já tinham a forma final mantêm a evolução, sem novo requisito retroativo.
    delete s.idle.campanhaMini.fases[`8-${ultimaFaseDoCapitulo(8)}`];
    assert.equal(consultar().faseAtual, 3);
    assert.equal(consultar().bloqueada, false);
  }
});

test('Mini: tipos dos cards dos 12 capítulos correspondem ao elenco real das ondas', () => {
  const cobertura = new Set();
  for (const cap of CAPITULOS_CAMPANHA_MINI) {
    const elementos = elementosCombatidosCapituloMini(cap.capitulo);
    const encontrados = cap.fases.flatMap((fase) => previaFase(fase).ondas.flatMap(
      (onda) => onda.flatMap((u) => [u.elemento, u.elementoSecundario].filter(Boolean)),
    ));
    assert.deepEqual(new Set(elementos), new Set(encontrados));
    for (const el of elementos) cobertura.add(el);
  }
  for (const el of ['fogo','agua','planta','terra','luz','trevas','neutro','voador','veneno','inseto','pedra','fantasma','eletrico','gelo','dragao','aco','fada']) {
    assert.ok(cobertura.has(el), el);
  }
  assert.equal(cobertura.has('dinossauro'), false);
});

test('Mini: visitas mantêm os sorteios de ovos e relíquias, sem virar fontes de aquisição', () => {
  for (const [id, especie, tipo, retrato, especiesOriginais, elementosOriginais] of [
    ['11-6', 'Mortálio', 'fantasma', /mortalio\/03\.png$/,
      ['Sabulâmina', 'Escarassol', 'Dunaroc', 'Vitraluz', 'Miragália', 'Vitraluz', 'Miragália'], ['terra', 'inseto', 'luz']],
    ['12-7', 'Vaelirion', 'dragao', /03-vaelirion\.png$/,
      ['Madremaré', 'Coralrecife', 'Nautifarol', 'Mantarraia', 'Perolfarol', 'Nautifarol', 'Madremaré'], ['agua', 'eletrico', 'luz']],
  ]) {
    const fase = FASES_CAMPANHA_POR_ID[id];
    const elenco = fase.ondas.flat();
    const visitante = elenco.find((u) => u[0] === especie);
    const previa = previaFase(fase).ondas.flat().find((u) => u.nome === especie);
    assert.ok(visitante?.[3]?.visitaMini);
    assert.ok(elenco.some((u) => u[0] === visitante[3].visitaMini.especieOriginal));
    assert.ok([previa.elemento, previa.elementoSecundario].includes(tipo));
    assert.match(previa.retrato, retrato);
    assert.equal(poolOniricosCapituloMini(fase.capitulo).some((u) => u.especie === especie), false);
    assert.equal(sortearInimigosShiny([visitante], { rng: () => 0 })[0], visitante);
    const resumo = { venceu: true, todosVivos: true, classes: {}, elementos: {}, supremasUsadas: 1, shiniesDerrotados: [{ id: 'visita-0', especie }] };
    let elementoSorteado;
    registrarGeradorReliquiaCampanha((_, { elemento }) => { elementoSorteado = elemento; return { ok: true, reliquia: { elemento } }; });
    try {
      for (const repeticao of [false, true]) for (let i = 0; i < especiesOriginais.length; i++) {
        const save = novoSave();
        campanhaMiniDe(save).fases[`${fase.capitulo}-${fase.numero - 1}`] = { vencida: true };
        const relIdx = i % elementosOriginais.length;
        // Fora do Halloween: chance de ovo, vaga do ovo, raridade da relíquia, elemento.
        const rolagens = [0, (i + .5) / especiesOriginais.length, 0, (relIdx + .5) / elementosOriginais.length];
        elementoSorteado = null;
        const opt = { batalhaId: 'teste-visita', agoraMs: Date.UTC(2026, 0, 1), rng: () => rolagens.shift() ?? 0.9 };
        const r = repeticao
          ? concederDropsRepeticaoMini(save, fase, resumo, opt)
          : concluirFaseCampanhaMini(save, id, resumo, opt);
        assert.ok(r.ok);
        assert.equal(r.premios.ovoComum, especiesOriginais[i]);
        assert.equal(elementoSorteado, elementosOriginais[relIdx]);
        assert.equal(r.premios.ovosBrilhantes, undefined);
        assert.ok(save.idle.mochila.ovos.every((ovo) => ovo.especie !== especie));
      }
    } finally {
      registrarGeradorReliquiaCampanha(null);
    }
  }
});

test('save legado recupera capítulos pela vitória do chefe normal, sem repetir seus tickets', async () => {
  const { sincronizarMarcosDoSave } = await import('./regiao1-missoes-regras.js');
  const antigo = novoSave();
  const cm = antigo.idle.campanhaMini;
  cm.capitulosConcluidos = { 1: true, 3: false };
  cm.fases = {
    '2-12': { vencida: true },
    '2-escondida': { vencida: true },
    '3-14': { vencida: true },
    '3-15': { vencida: true, estrelas: 1 },
    '8-20': { vencida: true, estrelas: 1 },
  };
  cm.primeiraVitoriaPagas = { '3-15': true };
  assert.equal(bannerLuzTrevasLiberado(antigo), true);
  const rec = desserializarEstado(serializarEstado(antigo));
  assert.deepEqual(rec.idle.campanhaMini.capitulosConcluidos, { 1: true, 3: true, 8: true });
  assert.equal(statusCapitulo(rec, 3).concluido, true);
  assert.equal(statusCapitulo(rec, 2).concluido, false);
  sincronizarMarcosDoSave(rec);
  assert.equal(rec.idle.missoes.progresso.capitulosConcluidos, 3);

  const { tickets, ticketsSemanais } = expDe(rec);
  const r = concluirFaseCampanhaMini(rec, '3-15', { fim: 'vitoria', aliados: [{ hp: 10 }] }, { batalhaId: 'fixture-cap-legado', rng: () => 0.99 });
  assert.equal(r.venceu, true);
  assert.equal(r.premios.ticketsPermanentes, 0);
  assert.equal(r.premios.ticketsSemanais, 0);
  assert.equal(expDe(rec).tickets, tickets);
  assert.equal(expDe(rec).ticketsSemanais, ticketsSemanais);
});

test('Tickets da Mini custam 10 cada, compras não têm limite diário e saldo sobrevive ao reload', () => {
  const s = novoSave();
  s.recompensas.diamantes = 413;
  for (const n of [0, -1, 1.2, '1', Infinity]) assert.equal(comprarTicketsRapidaMini(s, n).ok, false);
  assert.equal(comprarTicketsRapidaMini(s, 21).custo, 210);
  assert.equal(comprarTicketsRapidaMini(s, 20).ticketsRestantes, 41);
  assert.equal(comprarTicketsRapidaMini(s, 1).ok, false);
  assert.equal(s.recompensas.diamantes, 3);
  const carregado = desserializarEstado(serializarEstado(s));
  assert.equal(saldoTicketsRapidaMini(carregado), 41);
  assert.equal(batalhaRapidaCampanhaMini(carregado, '1-1').ok, false);
  assert.equal(saldoTicketsRapidaMini(carregado), 41);
});

test('Batalha Rápida paga o mesmo XP da repetição manual em 2 e 3 ondas, e consome só um ticket', () => {
  const rng = () => 0.99;
  for (const id of ['1-1', '1-10']) {
    const s = novoSave();
    const cm = campanhaMiniDe(s);
    const fase = FASES_CAMPANHA_POR_ID[id];
    if (fase.numero > 1) cm.fases[`1-${fase.numero - 1}`] = { vencida: true, estrelas: 3 };
    cm.fases[id] = { vencida: true, estrelas: 3 };
    cm.primeiraVitoriaPagas[id] = true;
    s.idle.jogador.atributos.vin = 10;
    s.recompensas.diamantes = 20;
    assert.equal(batalhaRapidaCampanhaMini(s, id, { rng }).ok, false);
    assert.equal(s.recompensas.diamantes, 20);
    assert.ok(comprarTicketsRapidaMini(s, 2).ok);
    const manual = concluirFaseCampanhaMini(structuredClone(s), id, { venceu: true, todosVivos: true, classes: {}, elementos: {} }, { rng, batalhaId: 'manual' });
    const rapida = batalhaRapidaCampanhaMini(s, id, { rng });
    assert.equal(rapida.ok, true);
    assert.equal(rapida.premios.xpFormacao, manual.premios.xpFormacao);
    assert.equal(rapida.premios.xpDomador, manual.premios.xpDomador);
    assert.equal(saldoTicketsRapidaMini(s), 1);
    assert.equal(s.recompensas.diamantes, 0);
  }
});

test('navegação leve da Mini preserva desbloqueios do painel incluindo saves esparsos', async () => {
  const { capitulosLiberadosMini, statusCapitulo, ultimaFaseDoCapitulo } = await import('./regiao1-campanha-mini-regras.js');
  for (const save of [{}, { idle: { campanhaMini: { fases: {
    [`1-${ultimaFaseDoCapitulo(1)}`]: { vencida: true, estrelas: 2 },
    [`3-${ultimaFaseDoCapitulo(3)}`]: { vencida: true, estrelas: 1 },
  } } } }]) {
    const esperado = Array.from({ length: 12 }, (_, i) => i + 1).filter(cap => statusCapitulo(save, cap).desbloqueado);
    assert.deepEqual(capitulosLiberadosMini(save), esperado);
  }
});

test('lista de campanhas compartilha estado normalizado e preserva os status individuais', async () => {
  const { CAPITULOS_CAMPANHA_MINI, statusCapitulo, statusCapitulosMini } = await import('./regiao1-campanha-mini-regras.js');
  const campanhaMini = { fases: { '1-1': { vencida: true, estrelas: 3 }, '1-2': { vencida: true, estrelas: 2 } } };
  const esperado = CAPITULOS_CAMPANHA_MINI.map(({ capitulo }) => statusCapitulo({ idle: { campanhaMini } }, capitulo));
  let leituras = 0;
  const save = { idle: { get campanhaMini() { leituras++; return campanhaMini; } } };
  const atual = statusCapitulosMini(save);
  assert.deepEqual(atual, esperado);
  assert.equal(leituras, 3);
});

test('N252: vitória já paga da Mini volta como vitória (sem prêmios), derrota já paga segue derrota', () => {
  const s = novoSave();
  assert.equal(iniciarFaseCampanhaMini(s, '1-1', { agoraMs: 10_000_000, batalhaId: 'b_n252' }).ok, true);
  const resumo = { venceu: true, todosVivos: true, classes: {}, elementos: {}, supremasUsadas: 0 };
  const r1 = concluirFaseCampanhaMini(s, '1-1', resumo, { batalhaId: 'b_n252', agoraMs: 10_001_000, rng: () => 0.99 });
  assert.equal(r1.venceu, true);
  const ouro = s.recompensas.gold;
  const r2 = concluirFaseCampanhaMini(s, '1-1', resumo, { batalhaId: 'b_n252', agoraMs: 10_002_000, rng: () => 0.99 });
  assert.equal(r2.jaPago, true);
  assert.equal(r2.venceu, true);
  assert.equal(r2.estrelas, r1.estrelas);
  assert.deepEqual(r2.premios, {});
  assert.equal(s.recompensas.gold, ouro);
  const fase = FASES_CAMPANHA_POR_ID['1-1'];
  concederDropsRepeticaoMini(s, fase, resumo, { batalhaId: 'b_n252_drop', agoraMs: 10_003_000, rng: () => 0.99 });
  const d2 = concederDropsRepeticaoMini(s, fase, resumo, { batalhaId: 'b_n252_drop', agoraMs: 10_004_000, rng: () => 0.99 });
  assert.equal(d2.jaPago, true);
  assert.equal(d2.venceu, true);
  assert.deepEqual(d2.premios, {});

  const s2 = novoSave();
  iniciarFaseCampanhaMini(s2, '1-1', { agoraMs: 10_000_000, batalhaId: 'b_n252_derrota' });
  concluirFaseCampanhaMini(s2, '1-1', { fim: 'derrota', derrota: true }, { batalhaId: 'b_n252_derrota' });
  const rd = concluirFaseCampanhaMini(s2, '1-1', { fim: 'derrota', derrota: true }, { batalhaId: 'b_n252_derrota' });
  assert.equal(rd.jaPago, true);
  assert.equal(rd.venceu, false);
  assert.equal(rd.estrelas, 0);
});

test('lição do Domador após a primeira derrota sempre tem saída visível no celular', async () => {
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('./regiao1-tutorial-domador-mini.js', import.meta.url), 'utf8');
  // Primeiro passo oferece pular, que conclui igual ao "Entendi".
  assert.match(fonte, /data-cm-pular-licao-domador>Pular lição</);
  assert.match(fonte, /\[data-cm-pular-licao-domador\]'\)\.addEventListener\('click', concluir/);
  assert.match(fonte, /\[data-cm-fim-licao-domador\]'\)\.addEventListener\('click', concluir/);
  const concluir = fonte.match(/const concluir = \(\) => \{[\s\S]*?\n  \};/)?.[0] || '';
  assert.match(concluir, /licaoDomadorMiniPendente = false/);
  assert.match(concluir, /tutorialSecundariasPendente = true/);
  assert.match(concluir, /cw-tutorial-secundarias-pronto/);
  // Botões presos no rodapé do diálogo: não somem abaixo da dobra em 568x320.
  assert.match(fonte, /\[data-cm-licao-acoes\]\{position:sticky;bottom:/);
  // O Esc que fecha a mochila não pode fechar junto a lição reaberta.
  assert.match(fonte, /setTimeout\(\(\) => mostrarLicaoDomadorMini\(save, salvar, \{ jaVisitou: true \}\)/);
});

test('placar do resultado da Mini usa o retrato do Domador, não um sprite de Onírico', async () => {
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  assert.match(fonte, /const arte = stat\.domador \? retratoDomadorResultado\(stat\.id\)/);
  const regras = readFileSync(new URL('./regiao1-domadores-regras.js', import.meta.url), 'utf8');
  assert.match(regras, /if \(id === 'azazel'\) return 'assets\/confusion\/interface\/descanso-v1\/avatar-azazel\.webp'/);
});
