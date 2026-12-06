export const DRAGOES_CAPITULOS = 4;
export const DRAGOES_FASES = 10;
export const DRAGOES_SEMANA_MS = 7 * 86400000;
export const CHANCE_OVO_NEBULIMPERATRIZ_EVENTO = 0.0001;
export const ID_EVENTO_DRAGOES = 'dragoes';
const IMPERATRIZ = 'Nebulimperatriz';

const ehCap = c => Number.isInteger(c) && c >= 1 && c <= DRAGOES_CAPITULOS;
const ehFase = f => Number.isInteger(f) && f >= 1 && f <= DRAGOES_FASES;
const idFase = (c,f) => c + '-' + f;
const capAtivo = (c, cfg, agora) => ehCap(c) && Number.isSafeInteger(cfg?.inicioMs)
  && Number.isSafeInteger(agora) && agora >= cfg.inicioMs + (c - 1) * DRAGOES_SEMANA_MS
  && (cfg.fimMs == null || (Number.isSafeInteger(cfg.fimMs) && agora < cfg.fimMs));
const registro = (save, id) => save?.idle?.eventosJogaveis?.[id];
const trestrelas = (r, c) => Array.from({length: DRAGOES_FASES}, (_, i) => idFase(c, i + 1))
  .every(id => r?.fases?.[id]?.estrelas === 3);

export function tierChefeFaseDragoes(fase) {
  return ehFase(fase) ? Math.ceil(fase / 2) : null;
}

export function faseFinalDragoes(cfg, save, capitulo) {
  if (!ehCap(capitulo) || !cfg?.idTemporada) return null;
  const r = registro(save, cfg.idTemporada);
  return trestrelas(r, capitulo) ? idFase(capitulo, 11) : null;
}

export function planoFaseDragoes(cfg, save, capitulo, fase, agora = Date.now()) {
  if (!ehCap(capitulo) || !(ehFase(fase) || fase === 11)) return null;
  const final = fase === 11;
  const tier = final ? 6 : tierChefeFaseDragoes(fase);
  const dados = cfg?.capitulos?.[capitulo - 1];
  const comuns = validarChefesComunsDragoes(cfg?.chefesComuns);
  const slot = final ? dados?.destaque : comuns?.[tier];
  const chefe = validoChefe(slot, tier) ? slot : null;
  const id = idFase(capitulo, fase);
  const r = cfg?.idTemporada && registro(save, cfg.idTemporada);
  const temProgresso = final ? faseFinalDragoes(cfg, save, capitulo) === id
    : fase === 1 || (r?.fases?.[idFase(capitulo, fase - 1)]?.estrelas || 0) > 0;
  const semanaLiberada = capAtivo(capitulo, cfg, agora);
  return {
    id, capitulo, fase, final, tier, chefe, semanaLiberada, temProgresso,
    jogavel: Boolean(cfg?.ativado === true && cfg.idTemporada && chefe
      && comuns && semanaLiberada && temProgresso),
    estrelas: r?.fases?.[id]?.estrelas || 0,
    recompensaRecebida: r?.fases?.[id]?.ticketsConcedidos === true,
    ticketsTresEstrelas: final ? 10 : 2,
  };
}

function validoChefe(chefe, tier) {
  return typeof chefe?.especie === 'string' && Boolean(chefe.especie.trim()) && chefe.tier === tier;
}

// Um único elenco para todas as semanas: a configuração de capítulo só escolhe o destaque T6.
export function validarChefesComunsDragoes(chefes) {
  if (!chefes || typeof chefes !== 'object' || Object.keys(chefes).length !== 5) return null;
  const tiers = [1, 2, 3, 4, 5];
  if (!tiers.every(tier => Object.hasOwn(chefes, tier) && validoChefe(chefes[tier], tier))) return null;
  if (new Set(tiers.map(tier => chefes[tier].especie.trim().toLocaleLowerCase('pt-BR'))).size !== 5) return null;
  return chefes;
}

const temporadaValida = id => typeof id === 'string'
  && /^dragoes-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 80;

// Não liga ao motor sozinho. O chamador futuro entrega este token apenas ao
// callback da batalha correspondente; recompensa e progresso devem ser salvos juntos.
export function comecarTentativaDragoes(cfg, save, capitulo, fase, agora = Date.now()) {
  const p = planoFaseDragoes(cfg, save, capitulo, fase, agora);
  if (!p?.jogavel || !temporadaValida(cfg.idTemporada) || !save || typeof save !== 'object') return null;
  const eventos = ((save.idle ??= {}).eventosJogaveis ??= {});
  const r = eventos[cfg.idTemporada] ??= { sequencia: 0, fases: {} };
  // Nunca reusar tokens ao retomar o jogo.
  const token = (Number.isSafeInteger(r.sequencia) ? r.sequencia : 0) + 1;
  r.sequencia = token;
  r.emBatalha = { token, id: p.id, especie: p.chefe.especie, final: p.final };
  return { token, temporada: cfg.idTemporada, fase: p };
}

export function liquidarTentativaDragoes(cfg, save, tentativa, resultado, rng = Math.random) {
  const id = cfg?.idTemporada;
  if (cfg?.ativado !== true || !temporadaValida(id) || tentativa?.temporada !== id) return null;
  const r = registro(save,id);
  const t = r?.emBatalha;
  if (!t || t.token !== tentativa.token || t.id !== tentativa.fase?.id) return null;
  const estrelas = resultado?.estrelas;
  if (resultado?.venceu !== true || resultado?.modo !== 'jogada') {
    delete r.emBatalha;
    return null;
  }
  if (!Number.isInteger(estrelas) || estrelas < 1 || estrelas > 3
      || resultado?.chefeDerrotado !== t.especie) return null;
  delete r.emBatalha;
  const f = (r.fases[t.id] ??= { estrelas: 0, ticketsConcedidos: false });
  f.estrelas = Math.max(f.estrelas, estrelas);
  const ticketsSemanais = f.estrelas === 3 && !f.ticketsConcedidos ? (t.final ? 10 : 2) : 0;
  if (ticketsSemanais) f.ticketsConcedidos = true;
  const ovo = t.final && t.especie === IMPERATRIZ && rng() < CHANCE_OVO_NEBULIMPERATRIZ_EVENTO
    ? { especie: IMPERATRIZ, tier: 6, origem: 'evento-dragoes-nebulimperatriz' } : null;
  // Resultado descritivo. Não entrar em produção até validar distribuição,
  // a eclosão T6 e salvar a liquidação + o saldo como uma única operação.
  return { ticketsSemanais, ovo, estrelas: f.estrelas };
}
