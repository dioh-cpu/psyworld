import { NOME_ELEMENTO } from '../core.js';

const UI_ELEMENTOS = Object.freeze({
  fogo: '#ffa187', agua: '#91d4ff', planta: '#b3eaa0', terra: '#ffb580',
  luz: '#ffe292', trevas: '#d9b5ff', neutro: '#e9edf4', lutador: '#ffa6aa',
  voador: '#c4dbff', veneno: '#d7f28b', psiquico: '#efbaff', inseto: '#f1e18b',
  pedra: '#e3b98c', fantasma: '#cdc7ff', eletrico: '#ffe982', gelo: '#a8edf5',
  dragao: '#ffa8dd', aco: '#bdd3ef', fada: '#ffc1d8',
});
const BASE = '../../../assets/confusion/interface/';
export function apresentacaoElemento(elemento) {
  const chave = String(elemento || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const k = chave === 'sombra' ? 'trevas' : Object.hasOwn(UI_ELEMENTOS, chave) ? chave : 'neutro';
  return { nome: NOME_ELEMENTO[k], cor: UI_ELEMENTOS[k], icone: BASE + (k === 'neutro'
    ? 'menus-v1/ficha/sonho-neutro.png'
    : `feedback-rodada/elementos-glamour/individuais/${k}.png`) };
}
export function marcaElemento(elemento) {
  const v = apresentacaoElemento(elemento);
  return `<span class="marca-elemento"><img class="icone-elemento" src="${v.icone}" alt="">${v.nome}</span>`;
}
