import { ARTE_DA_ESPECIE, CLASSE_DA_ESPECIE, ELEMENTO_DA_ESPECIE, ESPECIES } from '../species.js';
import { NEBULIMPERATRIZ } from './regiao1-banner-semanal-nebulimperatriz-dados.js';
import { LINHAGENS_HW, EDICAO } from './regiao1-halloween-dados.js';
import { eventoAtivo } from './regiao1-halloween-regras.js';
import { poolBanner } from './regiao1-exp-regras.js';
import { estrelasIniciais } from './regiao1-progressao.js';
import { consumirOrbeBanner, saldoOrbeBanner } from './regiao1-orbes-banner.js';

export const CATEGORIAS_LOJA_ORBES = Object.freeze(['semanal', 'sazonal']);
export const ROTULO_ORBE = Object.freeze({ semanal: 'Orbe Semanal', sazonal: 'Orbe Sazonal' });
// Somente manifestos de rodadas publicadas, encerradas e aprovadas para resgate.
// Nenhum manifesto passado foi registrado na Lab. Arte, rascunho ou nome antigo
// não bastam para liberar uma espécie. Datas dos registros incluem offset.
export const HISTORICO_APROVADO_ORBES = Object.freeze([]);
const idValido = valor => typeof valor === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(valor);
const registro = valor => valor && typeof valor === 'object' && !Array.isArray(valor);
const permanente = new Set(poolBanner().map(x => x.especie));

function destaquesAtivos(agoraMs) {
  return new Set([NEBULIMPERATRIZ, ...(eventoAtivo(new Date(agoraMs), EDICAO)
    ? LINHAGENS_HW.map(x => x.especie) : [])]);
}

export function listarCatalogoOrbes(agoraMs = Date.now(), historico = HISTORICO_APROVADO_ORBES) {
  if (!Number.isFinite(agoraMs) || !Array.isArray(historico)) return [];
  const ativos = destaquesAtivos(agoraMs), vistos = new Set(), itens = [];
  for (const edicao of historico) {
    if (!registro(edicao)) continue;
    const { id, categoria, nome, encerrouEm, aprovado, exclusivos } = edicao;
    const fim = typeof encerrouEm === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(encerrouEm) ? Date.parse(encerrouEm) : NaN;
    if (aprovado !== true || !idValido(id) || !CATEGORIAS_LOJA_ORBES.includes(categoria)
      || typeof nome !== 'string' || !nome.trim() || !Number.isFinite(fim) || fim > agoraMs || !Array.isArray(exclusivos)) continue;
    for (const exclusivo of exclusivos) {
      if (!registro(exclusivo)) continue;
      const { chave, especie, tier } = exclusivo;
      if (!idValido(chave) || !Object.hasOwn(ESPECIES, especie) || !Number.isInteger(tier)
        || tier < 1 || tier > 6 || ativos.has(especie) || permanente.has(especie)) continue;
      const ofertaId = `${id}:${chave}`;
      if (vistos.has(ofertaId)) continue;
      vistos.add(ofertaId);
      itens.push({ id: ofertaId, categoria, especie, tier, edicao: id, nomeEdicao: nome,
        elemento: ELEMENTO_DA_ESPECIE[especie], classe: CLASSE_DA_ESPECIE[especie], arte: ARTE_DA_ESPECIE[especie] });
    }
  }
  return itens;
}

export function proximaOperacaoLojaOrbes(save) {
  const n = save?.idle?.exp?.ultimaOperacaoLojaOrbes;
  return Number.isSafeInteger(n) && n >= 0 ? n + 1 : 1;
}

// O catálogo da operação é fixado pelo serviço, não pelo DOM nem pelo save.
export function criarResgateLojaOrbes({ historico = HISTORICO_APROVADO_ORBES, agora = Date.now } = {}) {
  return function resgatar(save, ofertaId, categoria, operacao) {
    const falhar = motivo => ({ ok: false, motivo });
    if (!CATEGORIAS_LOJA_ORBES.includes(categoria)) return falhar('Categoria de Orbe inválida.');
    if (!Number.isSafeInteger(operacao) || operacao !== proximaOperacaoLojaOrbes(save)) {
      return falhar('Este resgate já foi processado ou expirou. Selecione novamente.');
    }
    const item = listarCatalogoOrbes(agora(), historico).find(x => x.id === ofertaId && x.categoria === categoria);
    if (!item) return falhar('Este exclusivo não está disponível nesta categoria.');
    if (!saldoOrbeBanner(save, categoria)) return falhar(`Você precisa de 1 ${ROTULO_ORBE[categoria]}.`);
    const idle = save?.idle;
    if (!registro(idle) || !registro(idle.exp) || (idle.equipe !== undefined && !Array.isArray(idle.equipe))) {
      return falhar('Não foi possível acessar a equipe. Nenhum Orbe foi usado.');
    }
    const equipe = idle.equipe || [];
    if (!Object.isExtensible(equipe) || !Object.isExtensible(idle.exp) || !Object.isExtensible(idle)) {
      return falhar('Não foi possível alterar a equipe. Nenhum Orbe foi usado.');
    }
    const usados = new Set([...(equipe || []), ...(Array.isArray(idle.banco) ? idle.banco : [])].map(m => m?.uid));
    let uid = `orbe-${operacao}`;
    for (let i = 1; usados.has(uid); i++) uid = `orbe-${operacao}-${i}`;
    const membro = { uid, especie: item.especie, tier: item.tier, raridade: item.tier, nivel: 1, xp: 0,
      forma: 'natural', formaFase: 1, shiny: false, estrelas: estrelasIniciais(categoria === 'sazonal' ? 'bannerHW' : 'banner'),
      elemento: item.elemento, classe: item.classe, ...(item.arte && { arte: item.arte }),
      cadencia: categoria, exclusivoBanner: true, origem: 'banner', fonteBanner: item.edicao };
    equipe.push(membro);
    if (!consumirOrbeBanner(save, categoria)) {
      equipe.pop();
      return falhar('Saldo de Orbes mudou. Nenhum resgate foi registrado.');
    }
    idle.equipe = equipe;
    idle.exp.ultimaOperacaoLojaOrbes = operacao;
    return { ok: true, membro, item, saldo: saldoOrbeBanner(save, categoria) };
  };
}

export const resgatarLojaOrbes = criarResgateLojaOrbes();
