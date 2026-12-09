import { ELEMENTOS } from '../core.js';
import { fasesDoCapitulo } from './regiao1-mini-capitulos.js';

export function capituloChaveHunt(id) {
  const m = typeof id === 'string' && /^hunt:([1-9]|1[0-2])-([1-9]|1[0-9]|20):([a-z]+)$/.exec(id);
  return m && Number(m[2]) <= fasesDoCapitulo(m[1]) && ELEMENTOS.includes(m[3]) ? m[1] : null;
}

const objeto = v => v && typeof v === 'object' && !Array.isArray(v);
const numeroSeguro = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

export function combinarProgressoHunt(a, b, ondasPorCheckpoint = 10) {
  const checkpoint = Math.floor(Math.max(numeroSeguro(a?.checkpointEndless), numeroSeguro(b?.checkpointEndless)) / ondasPorCheckpoint) * ondasPorCheckpoint;
  const recorde = Math.max(checkpoint, numeroSeguro(a?.recordeEndlessOnda), numeroSeguro(b?.recordeEndlessOnda));
  return { checkpointEndless: checkpoint, recordeEndlessOnda: recorde };
}

export function sanitizarProgressoHunts(atual, fasesLegadas) {
  const resultado = {};
  if (!objeto(atual) && !objeto(fasesLegadas)) return resultado;
  // Migra antes do limite das fases e só avalia chaves da estrutura conhecida.
  // Cada capítulo tem no máximo 20 fases × 19 elementos, abaixo do limite
  // geral de chaves por objeto do save.
  for (let c = 1; c <= 12; c++) {
    const cap = String(c);
    const anterior = atual?.[cap];
    for (let fase = 1; fase <= fasesDoCapitulo(c); fase++) for (const elemento of ELEMENTOS) {
      const id = `hunt:${c}-${fase}:${elemento}`;
      const registro = combinarProgressoHunt(
        objeto(anterior) && Object.hasOwn(anterior, id) ? anterior[id] : null,
        objeto(fasesLegadas) && Object.hasOwn(fasesLegadas, id) ? fasesLegadas[id] : null,
      );
      if (registro.recordeEndlessOnda > 0) (resultado[cap] ||= {})[id] = registro;
    }
  }
  return resultado;
}
