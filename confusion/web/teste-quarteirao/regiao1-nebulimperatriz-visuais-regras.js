// Visuais da Nebulimperatriz (sistema passado pelo João em 2026-12-06). Regras puras, sem DOM.
// - Normal: a original da cinemática. Brilhante (shiny) = variação 4, fada lilás/menta, 0,3% no Banner Semanal.
// - Loja (R$ 4,99 cada): variações 1, 2, 5 e 6. Na Lab a compra é SIMULADA (sem cobrança): antes de ir
//   para a main, comprarVisualSimulado precisa ser trocada pela confirmação do pagamento real.
// - Variação 3 é grátis: presença em 7 dias (não precisam ser seguidos) no banner dela. Nunca vai para a loja.
// - Cabidinho na Equipe: cada Nebulimperatriz usa qualquer visual que a conta já tenha, a qualquer momento,
//   inclusive trocando o Brilhante. O visual muda arte e cor das habilidades; nunca muda atributos.
import { NEBULIMPERATRIZ, NEBULIMPERATRIZ_ARTE, NEBULIMPERATRIZ_PASTA } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { ehShiny } from './regiao1-mutacao-regras.js';

const PASTA = `${NEBULIMPERATRIZ_PASTA}/visuais`;
export const PRECO_VISUAL_LOJA = 'R$ 4,99';
export const LOJA_VISUAIS_SIMULADA = true;
export const DIAS_PRESENCA_VISUAL = 7;
export const DURACAO_SUPREMA_VISUAL_MS = 7400;

const visual = (id, numero, nome, cores, origem, arquivo) => Object.freeze({
  id, numero, nome, cores, origem,
  arte: arquivo === 'original' ? NEBULIMPERATRIZ_ARTE.transparente : `${PASTA}/${arquivo}.webp`,
  miniatura: `${PASTA}/${arquivo}-mini.webp`,
  suprema: `${PASTA}/${arquivo}-suprema.mp4`,
  escudo: `${PASTA}/${arquivo}-escudo.mp4`,
});

// Ordem de exibição: original, Brilhante, grátis, loja.
export const VISUAIS_NEBULIMPERATRIZ = Object.freeze([
  visual('original', 0, 'Original', 'Lilás da cinemática', 'base', 'original'),
  visual('brilhante', 4, 'Brilhante', 'Fada lilás e menta', 'brilhante', 'visual-4'),
  visual('galaxia-rosa', 3, 'Galáxia Rosa', 'Rosa e roxo', 'presenca', 'visual-3'),
  visual('rosa-pastel', 1, 'Rosa Pastel', 'Rosa e verde pastel', 'loja', 'visual-1'),
  visual('fogo', 2, 'Fogo', 'Preto e laranja', 'loja', 'visual-2'),
  visual('galaxia-azul', 5, 'Galáxia Azul', 'Azul e roxo', 'loja', 'visual-5'),
  visual('cristal', 6, 'Cristal', 'Rosa e magenta', 'loja', 'visual-6'),
]);
const POR_ID = new Map(VISUAIS_NEBULIMPERATRIZ.map((v) => [v.id, v]));
export const visualPorId = (id) => POR_ID.get(id) || null;
export const ESPECIES_COM_VISUAIS = new Set([NEBULIMPERATRIZ]);
export const temVisuaisProprios = (especie) => ESPECIES_COM_VISUAIS.has(especie);

// Dia civil de Brasília (UTC−3), o mesmo corte do Login 7 dias do Passe.
export const diaBrasilia = (agoraMs) => Math.floor((Number(agoraMs) - 3 * 3600000) / 86400000);

export function estadoVisuais(save) {
  const idle = (save.idle ||= {});
  const raiz = (idle.visuais ||= {});
  const e = (raiz[NEBULIMPERATRIZ] ||= {});
  if (!Array.isArray(e.adquiridos)) e.adquiridos = [];
  if (!Array.isArray(e.diasPresenca)) e.diasPresenca = [];
  if (!Array.isArray(e.compras)) e.compras = [];
  return e;
}

const nebulimperatrizesDe = (save) => (save?.idle?.equipe || []).filter((m) => m?.especie === NEBULIMPERATRIZ);

/** Visuais que a conta pode usar no cabidinho. */
export function visuaisAdquiridos(save) {
  const e = estadoVisuais(save);
  const ids = new Set();
  const delas = nebulimperatrizesDe(save);
  if (delas.length) ids.add('original');
  if (e.brilhanteObtido === true || delas.some((m) => ehShiny(m))) ids.add('brilhante');
  for (const id of e.adquiridos) if (POR_ID.has(id) && POR_ID.get(id).origem !== 'brilhante') ids.add(id);
  return ids;
}

/** Visual em uso por um indivíduo (padrão: Brilhante se for shiny, senão o original). */
export function visualDoIndividuo(m) {
  if (m?.visual && POR_ID.has(m.visual)) return m.visual;
  return ehShiny(m) ? 'brilhante' : 'original';
}

export const arteDoVisual = (id) => (POR_ID.get(id) || POR_ID.get('original')).arte;

/** Novo indivíduo vindo do banner: guarda o visual padrão e a arte correspondente. */
export function aplicarVisualPadrao(save, m) {
  if (m?.especie !== NEBULIMPERATRIZ) return m;
  if (ehShiny(m)) estadoVisuais(save).brilhanteObtido = true;
  m.visual = visualDoIndividuo(m);
  m.arte = arteDoVisual(m.visual);
  return m;
}

/** Saves antigos: arte apontando para arquivo inexistente ou sem visual registrado. Idempotente. */
export function normalizarVisuaisSave(save) {
  if (!save?.idle?.equipe) return false;
  let mudou = false;
  for (const m of nebulimperatrizesDe(save)) {
    const id = visualDoIndividuo(m);
    const arte = arteDoVisual(id);
    if (m.visual !== id || m.arte !== arte) { m.visual = id; m.arte = arte; mudou = true; }
    if (ehShiny(m) && estadoVisuais(save).brilhanteObtido !== true) { estadoVisuais(save).brilhanteObtido = true; mudou = true; }
  }
  return mudou;
}

/** Troca o visual de uma Nebulimperatriz (só para visuais já adquiridos pela conta). */
export function definirVisual(save, uid, id) {
  const m = nebulimperatrizesDe(save).find((x) => x.uid === uid);
  if (!m) return { ok: false, motivo: 'Essa Nebulimperatriz não está na sua coleção.' };
  const v = POR_ID.get(id);
  if (!v) return { ok: false, motivo: 'Visual desconhecido.' };
  if (!visuaisAdquiridos(save).has(id)) return { ok: false, motivo: 'Você ainda não tem esse visual.' };
  m.visual = id;
  m.arte = v.arte;
  return { ok: true, visual: v };
}

/** Compra de visual da loja. Na Lab não há cobrança: o registro fica marcado como simulado. */
export function comprarVisualSimulado(save, id, agoraMs = Date.now()) {
  const v = POR_ID.get(id);
  if (!v || v.origem !== 'loja') return { ok: false, motivo: 'Esse visual não é vendido na loja.' };
  const e = estadoVisuais(save);
  if (e.adquiridos.includes(id)) return { ok: false, motivo: 'Você já tem esse visual.' };
  e.adquiridos.push(id);
  e.compras.push({ id, preco: PRECO_VISUAL_LOJA, em: agoraMs, simulada: LOJA_VISUAIS_SIMULADA });
  return { ok: true, visual: v, simulada: LOJA_VISUAIS_SIMULADA };
}

/** Presença no banner dela: 1 por dia, 7 dias (não precisam ser seguidos) liberam a Galáxia Rosa. */
export function infoPresencaVisual(save, agoraMs = Date.now()) {
  const e = estadoVisuais(save);
  const hoje = diaBrasilia(agoraMs);
  const dias = Math.min(DIAS_PRESENCA_VISUAL, e.diasPresenca.length);
  const ganhou = e.adquiridos.includes('galaxia-rosa');
  return { dias, total: DIAS_PRESENCA_VISUAL, marcouHoje: e.diasPresenca.includes(hoje), completo: ganhou || dias >= DIAS_PRESENCA_VISUAL, ganhou };
}

export function marcarPresencaVisual(save, agoraMs = Date.now()) {
  const e = estadoVisuais(save);
  const info = infoPresencaVisual(save, agoraMs);
  if (info.ganhou) return { ok: false, motivo: 'A Galáxia Rosa já é sua.' };
  if (info.marcouHoje) return { ok: false, motivo: 'Presença de hoje já marcada. Volte amanhã!' };
  e.diasPresenca.push(diaBrasilia(agoraMs));
  const dias = e.diasPresenca.length;
  const ganhou = dias >= DIAS_PRESENCA_VISUAL;
  if (ganhou && !e.adquiridos.includes('galaxia-rosa')) e.adquiridos.push('galaxia-rosa');
  return { ok: true, dias, total: DIAS_PRESENCA_VISUAL, ganhou };
}

/** Visual de uma unidade de batalha: pelo campo visual ou pela arte que ela trouxe do save. */
export function visualDaUnidade(u) {
  if (u?.visual && POR_ID.has(u.visual)) return u.visual;
  const arte = String(u?.arte || '');
  const porArte = VISUAIS_NEBULIMPERATRIZ.find((v) => v.arte === arte);
  if (porArte) return porArte.id;
  return ehShiny(u) || u?.brilhante === true ? 'brilhante' : 'original';
}

/** Cinemática da Suprema no visual da unidade (formato de FX_HABILIDADES com cinema). */
export function supremaCinematicaNebulimperatriz(u) {
  const v = POR_ID.get(visualDaUnidade(u)) || POR_ID.get('original');
  return { clip: v.suprema, icone: v.miniatura, cinema: true, duracaoMs: DURACAO_SUPREMA_VISUAL_MS, ult: true, visual: v.id };
}

/** Como conseguir um visual que a conta ainda não tem (texto curto para o cartão do cabidinho). */
export function comoConseguirVisual(id) {
  const v = POR_ID.get(id);
  if (!v) return '';
  if (v.origem === 'base') return 'Vem com ela no Banner Semanal';
  if (v.origem === 'brilhante') return 'Ela Brilhante · 0,3% no banner';
  if (v.origem === 'presenca') return `Grátis · ${DIAS_PRESENCA_VISUAL} dias de presença no banner`;
  return `Loja · ${PRECO_VISUAL_LOJA}`;
}
