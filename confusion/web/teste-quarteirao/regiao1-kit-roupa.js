// Kit do inicial F1 com a roupa vestida: as habilidades seguem o elemento da
// roupa; força e recarga continuam as do kit. Usado na batalha e na ficha da
// Equipe, para as duas mostrarem o mesmo kit.
// Efeitos de status que acompanham o elemento da roupa (mesma chance e duração):
// - elétrica (provisório, 17/12/2026): queimadura vira paralisia no golpe de alvo
//   único e confusão no golpe em área;
// - fogo (pedido do usuário, 18/12/2026): congelamento vira queimadura;
// - trevas (pedido do usuário, 18/12/2026): queimadura vira sangramento no golpe
//   de alvo único e silêncio no golpe em área.
const TROCA_EFEITO_ROUPA = Object.freeze({
  eletrico: (h, id) => (id === 'queimadura' ? (h.alvo === 'todos' ? 'confusao' : 'paralisia') : id),
  fogo: (h, id) => (id === 'congelamento' ? 'queimadura' : id),
  trevas: (h, id) => (id === 'queimadura' ? (h.alvo === 'todos' ? 'silencio' : 'sangramento') : id),
});
export function kitComElementoDaRoupa(kit, elemento) {
  if (!elemento || !Array.isArray(kit)) return kit;
  const troca = TROCA_EFEITO_ROUPA[elemento];
  return kit.map((h) => {
    if (!h) return h;
    const n = h.elemento && h.elemento !== elemento ? { ...h, elemento } : h;
    if (!troca || !Array.isArray(n.efeitos) || !n.efeitos.some((e) => e && troca(n, e.id) !== e.id)) return n;
    return { ...n, efeitos: n.efeitos.map((e) => (e && troca(n, e.id) !== e.id ? { ...e, id: troca(n, e.id) } : e)) };
  });
}
