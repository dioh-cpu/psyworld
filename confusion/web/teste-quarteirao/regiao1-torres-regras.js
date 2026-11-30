// Torres Elementais (6 torres × 50 andares) e Torres Únicas (3 torres × 30 andares).
// Regras 100% puras (sem DOM). Reutiliza Energia e Essências de regiao1-campanha-mini-regras.js.
import {
  ENERGIA_CFG,
  energiaDe,
  atualizarEnergia,
  gastarEnergia,
  darPocaoEnergia,
  usarPocaoEnergia,
  ESSENCIAS_PARES,
  parEssenciaDoElemento,
  essenciasDe,
  saldoEssencia,
  adicionarEssencia,
  consumirEssencia,
} from './regiao1-campanha-mini-regras.js';
import { registrarMarco } from './regiao1-missoes-regras.js';
import { aplicarXp } from './regiao1-progressao.js';
import { membrosFormacao, expDe } from './regiao1-exp-regras.js';
import { adicionarFragmentoSonho } from './regiao1-regras-sonho.js';
import { hwDe, docesGraduaisAndar, talvezDoce } from './regiao1-halloween-regras.js';
import { LINHAGENS_REINOS } from './regiao1-kits-reinos.js';
import { FORMAS_LINHAGENS_REINOS } from '../formas-reinos.js';
import { LINHAS, ELEMENTO_DA_ESPECIE } from '../species.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';
import { ENCONTROS_ALTOS_AMBAR } from './regiao2-altos-ambar.js';

export {
  ENERGIA_CFG,
  energiaDe,
  atualizarEnergia,
  gastarEnergia,
  darPocaoEnergia,
  usarPocaoEnergia,
  ESSENCIAS_PARES,
  parEssenciaDoElemento,
  essenciasDe,
  saldoEssencia,
  adicionarEssencia,
  consumirEssencia,
  docesGraduaisAndar,
};

export const TORRES_CFG = {
  maxAndaresElemental: 100,
  treinosDiariosMax: 3,
  energiaTreinoDiario: 0,
  maxAndaresUnica: 100,
  energiaTorreUnica: 0,
  diamantesPorAndar: 10,
  marcoIntervalo: 10,
  marcoTicketsEvento: 3,
  ticketsDiariosLimite: 10,
  precoTicketDiamantes: 100,
  xpMaxFracaoCampanha: 0.10,
  custoPoPorFragmento: 5,
  fragmentosParaArma: 10,
  diaMs: 86_400_000,
  // Liberação por capítulo concluído da Campanha Mini (VIGENTE_CONFUSION_WAVES.md, seção 7).
  capituloLiberaEventos: 4,   // elementais, sazonal, quinzenal, mensal, passe e luz/trevas
  capituloLiberaUnica: 10,    // Torre Única
};

// ---- Liberação das Torres (Campanha Mini → capítulos concluídos) ----
// Fonte: VIGENTE_CONFUSION_WAVES.md seção 7. A fase escondida não libera nada.
export const TIPOS_TORRE = {
  elemental: { liberaEm: TORRES_CFG.capituloLiberaEventos, rotulo: 'Torre Elemental' },
  sazonal: { liberaEm: TORRES_CFG.capituloLiberaEventos, rotulo: 'Torre Sazonal' },
  quinzenal: { liberaEm: TORRES_CFG.capituloLiberaEventos, rotulo: 'Torre Quinzenal' },
  mensal: { liberaEm: TORRES_CFG.capituloLiberaEventos, rotulo: 'Torre Mensal' },
  passe: { liberaEm: TORRES_CFG.capituloLiberaEventos, rotulo: 'Torre do Passe' },
  luz_trevas: { liberaEm: TORRES_CFG.capituloLiberaEventos, rotulo: 'Torres de Luz e Trevas' },
  unica: { liberaEm: TORRES_CFG.capituloLiberaUnica, rotulo: 'Torre Única' },
};

export function capitulosConcluidosDe(save) {
  const cm = save?.idle?.campanhaMini;
  const mapa = cm && typeof cm === 'object' ? cm.capitulosConcluidos : null;
  return mapa && typeof mapa === 'object' ? mapa : {};
}

export function capituloConcluido(save, capitulo) {
  const n = Math.floor(Number(capitulo) || 0);
  if (n <= 0) return false;
  return Boolean(capitulosConcluidosDe(save)[n]);
}

export function liberacaoTorres(save) {
  const concluidos = capitulosConcluidosDe(save);
  const out = {};
  for (const [tipo, def] of Object.entries(TIPOS_TORRE)) {
    out[tipo] = {
      tipo,
      rotulo: def.rotulo,
      liberaEm: def.liberaEm,
      liberada: Boolean(concluidos[def.liberaEm]),
    };
  }
  return out;
}

export function torreLiberada(save, tipo) {
  const def = TIPOS_TORRE[tipo];
  if (!def) return false;
  return Boolean(capitulosConcluidosDe(save)[def.liberaEm]);
}

export function torresDesbloqueadas(save) {
  return Object.keys(TIPOS_TORRE).filter((x) => torreLiberada(save, x));
}

export function nivelAndarTorreElemental(andar) {
  const a = Math.max(1, Math.min(TORRES_CFG.maxAndaresElemental, Math.floor(Number(andar) || 1)));
  return Math.round(5 + (a - 1) * 1.95);
}

export function nivelAndarTorreUnica(andar) {
  const a = Math.max(1, Math.min(TORRES_CFG.maxAndaresUnica, Math.floor(Number(andar) || 1)));
  return Math.round(60 + ((a - 1) * 140) / (TORRES_CFG.maxAndaresUnica - 1));
}

export function essenciaDoAndarElemental(parEssencia, andar) {
  if (andar <= 30) return { par: parEssencia, tamanho: 'menor', qtd: 3 };
  if (andar <= 70) return { par: parEssencia, tamanho: 'media', qtd: 2 };
  return { par: parEssencia, tamanho: 'maior', qtd: 1 };
}

export function xpAndarTorre(andar) {
  // No máximo 10% do XP da Campanha Mini / Idle
  const a = Math.max(1, Math.floor(Number(andar) || 1));
  return Math.max(5, Math.round(8 + a * 0.7));
}