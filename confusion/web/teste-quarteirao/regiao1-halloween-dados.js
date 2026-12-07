import { CHANCE_T5_BANNER_PCT, CHANCE_T6_BANNER_PCT } from './regiao1-banner-chances.js';
// Dados do evento sazonal de Halloween. Números e textos configuráveis. Artes das linhagens pendentes: o caminho esperado fica em `arte`.
import { bonusTier } from './regiao1-progressao.js';
export const EDICAO = { id: 'halloween-2026', nome: 'Banner Sazonal de Halloween', inicio: '2026-10-01', fim: '2026-12-31' };
export const BANNER_HW = {
  chances: {
    1: (100 - 28 - 15 - 6 - CHANCE_T5_BANNER_PCT.sazonal - CHANCE_T6_BANNER_PCT.sazonal) / 100,
    2: 0.28, 3: 0.15, 4: 0.06, 5: CHANCE_T5_BANNER_PCT.sazonal / 100,
    6: CHANCE_T6_BANNER_PCT.sazonal / 100,
  },
  garantia10: { 3: 0.8, 4: 0.2 },   // múltiplos de 10 (exceto múltiplos de 50 e a garantia de T5)
  marco50: 4, garantiaT5: 150,
  pacote: { tickets: 10, diamantes: 2500 },
};
// Rotação semanal: calendário, elenco e contador próprios (o elenco será escolhido em outra etapa)
export const SEMANAL = { ativo: false, calendario: [], elenco: [], contadorId: (semana) => `semanal-${semana}` };

const PASTA = 'assets/confusion/interface/eventos/halloween/oniricos';
const arte = (slug) => [1, 2, 3].map((n) => `${PASTA}/${slug}/0${n}.png`);
export const ARTES_HW = {
  banner: 'assets/confusion/interface/eventos/halloween/banner.webp', torre: 'assets/confusion/interface/eventos/halloween/torre.webp', loja: 'assets/confusion/interface/eventos/halloween/loja.webp',
  ticket: 'assets/confusion/interface/eventos/halloween/itens/ticket.webp', doce: 'assets/confusion/interface/eventos/halloween/itens/doce.webp',
  pocao_xp_p: 'assets/confusion/interface/eventos/halloween/itens/pocao_xp_p.webp', pocao_xp_m: 'assets/confusion/interface/eventos/halloween/itens/pocao_xp_m.webp', pocao_xp_g: 'assets/confusion/interface/eventos/halloween/itens/pocao_xp_g.webp',
  arenas: [1, 2, 3, 4].map((n) => `assets/confusion/interface/eventos/halloween/arenas/0${n}.webp`),
};
// Cinco exclusivos do evento sazonal, um por tier inicial. Também são as cinco opções de inicial no cadastro (T1, nível 5).
export const LINHAGENS_HW = [
  { especie: 'Abobrisco', slug: 'abobrisco', tier: 1, cadencia: 'sazonal', classe: 'tanque', papel: 'defesa', elemento: 'planta', resumo: 'Vanguarda: provoca e protege com escudos.', arte: arte('abobrisco') },
  { especie: 'Velalume', slug: 'velalume', tier: 2, cadencia: 'sazonal', classe: 'suporte', papel: 'suporte', elemento: 'luz', resumo: 'Cura contínua no início do turno de cada aliado.', arte: arte('velalume') },
  { especie: 'Mortálio', slug: 'mortalio', tier: 3, cadencia: 'sazonal', classe: 'mago', papel: 'suporte', elemento: 'fantasma', resumo: 'Traz de volta um aliado caído, na vaga dele.', arte: arte('mortalio') },
  { especie: 'Vitrarco', slug: 'vitrarco', tier: 4, cadencia: 'sazonal', classe: 'guerreiro', papel: 'defesa', elemento: 'trevas', resumo: 'Concede invencibilidade temporária.', arte: arte('vitrarco') },
  { especie: 'Abyssar', slug: 'abyssar', tier: 5, cadencia: 'sazonal', classe: 'assassino', papel: 'ataque', elemento: 'trevas', resumo: 'Finalizador: facada que sangra, perseguição em cadeia e modo de pânico.', arte: arte('abyssar').map(() => `${PASTA}/abyssar/03-capa.png`) /* a forma de quatro patas saiu: o Abyssar é sempre o demônio do banner */ },
];
// Nomes provisórios de versões anteriores → definitivos (preserva tier, XP e evolução dos já adquiridos)
export const RENOMEAR_HW = { 'Abóborgo': 'Abobrisco', 'Candelúmia': 'Velalume', 'Almaterna': 'Mortálio', 'Sentinoite': 'Vitrarco', 'Ceifalume': 'Abyssar' };
export const arteDoIndividuo = (m) => { const l = LINHAGENS_HW.find((x) => x.especie === m.especie); return l ? l.arte[formaDoTierLocal(m.tierHW || 1)] : null; };
const formaDoTierLocal = (t) => (t >= 5 ? 2 : t >= 3 ? 1 : 0);
// Forma pela faixa de tier: base (1–2), segunda (3–4), final (5)
export const formaDoTier = (t) => (t >= 5 ? 2 : t >= 3 ? 1 : 0);
// Doces de Halloween: moeda da Loja da Torre
export const DOCES = {
  custos: [1, 2, 3, 5],
  chanceBase: 0.05,                // 5% por Onírico derrotado (Campanha manual, Torre, Calabouço, batalhas)
  chanceIdle: 0.025,               // 2,5% no Idle, AFK e Auto ON
  bonusPorOniricoCampanhaMini: 0.01, // +1% por Onírico dentro das fases da Campanha Mini
  tetoCampanha: 0.10,              // teto máximo de 10% na Campanha (batalha manual)
  tetoCampanhaMini: 0.15,          // teto máximo de 15% na Campanha Mini
  tetoIdle: 0.05,                  // teto máximo de 5% no Idle, AFK e Auto ON
  tetoChance: 0.10,                // alias compatível
  qtdMin: 1,
  qtdMax: 2,
  chanceAbate: 0.05,
  chanceAndar: 0.05,
};
// Mantém a compatibilidade com a tela da Torre; os valores vêm da configuração comum de progressão.
export const BONUS_TIER = bonusTier;
export const NOME_TICKET_RAPIDA_HALLOWEEN = 'Ticket de Batalha Rápida de Halloween';
export const LOJA_TORRE = [
  { id: 'ouro_50k', nome: '50.000 de Ouro', custo: 10, moeda: 'doces', tipo: 'ouro', qtd: 50000 },
  { id: 'buff_xp_20', nome: 'Buff +20% XP (temporário)', custo: 50, moeda: 'doces', tipo: 'buff', efeito: 'xp', bonusPct: 20, duracaoMs: 3600000 },
  { id: 'buff_drop_20', nome: 'Buff +20% Drop/Loot (temporário)', custo: 50, moeda: 'doces', tipo: 'buff', efeito: 'drop', bonusPct: 20, duracaoMs: 3600000 },
  { id: 'buff_ouro_20', nome: 'Buff +20% Ouro (temporário)', custo: 50, moeda: 'doces', tipo: 'buff', efeito: 'ouro', bonusPct: 20, duracaoMs: 3600000 },
  { id: 'icone_evento', nome: 'Ícone temático do evento', custo: 100, moeda: 'doces', tipo: 'cosmetico', subtipo: 'icone' },
  { id: 'moldura_evento', nome: 'Moldura temática do evento', custo: 100, moeda: 'doces', tipo: 'cosmetico', subtipo: 'moldura' },
  { id: 'ovo_t1', nome: 'Ovo T1 do evento', custo: 200, moeda: 'doces', tipo: 'ovo', tier: 1 },
  { id: 'ovo_t2', nome: 'Ovo T2 do evento', custo: 400, moeda: 'doces', tipo: 'ovo', tier: 2 },
  { id: 'ovo_t4', nome: 'Ovo T4 do evento', custo: 800, moeda: 'doces', tipo: 'ovo', tier: 4, limiteConta: 1 },
  { id: 'ovo_t5', nome: 'Ovo T5 do evento', custo: 1600, moeda: 'doces', tipo: 'ovo', tier: 5, limiteConta: 1 },
  { id: 'ticket_torre_diario', nome: NOME_TICKET_RAPIDA_HALLOWEEN, custo: 100, moeda: 'diamantes', tipo: 'ticket_torre', qtd: 1, limiteDiario: 10 },
  { id: 'pocao_xp_p', nome: 'Poção de XP pequena', custo: 1, moeda: 'doces', tipo: 'pocao' },
  { id: 'pocao_xp_m', nome: 'Poção de XP média', custo: 3, moeda: 'doces', tipo: 'pocao' },
  { id: 'pocao_xp_g', nome: 'Poção de XP grande', custo: 8, moeda: 'doces', tipo: 'pocao' },
  { id: 'acelerador', nome: 'Acelerador de obra (15 min)', custo: 2, moeda: 'doces', tipo: 'acelerador' },
  { id: 'materiais', nome: 'Caixa de materiais (20 madeira + 20 pedra)', custo: 2, moeda: 'doces', tipo: 'materiais' },
];
// Vitrine da Loja da Torre: arte de cada item e seções do menu (artes geradas por tools/gerar_loja_halloween.py)
const LOJA_ARTE = 'assets/confusion/interface/eventos/halloween/loja';
export const LOJA_VISUAL = {
  fundo: `${LOJA_ARTE}/fundo.webp`, card: `${LOJA_ARTE}/card.webp`,
  arte: {
    ouro_50k: 'ouro', buff_xp_20: 'buff-xp', buff_drop_20: 'buff-drop', buff_ouro_20: 'buff-ouro', icone_evento: 'icone', moldura_evento: 'moldura',
    ovo_t1: 'ovo-t1', ovo_t2: 'ovo-t2', ovo_t4: 'ovo-t4', ovo_t5: 'ovo-t5', ticket_torre_diario: 'ticket-torre',
    pocao_xp_p: 'pocao-pequena', pocao_xp_m: 'pocao-media', pocao_xp_g: 'pocao-grande', acelerador: 'acelerador', materiais: 'materiais',
  },
  secoes: [
    { id: 'ovos', nome: 'Ovos do evento', icone: '🥚', itens: ['ovo_t1', 'ovo_t2', 'ovo_t4', 'ovo_t5'] },
    { id: 'reforcos', nome: 'Reforços (1 hora)', icone: '✨', itens: ['buff_xp_20', 'buff_drop_20', 'buff_ouro_20'] },
    { id: 'consumiveis', nome: 'Consumíveis', icone: '🧪', itens: ['pocao_xp_p', 'pocao_xp_m', 'pocao_xp_g', 'acelerador', 'materiais', 'ouro_50k'] },
    { id: 'especiais', nome: 'Torre e cosméticos', icone: '🎃', itens: ['ticket_torre_diario', 'icone_evento', 'moldura_evento'] },
  ],
  // Nome curto na plaquinha do card (o nome completo fica no título e no aviso de compra)
  curto: {
    ouro_50k: '50.000 Ouro', buff_xp_20: 'Reforço de XP', buff_drop_20: 'Reforço de Drop', buff_ouro_20: 'Reforço de Ouro', icone_evento: 'Ícone temático', moldura_evento: 'Moldura temática',
    ovo_t1: 'Ovo T1', ovo_t2: 'Ovo T2', ovo_t4: 'Ovo T4', ovo_t5: 'Ovo T5', ticket_torre_diario: 'Batalha Rápida',
    pocao_xp_p: 'Poção XP P', pocao_xp_m: 'Poção XP M', pocao_xp_g: 'Poção XP G', acelerador: 'Acelerador 15 min', materiais: 'Materiais ×20',
  },
};
export const arteItemLoja = (id) => (LOJA_VISUAL.arte[id] ? `${LOJA_ARTE}/${LOJA_VISUAL.arte[id]}.webp` : null);
// Torre de Halloween: 4 dificuldades de 100 andares
export const TORRE = {
  // Liberação movida para liberacaoTorres() em regiao1-torres-regras.js
  dificuldades: [{ nivel: [5, 70] }, { nivel: [70, 150] }, { nivel: [150, 220] }, { nivel: [220, 300] }],
  totalAndares: 100,
  diamantesPorAndar: 10,
  ticketsPorMarco: 3, // 3 tickets do evento a cada 10 andares (30 no total)
  limiteTicketsDiarios: 10,
  precoTicketDiamantes: 100,
  chancePocao: 0.04,
  arenas: [1, 2, 3, 4].map((n) => `assets/confusion/interface/eventos/halloween/arenas/0${n}.webp`), // uma arena própria por dificuldade
};
