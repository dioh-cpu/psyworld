import test from 'node:test';
import assert from 'node:assert/strict';
import {
  criarEstadoInicial,
  descobrirMarco,
  aceitarQuest,
  registrarPista,
  destinosTeleporteDisponiveis,
  registrarVitoriaBoss,
  embarcarNoTrem,
  serializarEstado,
  desserializarEstado,
  sanitizarIdleProgressao,
} from './regiao1-estado.js';

test('Teleporte: C1 só libera missão após descobrir E8 ou D9, e menu só lista outros marcos ativos', () => {
  const e = criarEstadoInicial();
  assert.equal(e.quests.q_tp_c1, 'bloqueada');

  // Descobrir PC7 libera PC7 mas NÃO libera C1
  descobrirMarco(e, 'PC7');
  assert.equal(e.teleportes.PC7.descoberto, true);
  assert.equal(e.teleportes.PC7.ativo, false);
  assert.equal(e.quests.q_tp_pc7, 'disponivel');
  assert.equal(e.quests.q_tp_c1, 'bloqueada');

  // Interagir com marco inativo bloqueia o menu
  assert.equal(destinosTeleporteDisponiveis(e, 'PC7').permitido, false);

  // Descobrir E8 libera E8 e C1
  descobrirMarco(e, 'E8');
  assert.equal(e.quests.q_tp_e8, 'disponivel');
  assert.equal(e.quests.q_tp_c1, 'disponivel');

  // Concluir missão de E8 ativa E8 sem exigir nenhum boss
  aceitarQuest(e, 'q_tp_e8');
  registrarPista(e, 'tp_e8_raizes_limpas');
  assert.equal(e.teleportes.E8.ativo, true);
  assert.equal(e.bossesDerrotados.BOSS_E, false);

  // Menu de E8 abre, mas sem outros marcos ativos mostra lista vazia
  const menu1 = destinosTeleporteDisponiveis(e, 'E8');
  assert.equal(menu1.permitido, true);
  assert.equal(menu1.destinos.length, 0);

  // Ativar C1 e conferir que E8 agora lista C1 e C1 lista E8 (e nunca o inativo PC7)
  aceitarQuest(e, 'q_tp_c1');
  registrarPista(e, 'npc_zeladora_c1_falou');
  registrarPista(e, 'clue_c1_circuito_1');
  registrarPista(e, 'clue_c1_circuito_2');
  assert.equal(e.teleportes.C1.ativo, true);

  const menuE8 = destinosTeleporteDisponiveis(e, 'E8');
  assert.deepEqual(menuE8.destinos.map((d) => d.id), ['C1']);
  const menuC1 = destinosTeleporteDisponiveis(e, 'C1');
  assert.deepEqual(menuC1.destinos.map((d) => d.id), ['E8']);
});

test('Teleporte: descobrir D9 também libera C1', () => {
  const e = criarEstadoInicial();
  descobrirMarco(e, 'D9');
  assert.equal(e.quests.q_tp_d9, 'disponivel');
  assert.equal(e.quests.q_tp_c1, 'disponivel');
});

test('Trem: libera apenas na 2ª vitória entre Espírito da Floresta e Rei Fungo (nas duas ordens); Siren/Golem não liberam', () => {
  // Ordem 1: E -> D
  const e1 = criarEstadoInicial();
  registrarVitoriaBoss(e1, 'BOSS_S');
  registrarVitoriaBoss(e1, 'BOSS_C');
  assert.equal(e1.quests.q_boss_s, 'concluida');
  assert.equal(e1.quests.q_boss_c, 'concluida');
  assert.equal(e1.tremLiberado, false);
  assert.equal(embarcarNoTrem(e1).ok, false);

  registrarVitoriaBoss(e1, 'BOSS_E');
  assert.equal(e1.tremLiberado, false);
  const r2 = registrarVitoriaBoss(e1, 'BOSS_D');
  assert.equal(r2.tremLiberadoAgora, true);
  assert.equal(e1.tremLiberado, true);
  assert.equal(e1.quests.q_primeira_partida, 'ativa');

  const viagem = embarcarNoTrem(e1);
  assert.equal(viagem.ok, true);
  assert.equal(e1.viagemTremConcluida, true);
  assert.equal(e1.quests.q_primeira_partida, 'concluida');
  assert.equal(e1.teleportes.REINO.descoberto, true);
  assert.equal(e1.teleportes.REINO.ativo, true);

  // Ordem 2: D -> E
  const e2 = criarEstadoInicial();
  registrarVitoriaBoss(e2, 'BOSS_D');
  assert.equal(e2.tremLiberado, false);
  registrarVitoriaBoss(e2, 'BOSS_E');
  assert.equal(e2.tremLiberado, true);
});

test('Pistas retroativas e secundárias (Fazenda + Corrida)', () => {
  const e = criarEstadoInicial();
  // Encontra pista de CC7 antes mesmo de aceitar a missão
  registrarPista(e, 'clue_cc7_pulso_1');
  registrarPista(e, 'clue_cc7_pulso_2');
  registrarPista(e, 'clue_cc7_pulso_3');
  descobrirMarco(e, 'CC7');
  aceitarQuest(e, 'q_tp_cc7');
  assert.equal(e.quests.q_tp_cc7, 'concluida');
  assert.equal(e.teleportes.CC7.ativo, true);

  // Secundárias liberam Fazenda e Corrida sem mexer no trem
  aceitarQuest(e, 'q_sec_canteiro');
  registrarPista(e, 'npc_jardineira_c1_falou');
  registrarPista(e, 'clue_c1_canteiro');
  assert.equal(e.desbloqueios.fazenda, true);

  aceitarQuest(e, 'q_sec_entrega');
  registrarPista(e, 'npc_mensageiro_c1_falou');
  registrarPista(e, 'clue_c0_entrega_pier');
  assert.equal(e.desbloqueios.corrida, true);
  assert.equal(e.tremLiberado, false);
});

test('Save/Load preserva descoberta, ativação de teleportes, quests e viagem de trem', () => {
  const e = criarEstadoInicial();
  descobrirMarco(e, 'E8');
  descobrirMarco(e, 'D9');
  aceitarQuest(e, 'q_tp_e8');
  registrarPista(e, 'tp_e8_raizes_limpas');
  registrarVitoriaBoss(e, 'BOSS_E');
  registrarVitoriaBoss(e, 'BOSS_D');
  embarcarNoTrem(e);

  const recarregado = desserializarEstado(serializarEstado(e));
  assert.equal(recarregado.teleportes.E8.descoberto, true);
  assert.equal(recarregado.teleportes.E8.ativo, true);
  assert.equal(recarregado.teleportes.D9.descoberto, true);
  assert.equal(recarregado.teleportes.D9.ativo, false);
  assert.equal(recarregado.teleportes.REINO.ativo, true);
  assert.equal(recarregado.tremLiberado, true);
  assert.equal(recarregado.viagemTremConcluida, true);
  assert.equal(recarregado.quests.q_primeira_partida, 'concluida');
});

test('Sanitizador (N275/N276/N355/N261/N264): blocos corrompidos do idle voltam a um formato válido', () => {
  // N275 — codex.especies string vira mapa vazio; entradas válidas são preservadas
  assert.deepEqual(
    sanitizarIdleProgressao({ codex: { especies: 'corrompido' } }).codex,
    { especies: {}, areasVisitadas: {}, bosses: {}, itens: {} },
  );
  const cx = sanitizarIdleProgressao({
    codex: {
      especies: { Brasinha: { visto: true, abates: '3', capturas: 1, obtido: true }, Fantasma: 'lixo' },
      areasVisitadas: { C0: true },
    },
  }).codex;
  assert.deepEqual(cx.especies.Brasinha, { visto: true, abates: 3, capturas: 1, obtido: true });
  assert.equal('Fantasma' in cx.especies, false);
  assert.deepEqual(cx.areasVisitadas, { C0: true });

  // N276 — jogador não-objeto vira container válido; jogador válido é preservado
  for (const ruim of ['corrompido', 42, ['x'], null]) {
    const j = sanitizarIdleProgressao({ jogador: ruim }).jogador;
    assert.equal(typeof j, 'object');
    assert.deepEqual(j.atributos, { for: 0, vit: 0, men: 0, vin: 0, sor: 0 });
  }
  assert.equal(
    sanitizarIdleProgressao({ jogador: { xp: 5, hp: 80, atributos: { for: 1, vit: 0, men: 0, vin: 0, sor: 0 } } }).jogador.xp,
    5,
  );

  // N355 — banco string vira []; membros não-objeto são descartados
  assert.deepEqual(sanitizarIdleProgressao({ banco: 'corrompido' }).banco, []);
  assert.deepEqual(
    sanitizarIdleProgressao({ banco: [{ uid: 'a', especie: 'X' }, null, 'str', 42] }).banco,
    [{ uid: 'a', especie: 'X' }],
  );

  // N261 — derrotasPagas corrompido vira { ids: {}, ordem: [] }; válido é preservado
  assert.deepEqual(
    sanitizarIdleProgressao({ derrotasPagas: { ids: 'corrompido', ordem: 'x' } }).derrotasPagas,
    { ids: {}, ordem: [] },
  );
  assert.deepEqual(
    sanitizarIdleProgressao({ derrotasPagas: { ids: { a: true, b: 1, c: 0 }, ordem: ['a', 5, 'b'] } }).derrotasPagas,
    { ids: { a: true, b: true }, ordem: ['a', 'b'] },
  );

  // N264 — ultimoTickMs corrompido vira 0; válido passa (floor + piso 0); ausente continua ausente
  assert.equal(sanitizarIdleProgressao({ ultimoTickMs: 'corrompido' }).ultimoTickMs, 0);
  assert.equal(sanitizarIdleProgressao({ ultimoTickMs: '123' }).ultimoTickMs, 123);
  assert.equal(sanitizarIdleProgressao({ ultimoTickMs: -5 }).ultimoTickMs, 0);
  assert.equal(sanitizarIdleProgressao({ ultimoTickMs: 123.9 }).ultimoTickMs, 123);
  assert.equal('ultimoTickMs' in sanitizarIdleProgressao({}), false);
});

test('Save/Load com idle corrompido (N275/N276/N355/N261/N264): desserializar normaliza antes do boot', () => {
  const rec = desserializarEstado(JSON.stringify({
    idle: {
      codex: { especies: 'corrompido' },
      jogador: 'corrompido',
      banco: 'corrompido',
      derrotasPagas: { ids: 'corrompido', ordem: [] },
      ultimoTickMs: 'corrompido',
    },
  }));
  assert.deepEqual(rec.idle.codex.especies, {});
  assert.equal(typeof rec.idle.jogador, 'object');
  assert.deepEqual(rec.idle.jogador.atributos, { for: 0, vit: 0, men: 0, vin: 0, sor: 0 });
  assert.deepEqual(rec.idle.banco, []);
  assert.deepEqual(rec.idle.derrotasPagas, { ids: {}, ordem: [] });
  assert.equal(rec.idle.ultimoTickMs, 0);
});

test('N464: mapa bool do sanitizador só aceita true ou 1 legado (truthy corrompido não marca pago)', () => {
  const cm = sanitizarIdleProgressao({
    campanhaMini: {
      primeiraVitoriaPagas: { '1-1': 'x', '1-2': {}, '1-3': true, '1-4': 1 },
      bausFasePagos: { '1-1': 'sim', '1-2': true },
      batalhasPagas: { b1: 'x', b2: true },
    },
  }).campanhaMini;
  assert.deepEqual(cm.primeiraVitoriaPagas, { '1-3': true, '1-4': true });
  assert.deepEqual(cm.bausFasePagos, { '1-2': true });
  assert.deepEqual(cm.batalhasPagas, { b2: true });
});

test('N466: vencida truthy corrompida não marca fase da Mini como vencida nem conclui o capítulo', () => {
  const cm = sanitizarIdleProgressao({
    campanhaMini: {
      fases: {
        '1-10': { vencida: 'x', estrelas: 0, concluidas: 0 },
        '1-2': { vencida: 1, estrelas: 0, concluidas: 0 },
      },
    },
  }).campanhaMini;
  assert.equal(cm.fases['1-10'].vencida, false);
  assert.equal(cm.fases['1-2'].vencida, false);
  assert.equal(cm.capitulosConcluidos['1'], undefined);

  // Controle: vencida booleana de verdade continua vencida e conclui o capítulo.
  const ok = sanitizarIdleProgressao({
    campanhaMini: { fases: { '1-10': { vencida: true, estrelas: 3, concluidas: 1 } } },
  }).campanhaMini;
  assert.equal(ok.fases['1-10'].vencida, true);
  assert.equal(ok.capitulosConcluidos['1'], true);
});
