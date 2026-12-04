// Numeração do Códex: cada linha evolutiva em sequência (forma 1, 2 e 3 lado a lado).
// #001–#009 são as três linhas iniciais; depois as outras linhas, as espécies avulsas e, por fim, as F4 do Beta.
import { LINHAS, LINHAS_REINOS } from '../species.js';

const INICIAIS = ['ignavor', 'vaelith', 'brotavel'];
const formasDaLinha = (l) => [l.inicial, l.atual, l.evolucao].filter(Boolean);

export function ordemCodex(entradas) {
  const porNome = new Map(entradas.map((e) => [e.nome, e]));
  const usados = new Set(), ordem = [];
  const pegar = (nome) => { const e = porNome.get(nome); if (e && !usados.has(e)) { usados.add(e); ordem.push(e); } };
  const linhas = [
    ...INICIAIS.map((id) => LINHAS.find((l) => l.id === id)).filter(Boolean),
    ...LINHAS.filter((l) => !INICIAIS.includes(l.id)),
    ...LINHAS_REINOS,
  ];
  for (const l of linhas) formasDaLinha(l).forEach(pegar);
  // Linhas expandidas em cards (formas legadas e de Halloween): a forma 1 puxa as seguintes.
  const restantes = entradas.filter((e) => !usados.has(e) && !e.beta);
  for (const e of restantes) {
    if (usados.has(e)) continue;
    const linha = e.nomeCanonico ? entradas.filter((x) => x.nomeCanonico === e.nomeCanonico).sort((a, b) => a.formaOrigem - b.formaOrigem) : [e];
    for (const x of linha) if (!usados.has(x)) { usados.add(x); ordem.push(x); }
  }
  // F4 do Beta na ordem do calendário semanal.
  for (const e of entradas.filter((x) => !usados.has(x)).sort((a, b) => (a.ordemBeta ?? 0) - (b.ordemBeta ?? 0))) { usados.add(e); ordem.push(e); }
  return ordem.map((e, i) => ({ ...e, id: i + 1 }));
}
