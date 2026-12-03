import { pref, tocar } from './regiao1-sfx.js';

export const ehBrilhanteRevelado = item => item?.shiny === true || item?.brilhante === true;

const CSS = `
@property --cw-angulo-moldura-shiny{syntax:"<angle>";inherits:false;initial-value:0deg}
[data-cw-moldura-shiny]{overflow:visible!important}
[data-cw-moldura-shiny]::after{
  content:"";display:block;position:absolute;inset:-3px;border-radius:inherit;border:3px solid #ffb8e7;
  pointer-events:none;box-sizing:border-box;z-index:4;
}
@supports(mask-composite:exclude){
  [data-cw-moldura-shiny]::after{
    border:0;padding:3px;background:conic-gradient(from var(--cw-angulo-moldura-shiny,0deg),#f472b6,#fdba74,#fef08a,#86efac,#67e8f9,#a5b4fc,#d8b4fe,#f472b6);
    mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude;
    animation:cw-moldura-shiny-volta 5s linear infinite;
  }
}
@keyframes cw-moldura-shiny-volta{to{--cw-angulo-moldura-shiny:360deg}}
[data-cw-shiny-reduzir] [data-cw-moldura-shiny]::after,.rv[data-rv-shiny-reduzir] [data-cw-moldura-shiny]::after{animation:none}
.rv-aviso-brilhante{
  position:absolute;bottom:max(4px,env(safe-area-inset-bottom,0px));left:50%;translate:-50% 0;z-index:8;
  max-width:calc(100% - 24px);width:max-content;box-sizing:border-box;margin:0;pointer-events:none;
  color:#fff5fc;background:#251334;border:1px solid #eca7f4;border-radius:9px;padding:3px 10px;
  font:800 clamp(11px,2.4vw,15px)/1.25 system-ui;text-align:center;
}
.rv-aviso-brilhante[hidden]{display:none}
.rv:not([data-rv-shiny-reduzir]) .rv-aviso-brilhante{animation:cw-aviso-shiny-entrada .23s ease-out both}
@keyframes cw-aviso-shiny-entrada{from{opacity:0;translate:-50% 3px}to{opacity:1;translate:-50% 0}}
@media(prefers-reduced-motion:reduce){[data-cw-moldura-shiny]::after,.rv-aviso-brilhante{animation:none!important}}
`;
export function garantirEstiloMolduraShiny() {
  if (typeof document === 'undefined') return;
  document.documentElement.toggleAttribute('data-cw-shiny-reduzir', pref.reduzir);
  if (document.getElementById('cw-moldura-shiny-css')) return;
  const folha = document.createElement('style');
  folha.id = 'cw-moldura-shiny-css';
  folha.textContent = CSS;
  document.head.append(folha);
}

export function criarAvisoBrilhanteRevelacao(palco) {
  garantirEstiloMolduraShiny();
  const aviso = document.createElement('div');
  aviso.className = 'rv-aviso-brilhante';
  aviso.setAttribute('role', 'status');
  aviso.setAttribute('aria-live', 'polite');
  aviso.hidden = true;
  palco.append(aviso);
  let jaAvisou = false;
  return (dado, { ovo = false, som = true } = {}) => {
    if (jaAvisou || !ehBrilhanteRevelado(dado) || !palco.isConnected) return;
    jaAvisou = true;
    palco.toggleAttribute('data-rv-shiny-reduzir', pref.reduzir);
    aviso.hidden = false;
    aviso.textContent = ovo ? '✨ Ovo Brilhante revelado!' : '✨ Onírico Brilhante revelado!';
    const dica = palco.querySelector('.rv-dica');
    if (dica) dica.style.bottom = '29px';
    if (som) tocar('revelacao_brilhante');
  };
}
