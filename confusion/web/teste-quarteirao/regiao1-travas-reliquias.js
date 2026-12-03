const BASE_TRAVA = Object.freeze({ comum: 5, incomum: 10, rara: 20, epica: 40, lendaria: 80, mitica: 150 });

export function custoTravaSecundario(reliquia) {
  let custo = BASE_TRAVA[reliquia?.raridade] ?? BASE_TRAVA.comum;
  for (const sec of (reliquia?.secundarios || [])) {
    if (sec?.trancado === true) custo = Math.ceil(custo * 26 / 10);
  }
  return custo;
}

export function saldoMoedasTravaReliquia(save) {
  return Math.max(0, Math.floor(Number(save?.idle?.calaboucos?.moedas) || 0));
}

export function definirTravaSecundarioReliquia(save, relId, indice, trancado) {
  if (!Number.isInteger(indice) || indice < 0 || typeof trancado !== 'boolean') return { ok: false, motivo: 'Atributo secundário inválido.' };
  const item = save?.idle?.reliquias?.bolsa?.find(x => x.id === relId);
  const sec = item?.secundarios?.[indice];
  if (!sec) return { ok: false, motivo: 'Atributo secundário não encontrado.' };
  if ((sec.trancado === true) === trancado) return { ok: true, alterou: false, custo: 0 };
  if (!trancado) {
    delete sec.trancado;
    return { ok: true, alterou: true, custo: 0 };
  }
  const custo = custoTravaSecundario(item);
  const saldo = saldoMoedasTravaReliquia(save);
  if (saldo < custo) return { ok: false, motivo: `Moedas de calabouço insuficientes (${saldo}/${custo}).` };
  save.idle.calaboucos.moedas = saldo - custo;
  sec.trancado = true;
  return { ok: true, alterou: true, custo };
}
