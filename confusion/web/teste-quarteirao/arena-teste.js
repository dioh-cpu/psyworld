import { criarTelaBatalha } from './regiao1-batalha-tela.js';
import { inimigosAnimadosDaArena } from './arena-teste-inimigos.js';
import { temIdleArenaF1 } from './regiao1-idles-cap1-r2.js';
import { entradasCodex, entradasCodexComEvolucoes } from './regiao1-codex-ui.js';
import { resolverAnimacaoArena } from './regiao1-poses.js';
import { formaEfetiva } from './regiao1-progressao.js';
import { marcarBrilhante } from './regiao1-brilhante.js';
import { arteVisualInicial, shinyInicialComArtePropria, elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';
import { NOME_ELEMENTO } from '../core.js';

const previa = (nome, slug, forma = 3) => ({
  nome, arte: `assets/confusion/animacoes/${slug}-f${forma}/perfil.webp`, formaOrigem: forma, prototipo: true,
});
const novidades = [
  previa('Corvessério', 'corvesserio'), previa('Coffrimorde', 'coffrimorde'),
  ...[['Cortujim', 'cortujim'], ['Cascovera', 'cascovera'],
    ['Carvalhópio', 'carvalhopio'], ['Carvalhópio Oracular', 'carvalhopio-oracular']]
    .map(([nome, slug], i) => ({ nome, arte: `assets/confusion/animacoes/corujas-de-casca/${slug}.webp`,
      formaOrigem: i + 1, prototipo: true })),
];
const canonico = entradasCodex({});
const catalogo = [...novidades, ...entradasCodexComEvolucoes(canonico).flatMap((e) =>
  e.formas?.length > 1 ? e.formas.map((f) => ({ ...e, nomeCanonico: e.nome,
    nome: f.nome || e.nome, arte: f.arte, formaOrigem: f.indice + 1 })) : [e]
)].map((e, i) => ({ ...e, chave: String(i), forma: e.formaOrigem ?? formaEfetiva(e.nomeCanonico || e.nome) }));
const q = (s) => document.querySelector(s);
const busca = q('#busca'), select = q('#onirico'), sprite = q('#sprite'), iniciar = q('#iniciar'), estado = q('#estado');
const opcaoBrilhante = q('#opcao-brilhante'), brilho = q('#brilhante');
const tela = criarTelaBatalha();
const menu = q('main');
function voltarAoSeletor() {
  if (!tela.ativa()) return;
  troca = true;
  tela.fechar(false);
}
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || ev.defaultPrevented || !tela.ativa()) return;
  // O primeiro Escape pertence ao dialog nativo, não à Arena.
  if (q('#tela-batalha dialog[open]')) return;
  ev.preventDefault();
  voltarAoSeletor();
});
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
const elemento = (e) => NOME_ELEMENTO[e.elemento] || 'Normal';
const atual = () => select.value === '' ? null : catalogo[Number(select.value)];
const permiteBrilhante = (e) => ['Nebulimperatriz', 'Brasinha', 'Sementil', 'Gotalume'].includes(e?.nomeCanonico || e?.nome);
const permiteVisualInicial = (e) => ['Brasinha', 'Sementil', 'Gotalume'].includes(e?.nomeCanonico || e?.nome) && e.forma === 1;
// Nos iniciais, Brilhante é a roupa Shiny (Brasinha azul, Gotalume roxa
// Fantasma, Sementil psíquico): marcar Brilhante veste o Shiny, e escolher
// Normal ou Grátis no visual desmarca o Brilhante.
const visualEscolhido = (e) => (permiteBrilhante(e) && brilho.checked ? 'shiny' : q('#visual-inicial').value);
const marcar = () => {
  const e = atual();
  iniciar.disabled = !e;
  opcaoBrilhante.hidden = !permiteBrilhante(e);
  brilho.disabled = !permiteBrilhante(e);
  q('#opcao-visual-inicial').hidden = !permiteVisualInicial(e);
  q('#nome').textContent = e ? `${e.nome} · F${e.forma}` : '';
  // A prévia acompanha as opções: visual do inicial (normal/grátis) e
  // Brilhante marcado mostram a cor escolhida no sprite, não só na batalha.
  // Shiny de inicial com arte própria mostra essa arte, sem filtro por cima.
  const brilhantePrevia = Boolean(e && permiteBrilhante(e) && brilho.checked);
  const individuoPrevia = e && permiteVisualInicial(e)
    ? { especie: e.nomeCanonico || e.nome, formaFase: e.forma,
        visualInicial: visualEscolhido(e), brilhante: brilhantePrevia }
    : null;
  // A roupa do inicial define o elemento (Gotalume Shiny = Fantasma).
  const roupa = individuoPrevia && elementoDaRoupaInicial(individuoPrevia);
  const nomeElemento = roupa ? (NOME_ELEMENTO[roupa] || elemento(e)) : (e ? elemento(e) : '');
  q('#nota').textContent = e ? (e.prototipo ? 'Arte nova · atributos e golpes provisórios' :
    e.arte ? nomeElemento : `${nomeElemento} · Sem sprite oficial; teste apenas o combate.`) : '';
  const opcaoAtual = select.selectedOptions?.[0];
  if (e && opcaoAtual && !e.prototipo) opcaoAtual.textContent = `${e.nome} · F${e.forma} · ${nomeElemento}`;
  const artePrevia = (individuoPrevia && arteVisualInicial(individuoPrevia)) || e?.arte;
  sprite.hidden = !artePrevia;
  if (artePrevia) sprite.src = `../../../${artePrevia}`; else sprite.removeAttribute('src');
  marcarBrilhante(sprite, e?.nomeCanonico || e?.nome,
    brilhantePrevia && !(individuoPrevia && shinyInicialComArtePropria(individuoPrevia)));
};
const filtrar = () => {
  const termo = norm(busca.value);
  const antes = select.value;
  const itens = catalogo.filter(e => norm(`${e.nome} ${e.nomeCanonico || ''} ${elemento(e)} F${e.forma}`).includes(termo));
  select.replaceChildren(...itens.map(e => new Option(
    `${e.nome} · F${e.forma}${e.prototipo ? ' · Novo' : ' · ' + elemento(e)}`, e.chave)));
  if (itens.some(e=>e.chave===antes)) select.value=antes;
  select.disabled = itens.length === 0;
  q('#contagem').textContent = `${itens.length} de ${catalogo.length} opções`;
  marcar();
};
sprite.addEventListener('error', () => { sprite.hidden = true; });
busca.addEventListener('input', filtrar);
select.addEventListener('change', marcar);
brilho.addEventListener('change', () => {
  const e = atual(), visual = q('#visual-inicial');
  if (permiteVisualInicial(e)) visual.value = brilho.checked ? 'shiny' : (visual.value === 'shiny' ? 'normal' : visual.value);
  marcar();
});
q('#visual-inicial').addEventListener('change', () => {
  if (permiteVisualInicial(atual()) && permiteBrilhante(atual())) brilho.checked = q('#visual-inicial').value === 'shiny';
  marcar();
});
let marcha = false, troca = false;
iniciar.addEventListener('click', () => {
  const e = atual();
  if (!e || tela.ativa()) return;
  marcha = false;
  troca = false;
  // O Códex pode usar o nome da linhagem. Mantenha o alias F1 do clipe aprovado.
  const usaIdleArena = temIdleArenaF1(e.nome, e.forma);
  const especie = usaIdleArena ? e.nome : (e.nomeCanonico || e.nome);
  const temMarcha = Boolean(resolverAnimacaoArena(especie, 'andar', 'direita', e.forma));
  estado.textContent = '';
  const nv = Math.min(200, Math.max(1, Math.trunc(Number(q('#nivel').value) || 22)));
  q('#nivel').value = nv;
  const regiao = usaIdleArena ? 1 : undefined;
  const visualAliado = permiteVisualInicial(e) ? visualEscolhido(e) : null;
  const inimigos = inimigosAnimadosDaArena(especie, visualAliado);
  tela.abrir({
    titulo: 'Arena de Teste · 1×4', sub: e.nome + (e.prototipo ? ' · Kit provisório' : ''),
    aliados: [{ especie, nivel: nv, formaFase: e.forma, arte: e.arte || undefined,
      ...(permiteBrilhante(e) && brilho.checked ? { brilhante: true } : {}),
      ...(permiteVisualInicial(e) ? { visualInicial: visualAliado } : {}) }],
    inimigos, regiao, campanhaMini: true, previaHudMini302: true, arenaDeTeste: true, auto: false, semente: 421, semShiny: true,
    resultadoDireto: true, autoContinuar: () => true,
    arena: 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp',
    extraTopo: () => `<button type="button" data-ver-marcha="1" aria-pressed="${marcha}" ${temMarcha ? '' : 'disabled'}>${temMarcha ? (marcha ? 'Ver Idle' : 'Ver caminhada') : 'Sem caminhada'}</button><button type="button" data-trocar-onirico="1">Selecionar outros Oníricos</button>`,
    onBotao(ds, { render }) {
      if (ds.trocarOnirico) { voltarAoSeletor(); return true; }
      if (!temMarcha && ds.verMarcha) return true;
      if (!ds.verMarcha) return false;
      const unidade = document.querySelector('#tela-batalha .un.a');
      if (!unidade?._anim) return true;
      const proxima = !marcha;
      if (unidade._anim.definirAcao(proxima ? 'andar' : 'idle')) { marcha = proxima; render(); }
      else if (proxima) { const b = q('[data-ver-marcha]'); if (b) b.textContent = 'Sem clipe de caminhada'; }
      return true;
    },
    onFim(venceu) {
      menu.inert = false;
      estado.textContent = troca ? 'Escolha outro Onírico para lutar.' : (venceu ? 'Vitória de teste.' : 'Derrota de teste.');
      (troca ? busca : iniciar).focus();
    },
  });
  menu.inert = true;
  q('[data-trocar-onirico]')?.focus({ preventScroll: true });
});
const parametros = new URLSearchParams(location.search);
busca.value = parametros.get('onirico') || '';
brilho.checked = parametros.getAll('shiny').join(',') === '1';
filtrar();
if (brilho.checked && permiteVisualInicial(atual())) { q('#visual-inicial').value = 'shiny'; marcar(); }
