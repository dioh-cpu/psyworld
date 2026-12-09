import { FAB } from './regiao1-exp-dados.js';

const mapa = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const ARTES_OFICINA = {
  tonico: 'tonico', racao: 'racao', torta: 'torta', tonico_concentrado: 'tonico-concentrado', pocao_xp_p: 'elixir',
};
const arte = id => `../../../assets/confusion/interface/expansao1/itens/${id}.webp`;
const saldoVisivel = entradas => Object.entries(mapa(entradas) ? entradas : {})
  .filter(([id, qtd]) => id && Number.isSafeInteger(Number(qtd)) && Number(qtd) > 0);

export function itensFazendaOficinaMochila(save) {
  const ativo = save?.idle?.exp?.fab, legado = save?.idle?.estrategia?.fab;
  // Não somar os dois caminhos: saldos espelhados antigos não são outra carteira.
  const estoque = mapa(ativo) ? ativo : mapa(legado) ? legado : {};
  const mats = saldoVisivel(estoque.materiais).map(([id, qtd]) => {
    const def = Object.hasOwn(FAB.materiais, id) ? FAB.materiais[id] : null;
    return { nome: def?.nome || `${id[0].toUpperCase()}${id.slice(1)}`, cat: 'Material', qtd: Number(qtd),
      desc: 'Recurso da Fazenda e Caçadas usado em contratos da Guilda e receitas da Oficina.', ic: def ? arte(id) : '' };
  });
  const itensOf = saldoVisivel(estoque.gestao?.itens).map(([id, qtd]) => {
    const def = Object.hasOwn(FAB.gestao.itens, id) ? FAB.gestao.itens[id] : null;
    const imagem = Object.hasOwn(ARTES_OFICINA, id) ? arte(ARTES_OFICINA[id]) : '';
    return { nome: def?.nome || id.replace(/_/g, ' '), cat: 'Oficina', qtd: Number(qtd),
      desc: def?.uso || 'Consumível produzido na Oficina para Calabouço, Crise ou contratos.', ic: imagem };
  });
  return [...mats, ...itensOf];
}
