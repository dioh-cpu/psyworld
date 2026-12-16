// Palco da Equipe: escolhe a maior área livre do painel "Onírico selecionado"
// para a arte do Onírico, sem passar das bordas nem ficar por baixo dos
// espaços de Relíquia (Coroa, Amuleto, Anel, Talismã).
//
// O tamanho no menu segue o espaço do painel, não a escala de batalha por porte.
// Candidatas: a coluna entre os espaços (altura inteira) e as faixas de largura
// inteira acima e abaixo deles. Vence a que deixa a silhueta maior: um Onírico
// comprido (Gotalume) cresce na faixa larga, um alto na coluna do meio.

const area = (x0, y0, x1, y1, nome) => ({ nome, x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) });

/**
 * @param {{x0:number,y0:number,x1:number,y1:number}} palco área útil do painel (coordenadas da página)
 * @param {{left:number,top:number,right:number,bottom:number}[]} espacos caixas dos espaços de Relíquia
 * @param {{x0:number,y0:number,x1:number,y1:number,proporcao:number}} silhueta fração do quadro com alfa e largura/altura do quadro
 * @param {number} folga distância mínima até os espaços, em px
 * @returns {{nome:string,x:number,y:number,w:number,h:number,escala:number}|null}
 */
export function escolherCaixaPalco(palco, espacos, silhueta, folga = 6) {
  if (!palco || !silhueta) return null;
  const bw = (silhueta.x1 - silhueta.x0) * silhueta.proporcao, bh = silhueta.y1 - silhueta.y0;
  if (!(bw > 0) || !(bh > 0)) return null;
  const meio = (palco.x0 + palco.x1) / 2;
  const caixas = (espacos || []).filter((e) => e && e.right > e.left && e.bottom > e.top);
  const candidatas = [];
  if (!caixas.length) candidatas.push(area(palco.x0, palco.y0, palco.x1, palco.y1, 'inteiro'));
  else {
    const esq = caixas.filter((e) => (e.left + e.right) / 2 < meio);
    const dir = caixas.filter((e) => (e.left + e.right) / 2 >= meio);
    const x0 = esq.length ? Math.max(...esq.map((e) => e.right)) + folga : palco.x0;
    const x1 = dir.length ? Math.min(...dir.map((e) => e.left)) - folga : palco.x1;
    candidatas.push(area(Math.max(palco.x0, x0), palco.y0, Math.min(palco.x1, x1), palco.y1, 'centro'));
    const topo = Math.min(...caixas.map((e) => e.top)) - folga;
    const base = Math.max(...caixas.map((e) => e.bottom)) + folga;
    candidatas.push(area(palco.x0, base, palco.x1, palco.y1, 'abaixo'));
    candidatas.push(area(palco.x0, palco.y0, palco.x1, topo, 'acima'));
  }
  let melhor = null;
  for (const c of candidatas) {
    if (c.w < 1 || c.h < 1) continue;
    const escala = Math.min(c.h / bh, c.w / bw);
    if (!melhor || escala > melhor.escala + 0.5) melhor = { ...c, escala };
  }
  return melhor;
}
