import { criarTelaBatalha } from './regiao1-batalha-tela.js';
import { entradasCodex, entradasCodexComEvolucoes } from './regiao1-codex-ui.js';
import { formaEfetiva } from './regiao1-progressao.js';
import { NOME_ELEMENTO } from '../core.js';

const previa = (nome, slug) => ({
  nome, arte: `assets/confusion/animacoes/${slug}-f3/perfil.webp`, formaOrigem: 3, prototipo: true,
});
const novidades = [previa('Corvessério', 'corvesserio'), previa('Coffrimorde', 'coffrimorde')];
const canonico = entradasCodex({});
const catalogo = [...novidades, ...entradasCodexComEvolucoes(canonico).flatMap((e) =>
  e.formas?.length > 1 ? e.formas.map((f) => ({ ...e, nomeCanonico: e.nome,
    nome: f.nome || e.nome, arte: f.arte, formaOrigem: f.indice + 1 })) : [e]
)].map((e, i) => ({ ...e, chave: String(i), forma: e.formaOrigem ?? formaEfetiva(e.nomeCanonico || e.nome) }));
const q = (s) => document.querySelector(s);
const busca = q('#busca'), select = q('#onirico'), sprite = q('#sprite'), iniciar = q('#iniciar'), estado = q('#estado');
const tela = criarTelaBatalha();
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
const elemento = (e) => NOME_ELEMENTO[e.elemento] || 'Normal';
const atual = () => select.value === '' ? null : catalogo[Number(select.value)];
const marcar = () => {
  const e = atual();
  iniciar.disabled = !e;
  q('#nome').textContent = e ? `${e.nome} · F${e.forma}` : '';
  q('#nota').textContent = e ? (e.prototipo ? 'Arte nova · atributos e golpes provisórios' : elemento(e)) : '';
  sprite.hidden = !e?.arte;
  if (e?.arte) sprite.src = `../../../${e.arte}`; else sprite.removeAttribute('src');
};
const filtrar = () => {
  const termo = norm(busca.value);
  const antes = select.value;
  const itens = catalogo.filter(e => norm(`${e.nome} ${e.nomeCanonico || ''} ${elemento(e)} F${e.forma}`).includes(termo));
  select.replaceChildren(...itens.map(e => new Option(
    `${e.nome} · F${e.forma}${e.prototipo ? ' · Novo' : ' · ' + elemento(e)}`, e.chave)));
  if (itens.some(e=>e.chave===antes)) select.value=antes;
  q('#contagem').textContent = `${itens.length} de ${catalogo.length} opções`;
  marcar();
};
sprite.addEventListener('error', () => { sprite.hidden = true; });
busca.addEventListener('input', filtrar);
select.addEventListener('change', marcar);
let marcha = false, troca = false;
iniciar.addEventListener('click', () => {
  const e = atual();
  if (!e || tela.ativa()) return;
  marcha = false;
  troca = false;
  estado.textContent = '';
  const nv = Math.min(200, Math.max(1, Math.trunc(Number(q('#nivel').value) || 22)));
  q('#nivel').value = nv;
  const inimigos = [['Xistolim', 8, 'terra'], ['Tatuveludo', 9, 'terra'], ['Brasinha', 9, 'fogo'], ['Gotalume', 10, 'agua']];
  tela.abrir({
    titulo: 'Arena de Teste · 1×4', sub: e.nome + (e.prototipo ? ' · Kit provisório' : ''),
    aliados: [{ especie: e.nomeCanonico || e.nome, nivel: nv, formaFase: e.forma, arte: e.arte || undefined }],
    inimigos, campanhaMini: true, previaHudMini302: true, auto: false, semente: 421, semShiny: true,
    resultadoDireto: true, autoContinuar: () => true,
    arena: 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp',
    extraTopo: () => `<button type="button" data-ver-marcha="1" aria-pressed="${marcha}">${marcha ? 'Ver Idle' : 'Ver caminhada'}</button><button type="button" data-trocar-onirico="1">Selecionar outros Oníricos</button>`,
    onBotao(ds, { render }) {
      if (ds.trocarOnirico) { troca = true; tela.fechar(false); return true; }
      if (!ds.verMarcha) return false;
      const unidade = document.querySelector('#tela-batalha .un.a');
      if (!unidade?._anim) return true;
      const proxima = !marcha;
      if (unidade._anim.definirAcao(proxima ? 'andar' : 'idle')) { marcha = proxima; render(); }
      else if (proxima) { const b = q('[data-ver-marcha]'); if (b) b.textContent = 'Sem clipe de caminhada'; }
      return true;
    },
    onFim(venceu) {
      estado.textContent = troca ? 'Escolha outro Onírico para lutar.' : (venceu ? 'Vitória de teste.' : 'Derrota de teste.');
      (troca ? busca : iniciar).focus();
    },
  });
});
filtrar();
