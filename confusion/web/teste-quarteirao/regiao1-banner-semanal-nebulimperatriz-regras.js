import { registrarOrbesDaInvocacao } from './regiao1-orbes-banner.js';
// Banner Semanal da Nebulimperatriz — regras de sorteio (lab, teste-quarteirao).
// Um ticket semanal = 200💎. Destaque 1% (F5, tier 6), garantido em 200x.
// O pity é um contador único em save.idle.exp.garantiaSemanalNebulimperatriz
// ({ semDestaque, total }) — persiste no save e nunca zera por rotação semanal;
// zera só quando o destaque sai. Não mexe em dificuldade, não gasta diamantes
// em testes (saves de teste em memória) e não toca no save de ninguém além
// do jogador que invoca.
import {
  NEBULIMPERATRIZ,
  NEBULIMPERATRIZ_TIER,
  NEBULIMPERATRIZ_CLASSE,
  BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA,
  SET_ZENITH_FAIRY_QUEEN,
  ARMA_EXCLUSIVA_NEBULIMPERATRIZ,
  TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ,
  OVO_BANNER_SEMANAL,
  NEBULIMPERATRIZ_ARTE,
} from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { expDe, poolBanner, saldoTicketsBanner } from './regiao1-exp-regras.js';
import { concederReliquia } from './regiao1-reliquias-regras.js';
import { fragmentosMiticosDe, estrelasIniciais } from './regiao1-progressao.js';
import { darFragmentoArmaUnica } from './regiao1-torres-regras.js';
import { darPocao } from './regiao1-halloween-regras.js';
import { ORIGEM_OVO_SEMANAL, ORIGEM_OVO_BRILHANTE_SEMANAL, tierDoOvo } from './regiao1-ovos-regras.js';
import { pagarDiamantesCodex } from './regiao1-codex-bonus.js';

const GARANTIA = BANNER_SEMANAL_NEBULIMPERATRIZ_GARANTIA;

// Estado do pity no save (criado por expDe, ver regiao1-exp-regras.js).
export function garantiaSemanalNebulimperatriz(save) {
  const e = expDe(save);
  const g = e.garantiaSemanalNebulimperatriz && typeof e.garantiaSemanalNebulimperatriz === 'object'
    ? e.garantiaSemanalNebulimperatriz
    : (e.garantiaSemanalNebulimperatriz = { semDestaque: 0, total: 0 });
  g.semDestaque = Math.max(0, Math.floor(Number(g.semDestaque) || 0));
  g.total = Math.max(0, Math.floor(Number(g.total) || 0));
  return g;
}

export function resumoBannerSemanalNebulimperatriz(save) {
  const g = garantiaSemanalNebulimperatriz(save);
  return {
    especie: NEBULIMPERATRIZ,
    tier: NEBULIMPERATRIZ_TIER,
    classe: NEBULIMPERATRIZ_CLASSE,
    tickets: saldoTicketsBanner(save, 'semanal'),
    semDestaque: g.semDestaque,
    total: g.total,
    faltaParaGarantido: Math.max(0, GARANTIA - g.semDestaque),
    garantia: GARANTIA,
  };
}

// Sorteia uma linha da tabela (rng em [0, 1) → percentil em [0, 100)).
export function sortearLinhaBannerSemanal(rng = Math.random) {
  const roll = rng() * 100;
  let acc = 0;
  for (const linha of TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ) {
    acc += linha.pct;
    if (roll < acc) return linha;
  }
  return TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ[TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.length - 1];
}

// N508 — mochila.ovos precisa ser array antes do push: string corrompida
// sobrevive ao ||= e lança no prêmio de ovo (depois dos tickets debitados).
// Mesmo padrão de enfileirarOvoLojaHW (regiao1-halloween-regras.js:194);
// mochila não-objeto também é reconstruída (atribuir .ovos sobre string
// lançaria em strict).
function mochilaOvos(save) {
  const idle = (save.idle ||= {});
  const mochila = (idle.mochila && typeof idle.mochila === 'object' && !Array.isArray(idle.mochila))
    ? idle.mochila
    : (idle.mochila = {});
  if (!Array.isArray(mochila.ovos)) mochila.ovos = [];
  return mochila.ovos;
}

// N255 — devolve a entrada do pool (com o tier), não só o nome: o ovo do
// banner precisa carregar o tier da espécie; sem ele, tierDoOvo caía no
// fallback || 2 e tudo chocava T2.
function especieAleatoriaDoPermanente(rng) {
  const pool = poolBanner();
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

// Concede um prémio da tabela e devolve a linha do recibo { id, titulo, detalhe }.
export function concederPremioBannerSemanal(save, linha, rng = Math.random, agoraMs = Date.now()) {
  const e = expDe(save);
  const detalhe = (d) => ({ id: linha.id, titulo: linha.titulo, detalhe: d || '' });
  switch (linha.id) {
    case 'destaque': {
      const idle = save.idle;
      const equipe = idle.equipe || (idle.equipe = []);
      const uid = `s${(e.garantiaSemanalNebulimperatriz?.total || 0) + 1}_${equipe.length}`;
      const membro = {
        especie: NEBULIMPERATRIZ, nivel: 1, xp: 0,
        tier: NEBULIMPERATRIZ_TIER, raridade: NEBULIMPERATRIZ_TIER,
        estrelas: estrelasIniciais('banner'), forma: 'natural', formaFase: 1,
        classe: NEBULIMPERATRIZ_CLASSE, elemento: 'fada', elementoSecundario: 'veneno',
        cadencia: 'semanal', exclusivoBanner: true, origem: 'banner',
        fonteBanner: 'semanal', arte: NEBULIMPERATRIZ_ARTE.fundoCinza, uid,
      };
      equipe.push(membro);
      const codex = pagarDiamantesCodex(save, NEBULIMPERATRIZ, NEBULIMPERATRIZ_TIER);
      return {
        ...detalhe(codex.pago ? `Nova na coleção: +${codex.diamantes}💎 do Códex (T${NEBULIMPERATRIZ_TIER}).` : 'Já estava na coleção.'),
        especie: NEBULIMPERATRIZ, tier: NEBULIMPERATRIZ_TIER, uid,
        codexDiamantes: codex.pago ? codex.diamantes : 0,
      };
    }
    case 'reliquia_epica': {
      const r = concederReliquia(save, { raridade: 'epica', fonte: 'banner-semanal-nebulimperatriz', rng });
      return r.ok
        ? detalhe(`Épica · ${r.reliquia.parte} · ${r.reliquia.conjunto}`)
        : detalhe('Bolsa de relíquias lotada — prémio perdido.');
    }
    case 'set_exclusivo': {
      // Decisão do João 2026-12-07 17:01: peça do set exclusivo é MÍTICA (era épica).
      const r = concederReliquia(save, {
        raridade: 'mitica', conjunto: SET_ZENITH_FAIRY_QUEEN.id, elemento: 'fada',
        fonte: 'banner-semanal-nebulimperatriz', rng,
      });
      return r.ok
        ? detalhe(`Só a Nebulimperatriz pode equipar · ${r.reliquia.parte} · ${SET_ZENITH_FAIRY_QUEEN.nome}`)
        : detalhe('Bolsa de relíquias lotada — prémio perdido.');
    }
    case 'arma_exclusiva': {
      const r = darFragmentoArmaUnica(save, ARMA_EXCLUSIVA_NEBULIMPERATRIZ.linhagem, ARMA_EXCLUSIVA_NEBULIMPERATRIZ.fragmentosPorPremio);
      return r.ok
        ? detalhe(`${r.saldoFragmentos}/${ARMA_EXCLUSIVA_NEBULIMPERATRIZ.fragmentosParaArma} fragmentos para a arma exclusiva.`)
        : detalhe(r.motivo || 'Não foi possível creditar o fragmento.');
    }
    case 'tickets_permanentes_10':
    case 'tickets_permanentes_5':
    case 'tickets_permanentes_3': {
      const n = Number(linha.id.split('_').pop());
      e.tickets = (Number(e.tickets) || 0) + n;
      return detalhe(`Saldo: ${e.tickets} ticket(s) permanente(s).`);
    }
    case 'diamantes_250':
    case 'diamantes_500':
    case 'diamantes_2000': {
      const n = Number(linha.id.split('_').pop());
      save.recompensas = save.recompensas || {};
      save.recompensas.diamantes = (Number(save.recompensas.diamantes) || 0) + n;
      return detalhe(`Saldo: ${save.recompensas.diamantes}💎.`);
    }
    case 'ovo_aleatorio': {
      const sorteada = rng() < OVO_BANNER_SEMANAL.chanceElaNoOvoAleatorio
        ? null
        : especieAleatoriaDoPermanente(rng);
      const especie = sorteada?.especie || NEBULIMPERATRIZ;
      const ovo = { especie, forma: 'natural', shiny: false, origem: ORIGEM_OVO_SEMANAL, obtidoEm: agoraMs };
      // N255 — o ovo carrega o tier da entrada do pool (o mesmo tier que o
      // banner daria à espécie invocada direto: sortearPermanente usa a mesma
      // raridade->tier). O sub-caso Nebulimperatriz não muda: a origem faz
      // tierDoOvo devolver o T6 dela.
      const tier = especie === NEBULIMPERATRIZ ? tierDoOvo(ovo) : (sorteada?.tier ?? tierDoOvo(ovo));
      mochilaOvos(save).push({ ...ovo, tier });
      return detalhe(especie === NEBULIMPERATRIZ ? 'Veio ela no ovo! 🥚✨' : `Ovo de ${especie}.`);
    }
    case 'ovo_shiny': {
      const sorteada = rng() < OVO_BANNER_SEMANAL.chanceElaNoOvoShiny
        ? null
        : especieAleatoriaDoPermanente(rng);
      const especie = sorteada?.especie || NEBULIMPERATRIZ;
      const ovo = { especie, forma: 'natural', shiny: true, origem: ORIGEM_OVO_BRILHANTE_SEMANAL, obtidoEm: agoraMs };
      // N255 — mesmo carimbo de tier do caso ovo_aleatorio (ver acima).
      const tier = especie === NEBULIMPERATRIZ ? tierDoOvo(ovo) : (sorteada?.tier ?? tierDoOvo(ovo));
      mochilaOvos(save).push({ ...ovo, tier });
      return detalhe(especie === NEBULIMPERATRIZ ? 'Ovo brilhante dela! 🥚✨' : `Ovo brilhante de ${especie}.`);
    }
    case 'tickets_semanais_5':
    case 'tickets_semanais_10': {
      const n = Number(linha.id.split('_').pop());
      e.ticketsSemanais = (Number(e.ticketsSemanais) || 0) + n;
      return detalhe(`Saldo: ${e.ticketsSemanais} ticket(s) semanal(is).`);
    }
    case 'ouro_100k': {
      save.recompensas = save.recompensas || {};
      save.recompensas.gold = (Number(save.recompensas.gold) || 0) + 100000;
      return detalhe(`Saldo: ${save.recompensas.gold} ouro.`);
    }
    case 'pocoes_grandes_10': {
      darPocao(save, 'pocao_xp_g', 10);
      return detalhe('10x Poção de XP grande.');
    }
    case 'reliquia_comum_incomum': {
      const raridade = rng() < 0.5 ? 'comum' : 'incomum';
      const r = concederReliquia(save, { raridade, fonte: 'banner-semanal-nebulimperatriz', rng });
      return r.ok
        ? detalhe(`${raridade === 'comum' ? 'Comum' : 'Incomum'} · ${r.reliquia.parte} · ${r.reliquia.conjunto}`)
        : detalhe('Bolsa de relíquias lotada — prémio perdido.');
    }
    default: {
      // Fragmentos míticos por tier: fragmentos_miticos_t1..t6 (1 por prémio — PROVISÓRIO).
      const m = /^fragmentos_miticos_t([1-6])$/.exec(linha.id);
      if (m) {
        const tier = Number(m[1]);
        const frags = fragmentosMiticosDe(save);
        frags[tier] = (Number(frags[tier]) || 0) + 1;
        return detalhe(`Saldo: ${frags[tier]} fragmento(s) mítico(s) T${tier}.`);
      }
      return detalhe('Prémio desconhecido — nada foi concedido.');
    }
  }
}

// Um sorteio do banner semanal (consome 1 ticket semanal; o pity decide o destaque).
export function sortearBannerSemanalNebulimperatriz(save, rng = Math.random, agoraMs = Date.now()) {
  const g = garantiaSemanalNebulimperatriz(save);
  const garantido = g.semDestaque >= GARANTIA - 1;
  const linha = garantido
    ? TABELA_BANNER_SEMANAL_NEBULIMPERATRIZ.find((l) => l.id === 'destaque')
    : sortearLinhaBannerSemanal(rng);
  const recibo = concederPremioBannerSemanal(save, linha, rng, agoraMs);
  g.total += 1;
  if (linha.id === 'destaque') g.semDestaque = 0;
  else g.semDestaque += 1;
  return { ok: true, ...recibo, garantido, semDestaque: g.semDestaque, total: g.total };
}

// Invoca ×1 ou ×10 no banner semanal (gasta tickets semanais; grátis não vale aqui).
export function invocarSemanalNebulimperatriz(save, qtd = 1, rng = Math.random, agoraMs = Date.now(), rngOrbe) {
  const n = qtd === 10 ? 10 : 1;
  // O saldo é lido antes de normalizar o estado: uma recusa não muda nada no save.
  const saldo = saldoTicketsBanner(save, 'semanal');
  if (saldo < n) {
    return { ok: false, motivo: `Precisa de ${n} ticket(s) semanal(is) (saldo ${saldo}). Compre tickets por 200💎 cada.` };
  }
  const rascunho = structuredClone(save);
  const e = expDe(rascunho);
  let resto = n;
  const daCarteira = Math.min(Number(e.ticketsSemanais) || 0, resto);
  e.ticketsSemanais = (Number(e.ticketsSemanais) || 0) - daCarteira;
  resto -= daCarteira;
  if (resto > 0 && e.ticketsPorBanner?.semanal) {
    e.ticketsPorBanner.semanal = Math.max(0, (Number(e.ticketsPorBanner.semanal) || 0) - resto);
    resto = 0;
  }
  const resultados = [];
  let orbesGanhos;
  try {
    for (let i = 0; i < n; i++) resultados.push(sortearBannerSemanalNebulimperatriz(rascunho, rng, agoraMs));
    orbesGanhos = registrarOrbesDaInvocacao(rascunho, 'semanal', resultados, rngOrbe);
  } catch (erro) {
    console.error('Falha ao entregar a invocação semanal.', erro);
    return { ok: false, motivo: 'A invocação falhou. Seus tickets foram preservados.' };
  }
  Object.assign(save, rascunho);
  return { ok: true, qtd: resultados.length, resultados, orbesGanhos, resumo: resumoBannerSemanalNebulimperatriz(save) };
}
