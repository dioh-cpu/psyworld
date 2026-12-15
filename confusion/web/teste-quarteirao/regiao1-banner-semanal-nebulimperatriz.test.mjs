import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEBULIMPERATRIZ,
  TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ,
  SET_ZENITH_FAIRY_QUEEN,
} from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import {
  sortearBannerSemanalNebulimperatriz,
  sortearLinhaBannerSemanal,
  invocarSemanalNebulimperatriz,
  concederPremioBannerSemanal,
  garantiaSemanalNebulimperatriz,
  resumoBannerSemanalNebulimperatriz,
} from './regiao1-banner-semanal-nebulimperatriz-regras.js';
import { cartasDoReciboSemanal, renderPalcoSemanalNebulimperatriz, renderVitrineSemanal } from './regiao1-banner-semanal-nebulimperatriz-ui.js';
import { comprarPacoteBanner, saldoTicketsBanner, poolBanner } from './regiao1-exp-regras.js';
import { pagarDiamantesCodex, DIAMANTES_CODEX_POR_TIER } from './regiao1-codex-bonus.js';
import { confirmarTierCodex } from './regiao1-codex-base.js';
import { TIER_MAX, tierDe, bonusTier, fragmentosMiticosDe } from './regiao1-progressao.js';
import { CONJUNTOS_RELIQUIAS, concederReliquia, equiparReliquia, conjuntosAtivosDoOnirico } from './regiao1-reliquias-regras.js';
import { criarUnidade, criarBatalha } from './regiao1-estrategia-regras.js';
import { estadoSupremaMini } from './regiao1-mini-suprema.js';

const novo = () => ({ idle: {}, recompensas: { diamantes: 10000, gold: 0 } });
const rngFixo = (v) => () => v;
const linha = (id) => TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.find((l) => l.id === id);

test('tabela do banner semanal soma exatamente 100% em 23 linhas', () => {
  assert.equal(TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.length, 23);
  const soma = TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.reduce((a, l) => a + l.pct, 0);
  assert.ok(Math.abs(soma - 100) < 1e-9, `soma ${soma}`);
});

test('Ovo Shiny da Nebulimperatriz é 0,10% absoluto e os 0,27 p.p. restantes vão para o ovo normal', () => {
  const observado = {};
  for (let i = 0; i < 10_000; i++) {
    const { id } = sortearLinhaBannerSemanal(rngFixo((i + .5) / 10_000));
    observado[id] = (observado[id] || 0) + 1;
  }
  assert.deepEqual(observado, {
    destaque: 100, reliquia_epica: 614, set_exclusivo: 200, arma_exclusiva: 37,
    tickets_permanentes_10: 368, tickets_permanentes_5: 614, tickets_permanentes_3: 1228,
    diamantes_250: 1228, diamantes_500: 614, diamantes_2000: 123,
    ovo_aleatorio: 641, ovo_shiny: 10, tickets_semanais_5: 246, tickets_semanais_10: 123,
    ouro_100k: 1227, pocoes_grandes_10: 982, reliquia_comum_incomum: 614,
    fragmentos_miticos_t1: 295, fragmentos_miticos_t2: 246, fragmentos_miticos_t3: 196,
    fragmentos_miticos_t4: 147, fragmentos_miticos_t5: 98, fragmentos_miticos_t6: 49,
  });
});

test('prêmio semanal de ovo Shiny não sorteia espécie e coexiste com o Orbe independente', () => {
  const s = novo();
  s.idle.exp = { ticketsSemanais: 1 };
  const faixa = TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.slice(0,
    TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.indexOf(linha('ovo_shiny')))
    .reduce((a, l) => a + l.pct, 0);
  let chamadas = 0;
  const rng = () => {
    assert.equal(++chamadas, 1, 'somente o sorteio da linha usa este RNG');
    return (faixa + 0.05) / 100;
  };
  const r = invocarSemanalNebulimperatriz(s, 1, rng, 10, rngFixo(0.005));
  assert.equal(r.resultados[0].id, 'ovo_shiny');
  assert.equal(r.resultados[0].semDestaque, 1);
  assert.equal(r.orbesGanhos, 1);
  assert.equal(saldoTicketsBanner(s, 'semanal'), 0);
  assert.equal(s.idle.equipe?.length || 0, 0);
  assert.equal(s.idle.mochila.ovos.length, 1);
  assert.equal(s.idle.mochila.ovos[0].especie, NEBULIMPERATRIZ);
  assert.equal(s.idle.mochila.ovos[0].tier, 6);
  assert.equal(s.idle.mochila.ovos[0].shiny, true);
});

test('pity: 199 sem destaque → a 200ª é destaque garantido e o contador zera', () => {
  const s = novo();
  // roll 50 nunca cai no destaque (1%) nem em prémio de espécie.
  for (let i = 0; i < 199; i++) {
    const r = sortearBannerSemanalNebulimperatriz(s, rngFixo(0.5));
    assert.notEqual(r.id, 'destaque');
  }
  assert.equal(garantiaSemanalNebulimperatriz(s).semDestaque, 199);
  const r200 = sortearBannerSemanalNebulimperatriz(s, rngFixo(0.5));
  assert.equal(r200.id, 'destaque');
  assert.equal(r200.garantido, true);
  assert.equal(garantiaSemanalNebulimperatriz(s).semDestaque, 0);
  assert.equal(garantiaSemanalNebulimperatriz(s).total, 200);
});

test('pity não depende de semana: o estado só tem contadores, nunca data', () => {
  const g = garantiaSemanalNebulimperatriz(novo());
  assert.deepEqual(Object.keys(g).sort(), ['semDestaque', 'total']);
});

test('destaque concede a F5 T6 com classe suporte e paga 250💎 do Códex só na primeira vez', () => {
  const s = novo();
  const r1 = sortearBannerSemanalNebulimperatriz(s, rngFixo(0.005)); // roll 0,5 < 1 → destaque
  assert.equal(r1.id, 'destaque');
  assert.equal(r1.especie, NEBULIMPERATRIZ);
  const m = s.idle.equipe[0];
  assert.equal(m.tier, 6);
  assert.equal(m.raridade, 6);
  assert.equal(m.classe, 'suporte');
  assert.equal(m.elemento, 'fada');
  assert.equal(m.elementoSecundario, 'veneno');
  assert.equal(m.cadencia, 'semanal');
  assert.equal(r1.codexDiamantes, 250);
  assert.equal(s.recompensas.diamantes, 10000 + 250);
  // Segunda F5: o membro entra, mas o Códex não paga de novo.
  const r2 = sortearBannerSemanalNebulimperatriz(s, rngFixo(0.005));
  assert.equal(r2.id, 'destaque');
  assert.equal(r2.codexDiamantes, 0);
  assert.equal(s.idle.equipe.length, 2);
  assert.equal(s.recompensas.diamantes, 10250);
});

test('cada prémio cai no sítio certo', () => {
  const s = novo();
  concederPremioBannerSemanal(s, linha('diamantes_500'), rngFixo(0.5));
  assert.equal(s.recompensas.diamantes, 10500);
  concederPremioBannerSemanal(s, linha('ouro_100k'), rngFixo(0.5));
  assert.equal(s.recompensas.gold, 100000);
  concederPremioBannerSemanal(s, linha('tickets_permanentes_5'), rngFixo(0.5));
  assert.equal(s.idle.exp.tickets, 5);
  concederPremioBannerSemanal(s, linha('tickets_semanais_10'), rngFixo(0.5));
  assert.equal(s.idle.exp.ticketsSemanais, 10);
  concederPremioBannerSemanal(s, linha('pocoes_grandes_10'), rngFixo(0.5));
  assert.equal(s.idle.hw.pocoes.pocao_xp_g, 10);
  const rel = concederPremioBannerSemanal(s, linha('reliquia_epica'), rngFixo(0.5));
  assert.equal(s.idle.reliquias.bolsa.length, 1);
  assert.equal(s.idle.reliquias.bolsa[0].raridade, 'epica');
  assert.equal(rel.id, 'reliquia_epica');
  concederPremioBannerSemanal(s, linha('set_exclusivo'), rngFixo(0.5));
  assert.equal(s.idle.reliquias.bolsa[1].conjunto, SET_ZENITH_FAIRY_QUEEN.id);
  assert.equal(s.idle.reliquias.bolsa[1].elemento, 'fada');
  // Decisão do João 2026-12-07: peça do set exclusivo é MÍTICA (era épica).
  assert.equal(s.idle.reliquias.bolsa[1].raridade, 'mitica');
  assert.equal(s.idle.reliquias.bolsa[1].secundarios.length, 10);
  concederPremioBannerSemanal(s, linha('arma_exclusiva'), rngFixo(0.5));
  assert.equal(s.idle.armasUnicas.fragmentos.nebulimperatriz, 1);
  concederPremioBannerSemanal(s, linha('fragmentos_miticos_t6'), rngFixo(0.5));
  assert.equal(fragmentosMiticosDe(s)[6], 1);
  concederPremioBannerSemanal(s, linha('fragmentos_miticos_t1'), rngFixo(0.5));
  assert.equal(fragmentosMiticosDe(s)[1], 1);
  concederPremioBannerSemanal(s, linha('reliquia_comum_incomum'), rngFixo(0.3));
  assert.equal(s.idle.reliquias.bolsa[2].raridade, 'comum');
  // Ovo aleatório: 0,1% dela, resto espécie do permanente.
  const ovoEla = concederPremioBannerSemanal(s, linha('ovo_aleatorio'), rngFixo(0.0005));
  assert.equal(s.idle.mochila.ovos[0].especie, NEBULIMPERATRIZ);
  assert.equal(ovoEla.detalhe.includes('ela no ovo'), true);
  concederPremioBannerSemanal(s, linha('ovo_aleatorio'), rngFixo(0.5));
  assert.equal(typeof s.idle.mochila.ovos[1].especie, 'string');
  assert.equal(s.idle.mochila.ovos[1].shiny, false);
  // Ovo Shiny semanal: sempre a própria Nebulimperatriz.
  concederPremioBannerSemanal(s, linha('ovo_shiny'), rngFixo(0.005));
  assert.equal(s.idle.mochila.ovos[2].especie, NEBULIMPERATRIZ);
  assert.equal(s.idle.mochila.ovos[2].shiny, true);
  concederPremioBannerSemanal(s, linha('ovo_shiny'), rngFixo(0.5));
  assert.equal(s.idle.mochila.ovos[3].shiny, true);
  assert.equal(s.idle.mochila.ovos[3].especie, NEBULIMPERATRIZ);
});

test('invocar semanal gasta tickets semanais e recusa sem saldo, sem mutação', () => {
  const s = novo();
  s.idle.exp = { ticketsSemanais: 10 };
  const r = invocarSemanalNebulimperatriz(s, 10, rngFixo(0.5));
  assert.equal(r.ok, true);
  assert.equal(r.qtd, 10);
  assert.equal(saldoTicketsBanner(s, 'semanal'), 0);
  const semSaldo = novo();
  const antes = structuredClone(semSaldo);
  assert.equal(invocarSemanalNebulimperatriz(semSaldo, 1, rngFixo(0.5)).ok, false);
  assert.deepEqual(semSaldo, antes);
});

test('ticket semanal custa 200💎 e a compra recusa saldo insuficiente sem mutação', () => {
  const s = novo();
  assert.equal(comprarPacoteBanner(s, 'semanal', 2).ticketsGanhos, 2);
  assert.equal(s.recompensas.diamantes, 10000 - 400);
  assert.equal(saldoTicketsBanner(s, 'semanal'), 2);
  const pobre = novo();
  pobre.recompensas.diamantes = 199;
  const antes = structuredClone(pobre);
  assert.equal(comprarPacoteBanner(pobre, 'semanal', 1).ok, false);
  assert.deepEqual(pobre, antes);
});

test('Códex paga por tier uma só vez por espécie (T1 30 … T6 250)', () => {
  assert.deepEqual(DIAMANTES_CODEX_POR_TIER, { 1: 30, 2: 40, 3: 50, 4: 70, 5: 100, 6: 250 });
  const s = novo();
  assert.deepEqual(pagarDiamantesCodex(s, 'Brasinha', 4), { pago: true, diamantes: 70, tier: 4 });
  assert.equal(s.recompensas.diamantes, 10070);
  assert.deepEqual(pagarDiamantesCodex(s, 'Brasinha', 4), { pago: false, diamantes: 0, motivo: 'já pago' });
  assert.equal(s.recompensas.diamantes, 10070);
});

test('tier 6 existe: TIER_MAX 6, tierDe preserva 6, bónus T6 e Códex aceitam 6', () => {
  assert.equal(TIER_MAX, 6);
  assert.equal(tierDe({ tier: 6 }), 6);
  assert.deepEqual(bonusTier(6), { hp: 1.2, atk: 1.2, def: 1.2 });
  assert.equal(confirmarTierCodex(6), 6);
  assert.equal(confirmarTierCodex(7), null);
});

test('set Zenith of the Fairy Queen: 2/2, 3/3 e 4/4 definidos, só ela equipa', () => {
  const set = CONJUNTOS_RELIQUIAS[SET_ZENITH_FAIRY_QUEEN.id];
  assert.equal(set.nome, 'Zenith of the Fairy Queen');
  assert.deepEqual(set.exclusivoPara, [NEBULIMPERATRIZ]);
  assert.equal(set.pecas2.ataque_pct, 0.5);
  assert.equal(set.pecas2.bonusCuraEscudo, 0.5);
  assert.equal(set.pecas3.supremaProntaInicio, true);
  assert.equal(set.pecas4.curaAoAtacar.chance, 0.2);
  assert.equal(set.pecas4.curaAoAtacar.multAtaque, 1.5);
  // 3 peças equipadas → conjunto ativo de 3 peças.
  const s = novo();
  s.idle.equipe = [{ uid: 'u1', especie: NEBULIMPERATRIZ, nivel: 1, tier: 6, estrelas: 1 }];
  for (const parte of ['coroa', 'amuleto', 'anel']) {
    const rel = concederReliquia(s, { parte, conjunto: SET_ZENITH_FAIRY_QUEEN.id, elemento: 'fada', raridade: 'epica', rng: rngFixo(0.5) }).reliquia;
    assert.equal(equiparReliquia(s, 'u1', rel.id).ok, true);
  }
  const ativos = conjuntosAtivosDoOnirico(s, 'u1');
  assert.equal(ativos.length, 1);
  assert.equal(ativos[0].conjunto, SET_ZENITH_FAIRY_QUEEN.id);
  assert.equal(ativos[0].pecas, 3);
  assert.equal(ativos[0].bonus.supremaProntaInicio, true);
  // Outra espécie de Fada não pode equipar o set exclusivo.
  s.idle.equipe.push({ uid: 'u2', especie: 'Silfélia', nivel: 1, tier: 1, estrelas: 1 });
  const rel2 = concederReliquia(s, { parte: 'talisma', conjunto: SET_ZENITH_FAIRY_QUEEN.id, elemento: 'fada', raridade: 'epica', rng: rngFixo(0.5) }).reliquia;
  const negado = equiparReliquia(s, 'u2', rel2.id);
  assert.equal(negado.ok, false);
  assert.equal(negado.exclusivoPara, true);
});

test('set 3/3: a Suprema já começa pronta na batalha da Mini', () => {
  const aliadoComSet = criarUnidade({
    id: 'a0', especie: NEBULIMPERATRIZ, nivel: 10, lado: 'a',
    equip: { conjuntosAtivos: [{ conjunto: SET_ZENITH_FAIRY_QUEEN.id, pecas: 3, bonus: SET_ZENITH_FAIRY_QUEEN.pecas3 }] },
  });
  const aliadoSemSet = criarUnidade({ id: 'a1', especie: NEBULIMPERATRIZ, nivel: 10, lado: 'a' });
  const inimigo = criarUnidade({ id: 'i0', especie: 'Brasinha', nivel: 1, lado: 'i' });
  const bCom = criarBatalha([aliadoComSet], [inimigo], { campanhaMini: true });
  const bSem = criarBatalha([aliadoSemSet], [inimigo], { campanhaMini: true });
  assert.equal(estadoSupremaMini(bCom.aliados[0]).liberada, true);
  assert.equal(estadoSupremaMini(bSem.aliados[0]).liberada, false);
});

test('palco semanal mostra pity, saldo e botões (sem DOM, só HTML)', () => {
  const s = novo();
  s.idle.exp = { ticketsSemanais: 3, garantiaSemanalNebulimperatriz: { semDestaque: 7, total: 12 } };
  const html = renderPalcoSemanalNebulimperatriz({ save: s });
  assert.ok(html.includes(NEBULIMPERATRIZ));
  assert.ok(html.includes('T6'));
  assert.ok(html.includes('data-invocar-semanal="1"'));
  assert.ok(html.includes('data-invocar-semanal="10"'));
  assert.ok(html.includes('data-inv-abertura-semanal="1"'));
  assert.match(html, /<b>7 \/ 200<\/b>/);
  assert.match(html, /<progress[^>]+value="7" max="200"/);
  assert.match(html, /<b>3<\/b> tickets semanais/);
  assert.match(html, /200 diamantes por ticket/);
  assert.match(html, /Chance do destaque<\/dt><dd>1%/);
  assert.match(html, /Ovo Brilhante Nebula<\/dt><dd>0,10%/);
  assert.match(html, /data-invocar-semanal="10" disabled/);
  assert.doesNotMatch(html, /data-invocar-semanal="1" disabled/);
  // NOVO 2: idle animado do jogo no palco + botão de assistir as habilidades.
  assert.match(html, /data-inv-habilidades-semanal="1"/);
  assert.match(html, /class="sem-idle"[^>]+idle-arena\.webm/);
  assert.match(html, /data-inv-chances-semanal="1"/);
  assert.doesNotMatch(html, /sem-chances-tabela/);
  const resumo = resumoBannerSemanalNebulimperatriz(s);
  assert.equal(resumo.tickets, 3);
  assert.equal(resumo.faltaParaGarantido, 193);
});

test('aba Chances do semanal lista as 23 linhas da tabela (set 2%, destaque 1%)', () => {
  const s = novo();
  s.idle.exp = { ticketsSemanais: 3, garantiaSemanalNebulimperatriz: { semDestaque: 7, total: 12 } };
  const com = renderPalcoSemanalNebulimperatriz({ save: s, mostrarChances: true });
  assert.match(com, /Peça do set Zenith of the Fairy Queen<\/td><td>2%/);
  assert.match(com, /Nebulimperatriz F5 · T6<\/td><td>1%/);
  assert.match(com, /Ovo Shiny da Nebulimperatriz<\/td><td>0,1(?:0)?%/);
  assert.match(com, /Destaque garantido na 200ª invocação sem destaque/);
  assert.equal((com.match(/<tr>/g) || []).length, 23);
  const sem = renderPalcoSemanalNebulimperatriz({ save: s, mostrarChances: false });
  assert.doesNotMatch(sem, /Peça do set Zenith of the Fairy Queen<\/td>/);
});

test('rotação semanal troca apenas o conteúdo do palco, não recria a configuração dos controles', () => {
  const base = {
    arteUrl: (arquivo) => '../../artes/' + arquivo,
    progresso: { garantia: 200, semDestaque: 10, faltaParaGarantido: 190, tickets: 20, total: 14 },
    chanceDestaque: '1',
    chanceOvoBrilhante: '0,3',
    precoTicket: 200,
  };
  const render = (destaque) => renderVitrineSemanal({ ...base, destaque });
  const a = render({ nome: 'Fada', meta: 'T6', cenario: 'mata.webp', retrato: 'fada.webp' });
  const b = render({ nome: 'Dragão', meta: 'T6', cenario: 'montanha.webp', retrato: 'dragao.webp' });
  assert.equal(a.split('<figure')[0], b.split('<figure')[0]);
  assert.match(a, /class="sem-cenario" src="\.\.\/\.\.\/artes\/mata\.webp"/);
  assert.match(a, /class="sem-retrato" src="\.\.\/\.\.\/artes\/fada\.webp" alt="Fada"/);
  assert.match(b, /class="sem-cenario" src="\.\.\/\.\.\/artes\/montanha\.webp"/);
  assert.match(b, /class="sem-retrato" src="\.\.\/\.\.\/artes\/dragao\.webp" alt="Dragão"/);
  assert.doesNotMatch(render({ nome: 'Sem arte', meta: 'T6' }), /<img/);
});

test('os ovos do Semanal mantêm tier e Shiny da concessão à Incubadora e à recarga', async () => {
  const { incubarOvo, estadoIncubadora, tierDoOvo } = await import('./regiao1-incubadora-regras.js');
  const { garantirEstadoIdle } = await import('./regiao1-idle.js');
  const { ehShiny, efeitosMutacao } = await import('./regiao1-mutacao-regras.js');
  const { normalizarUnidade } = await import('./regiao1-criacao-regras.js');
  const recarga = (s) => JSON.parse(JSON.stringify(s));
  // N255 — rng 0.5 nos casos do Permanente sorteia a entrada do pool no
  // índice floor(0.5 * len); o ovo novo carrega o tier dela (antes caía no
  // fallback 2 de tierDoOvo). A Nebulimperatriz segue T6 pela origem.
  const pool = poolBanner();
  const tierPool = pool[Math.floor(0.5 * pool.length) % pool.length].tier;
  for (const exemplo of [
    { id: 'ovo_aleatorio', rng: 0.0005, destaque: true, shiny: false },
    { id: 'ovo_shiny', rng: 0.005, destaque: true, shiny: true },
    { id: 'ovo_shiny', rng: 0.5, destaque: true, shiny: true },
    { id: 'ovo_aleatorio', rng: 0.5, destaque: false, shiny: false },
  ]) for (const legado of [false, true]) {
    let s = novo();
    concederPremioBannerSemanal(s, linha(exemplo.id), rngFixo(exemplo.rng), 10);
    const ovo = s.idle.mochila.ovos[0];
    assert.equal(ovo.especie === NEBULIMPERATRIZ, exemplo.destaque);
    const esperado = exemplo.destaque ? 6 : tierPool;
    assert.equal(ovo.tier, esperado);
    if (legado) delete ovo.tier;
    s = recarga(s);
    // N71 — ovo legado (salvo antes do carimbo de tier) agora recupera o tier
    // da espécie pela derivação de tierDoOvo; para a espécie sorteada aqui
    // (Prismaço, atual de linha dos reinos) o derivado é 3, igual ao tier do
    // pool — o ovo novo mantém o tier do pool da concessão ao nascimento.
    const esperadoAposRecarga = esperado;
    assert.equal(tierDoOvo(s.idle.mochila.ovos[0]), esperadoAposRecarga);
    assert.equal(incubarOvo(s, 0, 20, rngFixo(0.5)).naHora, true);
    s = recarga(s);
    const membro = garantirEstadoIdle(s).equipe.find((m) => m.especie === ovo.especie);
    assert.ok(membro);
    assert.equal(tierDe(membro), esperadoAposRecarga);
    assert.equal(normalizarUnidade({ ...membro }).tier, esperadoAposRecarga);
    assert.equal(ehShiny(membro), exemplo.shiny);
    assert.equal(efeitosMutacao(membro).hp, exemplo.shiny ? 0.3 : 0);
    if (exemplo.destaque) {
      assert.equal(membro.exclusivoBanner, true);
      assert.equal(membro.classe, 'suporte');
      assert.equal(membro.elemento, 'fada');
      assert.equal(membro.elementoSecundario, 'veneno');
    }
    const inc = estadoIncubadora(s);
    assert.equal(inc.chocando.length, 0);
    assert.deepEqual(inc.historico[0], {
      especie: ovo.especie, tier: esperadoAposRecarga, nivel: 1, quando: 20, brilhante: exemplo.shiny,
    });
    assert.equal(s.idle.mochila.ovos.length, 0);
    assert.equal(s.recompensas.diamantes, 10000);
  }
});

test('N165: bolsa sem vaga recusa a invocação antes de debitar o ticket', () => {
  const cheia = (livres) => {
        const s = novo();
        s.idle.exp = { ticketsSemanais: 10 };
        s.idle.reliquias = { capacidade: 200, bolsa: Array.from({ length: 200 - livres }, (_, i) => ({ id: i })) };
        return s;
        };
        // rng 0.02 cairia em reliquia_epica: antes, ticket debitado e prêmio perdido.
        const s1 = cheia(0);
        const r1 = invocarSemanalNebulimperatriz(s1, 1, rngFixo(0.02));
        assert.equal(r1.ok, false);
        assert.equal(r1.lotada, true);
        assert.match(r1.motivo, /Bolsa de Relíquias sem espaço/);
        assert.equal(s1.idle.exp.ticketsSemanais, 10, 'ticket não pode ser debitado');
        assert.equal(s1.idle.reliquias.bolsa.length, 200);
        // ×10 com só 9 vagas também recusa sem debitar; com 10 vagas invoca.
        const s9 = cheia(9);
        assert.equal(invocarSemanalNebulimperatriz(s9, 10, rngFixo(0.02)).ok, false);
        assert.equal(s9.idle.exp.ticketsSemanais, 10);
        const s10 = cheia(10);
        const r10 = invocarSemanalNebulimperatriz(s10, 10, rngFixo(0.02));
        assert.equal(r10.ok, true);
      assert.ok(r10.resultados.every((r) => !/prémio perdido/.test(r.detalhe)));
});

test('carta do Ovo Shiny entra na revelação marcada como brilhante', () => {
  const [ovoShiny, ovoNormal] = cartasDoReciboSemanal([
    { id: 'ovo_shiny', titulo: linha('ovo_shiny').titulo },
    { id: 'ovo_aleatorio', titulo: linha('ovo_aleatorio').titulo },
  ]);
  assert.equal(ovoShiny.shiny, true);
  assert.equal(ovoShiny.especie, NEBULIMPERATRIZ);
  assert.equal(ovoShiny.item, true);
  assert.equal(ovoNormal.shiny, undefined);
  assert.equal(ovoNormal.especie, undefined);
});
