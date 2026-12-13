import { NOME_ELEMENTO } from '../core.js';
import { ELEMENTO_DA_ESPECIE } from '../species.js';
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { pref } from './regiao1-sfx.js';

const PALETAS = Object.freeze({
  fogo: ['#fc7846','#872c19'], agua: ['#49bcf7','#1549a1'], planta: ['#75ce69','#21562e'],
  terra: ['#d89557','#634023'], luz: ['#ffdf70','#946119'], trevas: ['#8f5cb5','#321b55'],
  neutro: ['#b6c3cd','#515c69'], lutador: ['#e95764','#862b3f'], voador: ['#a7c7ff','#376b9a'],
  veneno: ['#acd34c','#436127'], psiquico: ['#e578e0','#662684'], inseto: ['#d2cf56','#575822'],
  pedra: ['#cbab83','#625344'], fantasma: ['#8d90e5','#424471'], eletrico: ['#ffe040','#997310'],
  gelo: ['#9ceff3','#23788c'], dragao: ['#e96eac','#672852'], aco: ['#a2b4d2','#364967'], fada: ['#ff9bb6','#9b4662'],
});
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function visualOvo(ovo) {
  const tem = (k) => Object.hasOwn(PALETAS, k);
  const normalizar = (v) => {
    const k = String(v ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    return k === 'sombra' || k === 'noturno' ? 'trevas' : k === 'diurno' ? 'luz' : k === 'normal' ? 'neutro' : k;
  };
  // N151 — os dinossauros do ovo do Passe não estão em ELEMENTO_DA_ESPECIE;
  // sem o fallback do catálogo do Passe o ovo mostrava "Elemento desconhecido".
  const canonico = Object.hasOwn(ELEMENTO_DA_ESPECIE, ovo?.especie) ? ELEMENTO_DA_ESPECIE[ovo.especie]
      : dinossauroDoPasse(ovo?.especie)?.elemento || null;
  const explicito = normalizar(ovo?.elemento);
  const elemento = tem(canonico) ? canonico : tem(explicito) ? explicito : null;
  const shiny = ovo?.shiny === true || ovo?.brilhante === true;
  const nomeElemento = elemento ? NOME_ELEMENTO[elemento] : 'Elemento desconhecido';
  const [cor, sombra] = PALETAS[elemento || 'neutro'];
  return { elemento, shiny, nomeElemento, cor, sombra, rotulo: `Ovo${shiny ? ' Brilhante' : ''} · ${nomeElemento}` };
}

export function renderIconeOvo(ovo, { tamanho = 42, decorativo = false } = {}) {
  const { elemento, shiny, cor, sombra, rotulo } = visualOvo(ovo);
  const px = Math.max(22, Math.min(220, Math.floor(Number(tamanho) || 42)));
  return `<span data-cw-ovo="${elemento || 'desconhecido'}"${shiny ? ' data-cw-ovo-shiny' : ''} ${decorativo ? 'aria-hidden="true"' : `role="img" aria-label="${esc(rotulo)}"`} style="--ovo-tamanho:${px}px;--ovo-cor:${cor};--ovo-sombra:${sombra}"><span class="cw-ovo-casca"></span></span>`;
}

export function garantirEstiloOvos() {
  if (typeof document === 'undefined') return;
  document.documentElement.toggleAttribute('data-cw-ovos-reduzir', pref.reduzir);
  if (document.getElementById('cw-ovo-ui-css')) return;
  const css = document.createElement('style');
  css.id = 'cw-ovo-ui-css';
  css.textContent = `
@property --cw-ovo-angulo{syntax:"<angle>";inherits:false;initial-value:0deg}
[data-cw-ovo]{display:inline-grid;place-items:center;flex:none;width:var(--ovo-tamanho);height:var(--ovo-tamanho);position:relative;isolation:isolate;vertical-align:middle}
.cw-ovo-casca{position:absolute;inset:5% 16% 7%;border-radius:50% 50% 47% 47%/63% 63% 37% 37%;
  border:1px solid #f3faff82;box-sizing:border-box;background:
  radial-gradient(ellipse at 33% 24%,#fff9 0,transparent 28%),
  linear-gradient(145deg,var(--ovo-cor) 20%,var(--ovo-sombra) 93%);
  box-shadow:inset -2px -4px 8px #0004,0 2px 4px #0704149e}
.cw-ovo-casca::after{content:"";position:absolute;inset:9% 8%;border-radius:inherit;background:radial-gradient(circle at 27% 28%,#fff8 0 2%,transparent 4%),radial-gradient(circle at 66% 44%,#fff6 0 3%,transparent 5%),radial-gradient(circle at 40% 69%,#fff4 0 3%,transparent 5%);pointer-events:none}
[data-cw-ovo-shiny]::before{content:"";position:absolute;inset:0 10% 2%;border-radius:50% 50% 48% 48%/63% 63% 37% 37%;z-index:-1;background:conic-gradient(from var(--cw-ovo-angulo,0deg),#ff759f,#ffc074,#fff08c,#8ff0a3,#64deff,#9a9dff,#ef91ff,#ff759f);filter:drop-shadow(0 0 3px #f4b4ff);animation:cw-ovo-arco 4.75s linear infinite}
@keyframes cw-ovo-arco{to{--cw-ovo-angulo:360deg}}
[data-cw-ovos-reduzir] [data-cw-ovo-shiny]::before{animation:none}
@media(prefers-reduced-motion:reduce){[data-cw-ovo-shiny]::before{animation:none!important}}
`;
  document.head.append(css);
}
