// Carteira separada de Pó Único e dos fragmentos das linhagens.
// O custo e o crédito das fontes dependem de configuração explícita.
const campo = 'fragmentosUniversais';
const objeto = v => v && typeof v === 'object' && !Array.isArray(v);
const natural = n => Number.isSafeInteger(n) && n >= 0;

export const ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS = Object.freeze({
  Ignaraz: 'ignavor',
  Florivel: 'brotavel',
  Vaelirion: 'vaelith',
  Noctarion: 'noctarn',
  'Helíssio': 'solarin',
});

const legadas = Object.freeze({
  ignavor: ['brasinha','ignavor','ignaraz'],
  brotavel: ['sementil','brotavel','florivel'],
  vaelith: ['gotalume','vaelith','vaelirion'],
  noctarn: ['penumbrio','noctarn','noctarion'],
  solarin: ['solinho','solarin','helissio'],
});
const slug = texto => String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function saldoFragmentosArmaUniversais(save) {
  const n = save?.idle?.armasUnicas?.[campo];
  return natural(n) ? n : 0;
}

// Torre Única e Banner Semanal devem chamar esta mesma entrada, só depois
// das respectivas validações de luta/sorteio. Não escolhe quantidade ou chance.
export function creditarFragmentosArmaUniversais(save, quantidade) {
  const idle = save?.idle, armas = idle?.armasUnicas;
  if (!objeto(idle) || (armas !== undefined && !objeto(armas)) ||
      !natural(quantidade) || quantidade < 1 ||
      (armas && Object.hasOwn(armas, campo) && !natural(armas[campo]))) {
    return { ok: false, motivo: 'Crédito de fragmentos universais inválido.' };
  }
  const saldo = saldoFragmentosArmaUniversais(save) + quantidade;
  if (!natural(saldo)) return { ok: false, motivo: 'Limite do saldo universal atingido.' };
  (armas ?? (idle.armasUnicas = {}))[campo] = saldo;
  return { ok: true, quantidade, saldo };
}

// Pagamento separado da forja legada e do resgate por Orbes. Nunca equipa
// automaticamente, gasta Pó/fragmentos por linhagem ou recria uma arma possuída.
export function resgatarArmaComFragmentosUniversais(save, especieFinal, { custo } = {}) {
  const falha = motivo => ({ ok: false, motivo });
  if (!natural(custo) || custo < 1) return falha('O custo do resgate universal ainda não foi definido.');
  if (!Object.hasOwn(ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS, especieFinal)) return falha('Esta forma não tem resgate universal.');
  const linhagem = ARMAS_FINAIS_FRAGMENTOS_UNIVERSAIS[especieFinal];
  const armas = save?.idle?.armasUnicas;
  if (!objeto(armas) || !natural(armas[campo]) || armas[campo] < custo) {
    return falha('Fragmentos universais insuficientes.');
  }
  const possuiFormaFinal = [save.idle.equipe, save.idle.banco].some(lista => Array.isArray(lista) &&
    lista.some(u => u?.especie === especieFinal && (u.formaFase == null || Number(u.formaFase) === 3)));
  if (!possuiFormaFinal) return falha('Obtenha esta forma final antes de resgatar sua arma.');
  const possuidas = armas.possuidas;
  if (possuidas !== undefined && !objeto(possuidas)) return falha('Inventário de armas inválido.');
  if (possuidas && Object.keys(possuidas).some(k => legadas[linhagem].includes(slug(k)))) {
    return falha('A arma desta linhagem já foi obtida.');
  }
  (possuidas ?? (armas.possuidas = {}))[linhagem] = { reforco: 0, viaNivel100: false };
  armas[campo] -= custo;
  return { ok: true, especieFinal, linhagem, custo, saldo: armas[campo] };
}
