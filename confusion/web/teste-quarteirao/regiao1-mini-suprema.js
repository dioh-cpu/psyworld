// A quarta habilidade existe apenas na formação aliada da Campanha Mini.
// Seu contador não é a recarga comum (que pode ser encurtada por equipamento).
import { melhorarKitPelaForma } from './regiao1-habilidades-formas.js';
import { ARTE_VEU_ESTELAR, ID_VEU_ESTELAR, temVisualOriginalNebulimperatriz } from './regiao1-nebulimperatriz-arena.js';
import { arteSupremaElemental } from './regiao1-supremas-elementais.js';
export const INDICE_SUPREMA_MINI = 3;
const ATAQUES_PARA_LIBERAR = 2;
const RECARGA = 4;

export function configurarSupremaMini(u) {
  // Protótipos por classe; primeiro/segundo/terceiro golpes permanecem idênticos.
  const kit = u.kit.slice(0, INDICE_SUPREMA_MINI);
  const comum = { elemento: u.elemento, cd: RECARGA, icone: '✦', efeitos: [], supremaMini: true };
  const deClasse = {
    guerreiro: { id: 'mini_suprema_guerreiro', nome: 'Golpe Decisivo', tipo: 'dano', alvo: 'um', mult: 1.65 },
    tanque: { id: 'mini_suprema_tanque', nome: 'Bastião Onírico', tipo: 'apoio', alvo: 'aliados', escudo: 0.14, escudoTurnos: 2 },
    mago: { id: 'mini_suprema_mago', nome: 'Surto Arcano', tipo: 'dano', alvo: 'todos', mult: 0.95, distancia: true },
    assassino: { id: 'mini_suprema_assassino', nome: 'Corte Preciso', tipo: 'dano', alvo: 'um', mult: 1.7 },
    suporte: { id: 'mini_suprema_suporte', nome: 'Pulso Restaurador', tipo: 'cura', alvo: 'aliados', mult: 0.10 },
  };
  const padraoPapel = { ataque: 'guerreiro', defesa: 'tanque', suporte: 'suporte' };
  const classe = deClasse[u.classe] ? u.classe : deClasse[padraoPapel[u.papel]] ? padraoPapel[u.papel] : 'guerreiro';
  const hab = u.especie === 'Abyssar' ? {
    id: 'mini_suprema_abyssar', nome: 'Hora do Terror', tipo: 'dano', alvo: 'todos', distancia: true,
    mult: 1, curaDanoEfetivo: 0.10,
    efeitos: [
      ['atordoamento', 1], ['sangramento', 2], ['veneno', 2], ['queimadura', 2], ['silencio', 1],
    ].map(([id, turnos]) => ({ id, turnos, chance: 0.5, chanceFixa: true })),
  } : u.especie === 'Nebulimperatriz' ? {
    ...deClasse.suporte, id: ID_VEU_ESTELAR, nome: 'Véu Estelar da Imperatriz',
    // Conserva a cura familiar do grupo. O escudo é só dela, por 3 turnos próprios:
    // 10% do HP máximo dela + 60% do ATQ efetivo (decisão do usuário, 11/12/2026).
    // Enquanto absorve um golpe direto, 50% de chance de envenenar quem a acertou.
    escudo: 0.10, escudoAtk: 0.60, escudoTurnos: 3, escudoSoConjurador: true,
    venenoAoAbsorver: Object.freeze({ id: 'veneno', turnos: 3, chance: 0.5, chanceFixa: true }),
  } : deClasse[classe];
  // Visual pelo elemento (T1–T4): clipe e ícone das artes do usuário; Abyssar mantém uma Suprema própria.
  const arte = temVisualOriginalNebulimperatriz(u) ? ARTE_VEU_ESTELAR : arteSupremaElemental({ especie: u.especie, elemento: u.elemento, classe, tier: u.tier, tipo: hab.tipo });
  const poder = u.especie === 'Abyssar' ? hab : melhorarKitPelaForma([hab], { forma: u.formaFase, classe })[0];
  // Provisório (17/12/2026): no Brasinha elétrico, a suprema tem 50% de chance de atordoar por 1 turno.
  const atordoa = u.especie === 'Brasinha' && u.elemento === 'eletrico' ? { efeitos: [{ id: 'atordoamento', turnos: 1, chance: 0.5 }] } : {};
  u.kit = [...kit, { ...comum, ...poder, ...atordoa, ...(arte ? { arteSuprema: arte } : {}) }];
  u.supremaMini = { ataques: 0, recarga: 0 };
}

export function estadoSupremaMini(u) {
  const s = u.supremaMini;
  if (!s) return null;
  const faltamAtaques = ATAQUES_PARA_LIBERAR - s.ataques;
  return { faltamAtaques, recarga: s.recarga, liberada: faltamAtaques === 0 && s.recarga === 0 };
}

export function concluirTurnoSupremaMini(u, { ataque = false, usou = false } = {}) {
  const s = u.supremaMini;
  if (!s) return;
  if (usou) s.recarga = RECARGA;
  else if (s.recarga > 0) s.recarga -= 1;
  else if (ataque && s.ataques < ATAQUES_PARA_LIBERAR) s.ataques += 1;
}

// Death Time adianta um único turno da própria Suprema, inclusive na primeira carga.
export function adiantarSupremaMini(u, turnos) {
  const s = u.supremaMini;
  if (!s || !turnos) return;
  if (s.recarga > 0) s.recarga = Math.max(0, s.recarga - turnos);
  else s.ataques = Math.min(ATAQUES_PARA_LIBERAR, s.ataques + turnos);
}
