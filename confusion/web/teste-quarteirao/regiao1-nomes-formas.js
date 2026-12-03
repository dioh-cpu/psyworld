// Nomes de apresentação; chaves de espécie, inventário, drops e chances continuam canônicos.
import { REINOS } from '../reinos.js';
import { LINHAGENS_HW, formaDoTier } from './regiao1-halloween-dados.js';
import { formaEfetiva } from './regiao1-progressao.js';

const EVOLUCOES = {
  Fanalino: ['Fanalume', 'Fanálion'], Cervomusgo: ['Cervolíquen', 'Cervobosque'],
  'Cobrabúfalo': ['Bufalobra', 'Cornacobra'], Tatuveludo: ['Tatuvelor', 'Tatubastião'], Xistolim: ['Xistomor', 'Xistogarde'],
  'Melifalcão': ['Meligrifo', 'Meligrifão'], 'Lavândria': ['Lavandélia', 'Lavandréia'],
  'Calquélon': ['Calcascudo', 'Calquélorde'], Vesprata: ['Vesprânio', 'Vespimperatriz'], Colmeiro: ['Colmealto', 'Colmerege'],
  Cerifogo: ['Ceribrasa', 'Ceriflama'], 'Âmbarasa': ['Âmbarflama', 'Âmbarforja'],
  'Zunifaísca': ['Zunirraio', 'Zunitorvel'], Trovoresta: ['Trovofronde', 'Trovoburgo'], Voltabelha: ['Voltafavo', 'Voltarrainha'],
  'Falesário': ['Falespinho', 'Falesalado'], Ventassol: ['Ventadouro', 'Ventaurora'], Bronzelo: ['Bronceiro', 'Bronzetitã'], Latonhorn: ['Latoncorno', 'Latonbastião'],
};
export const NOMES_FORMAS_HW = {
  Abobrisco: ['Abobrisco', 'Abobruxo', 'Abobralto'],
  Velalume: ['Velalume', 'Velabrasa', 'Velafantasma'],
  'Mortálio': ['Mortálio', 'Mortéreo', 'Mortuário'],
  Vitrarco: ['Vitrarco', 'Vitraguarda', 'Vitrabastião'],
};
const legadas = new Map();
for (const l of [...REINOS[1].linhagens, ...REINOS[2].linhagens]) {
  if (!Object.hasOwn(EVOLUCOES,l.nome) || legadas.has(l.nome)) continue;
  legadas.set(l.nome, l.formas.map((arte,i) => ({indice:i,nome:i ? EVOLUCOES[l.nome][i-1] : l.nome,arte})));
}
const halloween = new Map(LINHAGENS_HW.filter(l => Object.hasOwn(NOMES_FORMAS_HW,l.especie))
  .map(l => [l.especie,l.arte.map((arte,i)=>({indice:i,nome:NOMES_FORMAS_HW[l.especie][i],arte}))]));
export const formasLegadasComNome = (especie) => legadas.get(especie) || [];
export function formasComNome(especie) {
  return legadas.get(especie) || halloween.get(especie) || [];
}
export function formaExibidaDoIndividuo(m) {
  const formas = formasComNome(m?.especie);
  if (!formas.length) return null;
  const arteDedicada = formas.find(f => f.arte === m.arte);
  if (arteDedicada) return arteDedicada;
  const formaExplicita = Number(m.formaFase);
  const indice = Number.isInteger(formaExplicita) && formaExplicita >= 1 && formaExplicita <= 3
    ? formaExplicita - 1
    : halloween.has(m.especie) ? formaDoTier(m.tierHW ?? m.tier ?? 1) : formaEfetiva(m.especie) - 1;
  return formas[indice] || null;
}
