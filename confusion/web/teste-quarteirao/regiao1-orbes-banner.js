// Bônus independente: não entra na tabela de Oníricos nem na garantia.
const categorias = ['semanal', 'sazonal'];
export const CHANCE_ORBE_BANNER = 0.01;
const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const contagem = v => Number.isSafeInteger(v) && v > 0 ? v : 0;

export function normalizarOrbesBanner(v) {
  return Object.fromEntries(categorias.map(t => [t, contagem(objeto(v) && Object.hasOwn(v, t) ? v[t] : 0)]));
}
export function saldoOrbeBanner(save, categoria) {
  const saldo = save?.idle?.exp?.orbesBanner;
  return categorias.includes(categoria) && objeto(saldo) && Object.hasOwn(saldo, categoria) ? contagem(saldo[categoria]) : 0;
}
function mudarSaldo(save, categoria, quantidade) {
  if (!categorias.includes(categoria) || !objeto(save)) return false;
  const novo = saldoOrbeBanner(save, categoria) + quantidade;
  if (!Number.isSafeInteger(novo) || novo < 0) return false;
  const idle = objeto(save.idle) ? save.idle : (save.idle = {});
  const exp = objeto(idle.exp) ? idle.exp : (idle.exp = {});
  exp.orbesBanner = normalizarOrbesBanner(exp.orbesBanner);
  exp.orbesBanner[categoria] = novo;
  return true;
}
export function consumirOrbeBanner(save, categoria) { return mudarSaldo(save, categoria, -1); }
function sorteIndependente() {
  const fonte = globalThis.crypto;
  if (!fonte?.getRandomValues) return Math.random();
  const a = new Uint32Array(1);
  // Descarte a sobra para 100 classes equiprováveis.
  do { fonte.getRandomValues(a); } while (a[0] >= 4294967200);
  return (a[0] % 100) / 100;
}
export function registrarOrbesDaInvocacao(save, categoria, resultados, rng = sorteIndependente) {
  let total = 0;
  if (!categorias.includes(categoria)) return total;
  for (const r of resultados) {
    if (!r || r.ok === false) continue;
    const sorte = rng();
    if (typeof sorte === 'number' && sorte >= 0 && sorte < CHANCE_ORBE_BANNER && mudarSaldo(save, categoria, 1)) {
      r.orbeGanho = true;
      total++;
    }
  }
  return total;
}
