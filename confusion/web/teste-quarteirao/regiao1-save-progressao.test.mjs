import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import {
  concluirFaseCampanhaMini,
  coletarBauFase,
  coletarBauCapitulo,
  energiaDe,
} from './regiao1-campanha-mini-regras.js';
import { iniciarParalela, avancarEtapaParalela, coletarMarco } from './regiao1-missoes-regras.js';
import {
  concluirAndarTorreElemental,
  concluirAndarTorreUnica,
  iniciarAndarTorreUnica,
} from './regiao1-torres-regras.js';
import { concluirCalaboucoNivel } from './regiao1-calaboucos-regras.js';
import {
  comprarEspacoBolsaReliquias,
  concederReliquia,
  reforcarReliquia,
  equiparReliquia,
  salvarPredefinicaoReliquias,
  criarArmaUnica,
  reforcarArmaUnica,
  equiparArmaUnica,
} from './regiao1-reliquias-regras.js';
import {
  adicionarEssencia,
  adicionarFragmentoSonho,
  evoluirFormaPorFragmentos,
} from './regiao1-regras-sonho.js';
import { validateSave, MAX_SAVE_BYTES } from '../../../api/_lib/confusion-save-lib.js';

test('Save antigo preserva tudo, inicializa os 8 blocos novos e rejeita dados malformados na whitelist', () => {
  const legado = criarEstadoInicial();
  legado.recompensas = { gold: 1234, diamantes: 567, xp: 890 };
  legado.bossesDerrotados = { BOSS_E: true, BOSS_D: true };
  legado.idle = {
    jogador: { xp: 890, hp: 100, sanidade: 95, capturasTotais: 4, atributos: { for: 2, vit: 1, men: 0, vin: 3, sor: 0 } },
    equipe: [
      { uid: 'ini0', especie: 'Noctarn', nivel: 15, xp: 1200, tier: 4, estrelas: 4 },
      { uid: 'u_ban', especie: 'Noctarn', nivel: 10, xp: 400, tier: 4, star: 2, origem: 'banner', fonteBanner: 'sombra' },
    ],
    formacao: ['ini0', 'u_ban', null, null],
    mochila: {
      esferas: { comum: 3 },
      reliquiasPossuidas: ['rel_lamina_sombra'],
      ovos: [{ especie: 'Ignavor', forma: 'natural' }],
    },
    montaria: null,
    // Simula lixo injetado em campos novos
    energia: ['lixo'],
    torres: 'invalido',
  };

  const carregado = desserializarEstado(serializarEstado(legado));
  assert.equal(carregado.idle.energia, undefined);
  assert.equal(carregado.idle.torres, undefined);

  const idle = garantirEstadoIdle(carregado, 100_000_000);
  // Campos legados preservados
  assert.equal(carregado.recompensas.gold, 1234);
  assert.equal(idle.equipe[0].especie, 'Penumbrio');
  assert.equal(idle.equipe[1].especie, 'Noctarn');
  assert.equal(idle.mochila.esferas.comum, 3);
  assert.equal(idle.montaria, null);

  // Todos os blocos novos presentes na lista branca e prontos
  for (const bloco of ['campanhaMini', 'missoes', 'energia', 'torres', 'calaboucos', 'reliquias', 'armasUnicas', 'essencias']) {
    assert.ok(idle[bloco] && typeof idle[bloco] === 'object', `Bloco ausente após migração: ${bloco}`);
  }
});

test('Save lotado (200 relíquias +15, 12 caps, 36 paralelas, torres, calabouços, armas únicas) passa em /api/confusion-save e mantém idempotência após reload', async () => {
  const t0 = 86_400_000 * 200;
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, t0);
  s.recompensas = { gold: 5_000_000, diamantes: 10_000, xp: 50_000 };
  s.idle.equipe = [
    { uid: 'f100', especie: 'Brasinha', nivel: 100, xp: 200_000, tier: 4, estrelas: 6 },
    { uid: 'w100', especie: 'Gotalume', nivel: 100, xp: 200_000, tier: 4, estrelas: 6 },
  ];
  s.idle.formacao = ['f100', 'w100', null, null];
  s.idle.reliquias.poReforco = 100_000;

  // 1) Enche os 12 capítulos 3★ na Campanha Mini + recolhe fase 1-1 / baús
  const vitoria3 = { fim: 'vitoria', todosVivos: true, classes: { guerreiro: 1, tanque: 1, mago: 1, assassino: 1, suporte: 1 }, elementos: { planta: 2, fogo: 2, eletrico: 2, voador: 2, aco: 2, agua: 2, pedra: 2, luz: 2 }, supremasUsadas: 2 };
  for (let c = 1; c <= 12; c++) {
    for (let f = 1; f <= 10; f++) {
      s.idle.campanhaMini.fases[`${c}-${f}`] = { vencida: true, estrelas: 3, concluidas: 1 };
    }
    s.idle.campanhaMini.capitulosConcluidos[c] = true;
    s.idle.campanhaMini.primeiraVitoriaPagas[`${c}-10`] = true;
  }
  const rCap = concluirFaseCampanhaMini(s, '1-1', vitoria3, { batalhaId: 'save_cm_1', agoraMs: t0 });
  assert.equal(rCap.ok, true);
  assert.equal(coletarBauFase(s, '1-1').ok, true);
  assert.equal(coletarBauCapitulo(s, 1, 10).ok, true);

  // 2) Missão secundária: diálogo opcional, duas vitórias e resgate.
  const { concluirBatalhaParalela, resgatarPremioParalela } = await import('./regiao1-missoes-regras.js');
  assert.equal(iniciarParalela(s, 'par_1_1').etapaAtual.id, 'b1');
  assert.equal(concluirBatalhaParalela(s, 'par_1_1', 'b1', { fim: 'vitoria' }).ok, true);
  assert.equal(concluirBatalhaParalela(s, 'par_1_1', 'b2', { fim: 'vitoria' }).premioPronto, true);
  assert.equal(resgatarPremioParalela(s, 'par_1_1').ok, true);
  assert.equal(coletarMarco(s, 'marco_cap_1').ok, true);

  // 3) Torre Elemental + Torre Única + Calabouço
  assert.equal(concluirAndarTorreElemental(s, 'chama', 1, { venceu: true }, { batalhaId: 'save_te_1', agoraMs: t0 }).ok, true);
  assert.ok(iniciarAndarTorreUnica(s, 'ascensao', 1, { batalhaId: 'save_tu_1', agoraMs: t0 }).ok);
  assert.equal(concluirAndarTorreUnica(s, 'ascensao', 1, { venceu: true }, { batalhaId: 'save_tu_1', agoraMs: t0 }).ok, true);
  assert.equal(concluirCalaboucoNivel(s, 'forja-rubra', 1, { venceu: true, todosVivos: true }, { batalhaId: 'save_cal_1', agoraMs: t0 }).ok, true);

  // 4) Evolução 1→2 com Essências e operacaoId
  adicionarFragmentoSonho(s, 'fogo', 10);
  adicionarEssencia(s, 'fogo', 'menor', 20);
  adicionarEssencia(s, 'fogo', 'media', 5);
  assert.equal(evoluirFormaPorFragmentos(s, 0, { operacaoId: 'save_evo_1' }).ok, true);

  // 5) Arma única +5 + 200 relíquias (4 equipadas lendárias +15 + predefinição)
  s.idle.armasUnicas.fragmentos.ignavor = 50;
  assert.equal(criarArmaUnica(s, 'Ignavor').ok, true);
  for (let i = 0; i < 5; i++) assert.equal(reforcarArmaUnica(s, 'Ignavor').ok, true);
  assert.equal(equiparArmaUnica(s, 'f100').ok, true);

  for (const parte of ['coroa', 'amuleto', 'anel', 'talisma']) {
    const rel = concederReliquia(s, { parte, elemento: 'fogo', raridade: 'lendaria', conjunto: 'furia' }).reliquia;
    for (let i = 0; i < 15; i++) reforcarReliquia(s, rel.id);
    assert.equal(equiparReliquia(s, 'f100', rel.id).ok, true);
  }
  salvarPredefinicaoReliquias(s, 'f100', 'pve');

  while (s.idle.reliquias.bolsa.length < 200) {
    assert.equal(concederReliquia(s, { parte: 'anel', elemento: 'agua', raridade: 'lendaria', conjunto: 'impeto' }).ok, true);
  }

  // Serializa, recarrega pela whitelist e valida payload da nuvem (/api/confusion-save)
  const json = serializarEstado(s);
  const bytes = Buffer.byteLength(json);
  assert.ok(bytes < MAX_SAVE_BYTES / 2, `Save grande demais (${bytes} bytes)`);

  const rec = desserializarEstado(json);
  garantirEstadoIdle(rec, t0 + 600_000);
  const nuvem = validateSave({ game: 'confusion-waves', regiao1: JSON.parse(serializarEstado(rec)), conta: rec.conta });
  assert.equal(nuvem.ok, true, `Falha em validateSave: ${nuvem.error}`);

  // Preservação pós-reload
  assert.equal(rec.idle.reliquias.bolsa.length, 200);
  assert.equal(rec.idle.reliquias.equipadas.f100.anel.startsWith('rel_'), true);
  assert.equal(rec.idle.reliquias.predefinicoes.f100.pve.coroa, rec.idle.reliquias.equipadas.f100.coroa);
  assert.equal(rec.idle.armasUnicas.possuidas.ignavor.reforco, 5);
  assert.equal(rec.idle.missoes.paralelasConcluidas.par_1_1, true);
  assert.equal(rec.idle.torres.elementais.chama.maiorAndar, 1);
  assert.equal(rec.idle.calaboucos.todosVivos['forja-rubra:1'], true);
  assert.ok(energiaDe(rec, t0 + 600_000).atual >= 0);

  // Idempotência estrita após recarregar
  assert.equal(concluirFaseCampanhaMini(rec, '1-1', vitoria3, { batalhaId: 'save_cm_1' }).jaPago, true);
  assert.equal(coletarBauFase(rec, '1-1').ok, false);
  assert.equal(coletarBauCapitulo(rec, 1, 10).ok, false);
  assert.equal(avancarEtapaParalela(rec, 'par_1_1', { fim: 'vitoria' }).jaConcluida, true);
  assert.equal(coletarMarco(rec, 'marco_cap_1').jaColetado, true);
  assert.equal(concluirAndarTorreElemental(rec, 'chama', 1, { venceu: true }, { batalhaId: 'save_te_1' }).jaPago, true);
  // A repetição só pode começar com as 5 vagas mínimas livres.
  rec.idle.reliquias.bolsa.length = rec.idle.reliquias.capacidade - 5;
  assert.equal(iniciarAndarTorreUnica(rec, 'ascensao', 1, { agoraMs: t0 + 600_000, batalhaId: 'tu_retry' }).limiteDiario, true);
  assert.equal(concluirCalaboucoNivel(rec, 'forja-rubra', 1, { venceu: true }, { batalhaId: 'save_cal_1' }).jaPago, true);
  assert.equal(evoluirFormaPorFragmentos(rec, 0, { operacaoId: 'save_evo_1' }).jaAplicado, true);
});

test('Convidado -> criar conta -> recarregar -> trocar de aparelho preserva 100% do save e bônus único 20.000💎 + 10d VIP', async () => {
  const { prepararInicialLocal, decidirEntradaConta, prepararContaNova, vipAtivo } = await import('./regiao1-conta.js');
  const t0 = 90_000_000;
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, t0);

  // 1) Convidado escolhe inicial e já recebe o bônus único de 20.000💎 + 10d VIP (para todos)
  prepararInicialLocal(s, 'Gotalume', t0);
  assert.equal(s.conta.uid, null);
  assert.equal(s.conta.inicial, 'Gotalume');
  assert.equal(s.recompensas.diamantes, 20000);

  s.recompensas.gold += 850;
  s.recompensas.diamantes += 120;
  s.idle.equipe[0].nivel = 18;
  s.idle.equipe[0].xp = 2100;
  const rel = concederReliquia(s, { parte: 'coroa', elemento: 'agua', raridade: 'rara', conjunto: 'impeto', rng: () => 0 }).reliquia;
  equiparReliquia(s, s.idle.equipe[0].uid, rel.id);
  const v3 = { fim: 'vitoria', todosVivos: true, classes: { mago: 1 }, elementos: { agua: 2 }, supremasUsadas: 1 };
  concluirFaseCampanhaMini(s, '1-1', v3, { batalhaId: 'conv_1_1', agoraMs: t0 + 10_000 });
  s.idle.ultimoTickMs = t0 + 60_000;

  // Recarrega localmente ainda como convidado
  const aposReloadConvidado = desserializarEstado(serializarEstado(s));
  assert.equal(aposReloadConvidado.conta.inicial, 'Gotalume');
  assert.equal(aposReloadConvidado.idle.equipe[0].nivel, 18);

  // 2) Convidado cria conta real: preserva TODO o progresso + paga 20.000💎 e 10d VIP uma única vez
  const decCriar = decidirEntradaConta({ remoto: null, local: aposReloadConvidado, userId: 'uid_conv_1' });
  assert.equal(decCriar.acao, 'preparar');
  assert.equal(decCriar.novo, true);
  assert.equal(decCriar.resetarLocal, false);

  prepararContaNova(aposReloadConvidado, { userId: 'uid_conv_1', inicial: 'Gotalume', agora: t0 + 120_000, novo: decCriar.novo });
  assert.equal(aposReloadConvidado.conta.uid, 'uid_conv_1');
  assert.equal(aposReloadConvidado.conta.inicial, 'Gotalume');
  assert.equal(aposReloadConvidado.idle.equipe[0].especie, 'Gotalume');
  assert.equal(aposReloadConvidado.idle.equipe[0].nivel, 18);
  assert.equal(aposReloadConvidado.idle.reliquias.equipadas[aposReloadConvidado.idle.equipe[0].uid].coroa, rel.id);
  assert.equal(aposReloadConvidado.idle.campanhaMini.fases['1-1'].vencida, true);
  assert.equal(aposReloadConvidado.recompensas.gold, 1850); // 850 + 1000 da 1-1 (ouro progressivo, #374)
  assert.equal(aposReloadConvidado.recompensas.diamantes, 20130); // 120 + 10 (fase 1-1) + 20.000 bônus
  assert.equal(vipAtivo(aposReloadConvidado, t0 + 120_000), true);

  // 3) Envia para nuvem (validateSave) -> recarrega no mesmo aparelho ('liberar') -> entra num 2º aparelho ('usar-remoto')
  const payload = { game: 'confusion-waves', regiao1: JSON.parse(serializarEstado(aposReloadConvidado)), conta: aposReloadConvidado.conta };
  assert.equal(validateSave(payload).ok, true);

  const decReloadConta = decidirEntradaConta({ remoto: payload, local: aposReloadConvidado, userId: 'uid_conv_1' });
  assert.equal(decReloadConta.acao, 'liberar');
  assert.equal(decReloadConta.novo, false);

  const outroAparelhoVazio = criarEstadoInicial();
  garantirEstadoIdle(outroAparelhoVazio, t0 + 300_000);
  const decOutroAparelho = decidirEntradaConta({ remoto: payload, local: outroAparelhoVazio, userId: 'uid_conv_1' });
  assert.equal(decOutroAparelho.acao, 'usar-remoto');
  assert.equal(decOutroAparelho.novo, false);

  const restaurado = desserializarEstado(JSON.stringify(payload.regiao1));
  assert.equal(restaurado.conta.uid, 'uid_conv_1');
  assert.equal(restaurado.recompensas.diamantes, 20130);
  assert.equal(restaurado.idle.equipe[0].nivel, 18);
  assert.equal(restaurado.idle.campanhaMini.fases['1-1'].vencida, true);
});

test('Login de conta antiga preserva o Penumbrio ativo e o Solinho no banco, com todos os dados do save', async () => {
  const { prepararContaNova, INICIAIS } = await import('./regiao1-conta.js');
  for (const { especie, escolha, formaFase, ativa } of [
    { especie: 'Penumbrio', escolha: 'Penumbrio', formaFase: 1, ativa: true },
    { especie: 'Solarin', escolha: 'Solinho', formaFase: 2, ativa: false },
  ]) {
    const s = criarEstadoInicial();
    garantirEstadoIdle(s);
    s.conta = { uid: 'conta-antiga', inicial: escolha };
    const membro = { ...s.idle.equipe[0], especie, uid: 'legado-99', formaFase, nivel: 21, xp: 4587 };
    s.idle.equipe = [{ ...membro, especie: 'Brasinha', uid: 'aliado-1', inicial: false, origem: 'banner' }, membro];
    s.idle.formacao = ['aliado-1', null, membro.uid, null];
    const reliquia = concederReliquia(s, { parte: 'coroa', elemento: ativa ? 'trevas' : 'luz', raridade: 'rara', conjunto: 'impeto' }).reliquia;
    assert.equal(equiparReliquia(s, membro.uid, reliquia.id).ok, true);
    if (!ativa) s.idle.formacao[2] = null;
    const equipe = structuredClone(s.idle.equipe);
    const formacao = [...s.idle.formacao];
    prepararContaNova(s, { userId: 'conta-antiga', inicial: escolha, agora: 123_456, novo: true });
    assert.equal(s.conta.inicial, escolha);
    assert.equal(s.conta.uid, 'conta-antiga');
    assert.deepEqual(s.idle.equipe, equipe);
    assert.deepEqual(s.idle.formacao, formacao);
    assert.equal(s.idle.reliquias.equipadas[membro.uid].coroa, reliquia.id);
    prepararContaNova(s, { userId: 'conta-antiga', inicial: escolha, agora: 456_789, novo: false });
    assert.equal(s.recompensas.diamantes, 20000);
  }
  assert.deepEqual(INICIAIS.map((m) => m.especie), ['Brasinha', 'Gotalume', 'Sementil']);
});

test('Nome legado sem membro persistido não concede Penumbrio nem Solinho', async () => {
  const { prepararContaNova } = await import('./regiao1-conta.js');
  for (const inicial of ['Penumbrio', 'Solinho']) {
    const nova = criarEstadoInicial();
    garantirEstadoIdle(nova);
    prepararContaNova(nova, { userId: 'conta-nova', inicial, novo: true });
    assert.deepEqual(nova.idle.equipe.map((m) => m.especie), ['Brasinha']);

    const antigaSemMembro = criarEstadoInicial();
    antigaSemMembro.conta = { uid: 'conta-antiga', inicial };
    antigaSemMembro.idle = { equipe: [] };
    garantirEstadoIdle(antigaSemMembro);
    assert.deepEqual(antigaSemMembro.idle.equipe, []);
    prepararContaNova(antigaSemMembro, { userId: 'conta-antiga', inicial, novo: true });
    assert.deepEqual(antigaSemMembro.idle.equipe.map((m) => m.especie), ['Brasinha']);
  }
});

test('novo teste local só na Lab e nunca carrega o parâmetro legado de reset ao voltar', async () => {
  const { modoTesteLocalRegiao1 } = await import('./regiao1-conta.js');
  const caminho = '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
  const normal = modoTesteLocalRegiao1('https://dioh-cpu.github.io' + caminho + '?mapa=E8&novosave=1');
  assert.equal(normal.lab, true);
  assert.equal(normal.ativo, false);
  assert.equal(new URL(normal.partidaTeste).search, '?mapa=C0&testeLocal=1');
  const teste = modoTesteLocalRegiao1(normal.partidaTeste);
  assert.equal(teste.ativo, true);
  assert.equal(new URL(teste.partidaPrincipal).search, '?mapa=C0');
  assert.equal(modoTesteLocalRegiao1('https://cwdp-lake.vercel.app/jogar?testeLocal=1').ativo, false);
  assert.equal(modoTesteLocalRegiao1('https://dioh-cpu.github.io.example.invalid' + caminho + '?testeLocal=1').ativo, false);
});

test('save da partida de teste é persistente: fechar a aba não apaga nem troca de conta', async () => {
  const { CHAVE_SAVE_TESTE_LOCAL, consumirReinicioTesteLocal, migrarSaveTesteLocal } = await import('./regiao1-conta.js');
  const memoria = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
  const sessao = memoria(), persistente = memoria();
  // Formato antigo: save só na sessão. A migração promove sem apagar a sessão.
  sessao.setItem(CHAVE_SAVE_TESTE_LOCAL, '{"mapaAtual":"C0"}');
  sessao.setItem(CHAVE_SAVE_TESTE_LOCAL + '.backup', '{"mapaAtual":"C0","backup":1}');
  assert.equal(migrarSaveTesteLocal(sessao, persistente), true);
  assert.equal(persistente.getItem(CHAVE_SAVE_TESTE_LOCAL), '{"mapaAtual":"C0"}');
  assert.equal(persistente.getItem(CHAVE_SAVE_TESTE_LOCAL + '.backup'), '{"mapaAtual":"C0","backup":1}');
  // Persistente mais novo nunca é sobrescrito pela sessão antiga.
  persistente.setItem(CHAVE_SAVE_TESTE_LOCAL, '{"mapaAtual":"C1"}');
  assert.equal(migrarSaveTesteLocal(sessao, persistente), false);
  assert.equal(persistente.getItem(CHAVE_SAVE_TESTE_LOCAL), '{"mapaAtual":"C1"}');
  // Sem pedido explícito de recomeço, nada é apagado.
  assert.equal(consumirReinicioTesteLocal(sessao, persistente), false);
  assert.equal(persistente.getItem(CHAVE_SAVE_TESTE_LOCAL), '{"mapaAtual":"C1"}');
  // Recomeço explícito apaga só o save do teste (e consome o pedido).
  sessao.setItem('cw-reiniciar-teste-local', '1');
  assert.equal(consumirReinicioTesteLocal(sessao, persistente), true);
  assert.equal(persistente.getItem(CHAVE_SAVE_TESTE_LOCAL), null);
  assert.equal(persistente.getItem(CHAVE_SAVE_TESTE_LOCAL + '.backup'), null);
  assert.equal(sessao.getItem('cw-reiniciar-teste-local'), null);
});

test('conta em uso grava sempre no localStorage e voltar à principal é botão explícito', async () => {
  const { readFileSync } = await import('node:fs');
  const regiao1 = readFileSync(new URL('./regiao1.js', import.meta.url), 'utf8');
  const conta = readFileSync(new URL('./regiao1-conta.js', import.meta.url), 'utf8');
  assert.match(regiao1, /const guardarSave = \(\) => localStorage;/);
  assert.doesNotMatch(regiao1, /guardarSave = \(\) => partidaDeTeste \? sessionStorage/);
  assert.match(conta, /Voltar à conta principal/);
  assert.match(conta, /if \(\(a === 'novo-teste' && teste\.ativo\) \|\| a === 'nova-partida-teste'\) sessionStorage\.setItem\(CHAVE_REINICIAR_TESTE_LOCAL/);
  // Com teste salvo, a principal oferece retomar E começar um teste novo (com confirmação).
  assert.match(conta, /Continuar partida de teste salva<\/button><button class="btn-sec" data-acao="nova-partida-teste">Nova partida de teste/);
  assert.match(conta, /a === 'nova-partida-teste' && !confirm\(/);
  assert.match(conta, /location\.pathname \+ location\.search/);
});

test('N342: despesa real de reforço, inclusive zero, sobrevive ao save e não muda fallback legado', async () => {
  const { ouroInvestidoReforcoReliquia } = await import('./regiao1-reliquias-regras.js');
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.reliquias = { bolsa: [
    { id: 'r1', raridade: 'comum', reforco: 1, ouroReforcoPago: 42 },
    { id: 'r2', raridade: 'comum', reforco: 1, ouroReforcoPago: 0 },
    { id: 'r3', raridade: 'comum', reforco: 1 },
    { id: 'r4', raridade: 'comum', reforco: 1, ouroReforcoPago: '42' },
  ] };
  const rec = desserializarEstado(serializarEstado(s));
  assert.deepEqual(rec.idle.reliquias.bolsa.map(x => x.ouroReforcoPago), [42, 0, undefined, undefined]);
  assert.deepEqual(rec.idle.reliquias.bolsa.map(ouroInvestidoReforcoReliquia), [42, 0, 500, 500]);
});

test('N284: save carregado com configurações ausentes ou inválidas recupera campos básicos utilizáveis', () => {
  for (const config of [undefined, 'indisponível', []]) {
    const s = criarEstadoInicial();
    garantirEstadoIdle(s).config = config;
    const cfg = garantirEstadoIdle(desserializarEstado(serializarEstado(s))).config;
    assert.equal(cfg.idioma, 'pt');
    assert.equal(cfg.hudEscala, 100);
    assert.equal(cfg.fpsLimite, 60);
    assert.equal(cfg.tutorialConcluido, false);
  }
});

test('N295: flags só são ativadas por booleano verdadeiro, com preferências válidas mantidas', () => {
  const s = criarEstadoInicial();
  const idle = garantirEstadoIdle(s);
  idle.config = { ...idle.config, idioma: 'en', hudEscala: 110, fpsLimite: 30, mostrarDano: false, hudClean: 'false', economiaEnergia: 'false', tutorialConcluido: true };
  const cfg = garantirEstadoIdle(desserializarEstado(serializarEstado(s))).config;
  assert.equal(cfg.hudClean, false);
  assert.equal(cfg.economiaEnergia, false);
  assert.equal(cfg.tutorialConcluido, true);
  assert.equal(cfg.mostrarDano, false);
  assert.equal(cfg.idioma, 'en');
  assert.equal(cfg.hudEscala, 110);
  assert.equal(cfg.fpsLimite, 30);
});

test('reload preserva relíquias equipadas e presets de um Banco válido além dos limites legados', () => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s);
  s.recompensas.gold = 10_000;
  assert.equal(comprarEspacoBolsaReliquias(s).capacidade, 205);
  s.idle.banco = Array.from({ length: 201 }, (_, i) => ({
    uid: `banco_${i + 1}`, especie: 'Sementil', elemento: 'planta', nivel: 1, estrelas: 1,
  }));
  for (const { uid } of s.idle.banco) {
    const r = concederReliquia(s, { parte: 'coroa', elemento: 'planta', rng: () => 0.1 });
    assert.equal(r.ok, true);
    assert.equal(equiparReliquia(s, uid, r.reliquia.id).ok, true);
    assert.equal(salvarPredefinicaoReliquias(s, uid).ok, true);
  }
  const texto = serializarEstado(s);
  assert.ok(Buffer.byteLength(texto) < MAX_SAVE_BYTES);
  const rec = desserializarEstado(texto);
  assert.equal(rec.idle.reliquias.bolsa.length, 201);
  assert.equal(rec.idle.reliquias.capacidade, 205);
  assert.deepEqual(rec.idle.reliquias.equipadas, s.idle.reliquias.equipadas);
  assert.deepEqual(rec.idle.reliquias.predefinicoes, s.idle.reliquias.predefinicoes);
  assert.deepEqual(desserializarEstado(serializarEstado(rec)).idle.reliquias, rec.idle.reliquias);
});
