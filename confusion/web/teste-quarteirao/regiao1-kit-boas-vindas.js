// Catálogo demonstrativo: sem serviços externos, dados da conta ou alteração do jogo.
import { LINHAS } from '../species.js';
import { resolverAnimacaoOnirico } from './regiao1-poses.js';
import { previaVisualInicial } from './regiao1-iniciais-visuais.js';

export const PRECO_REFERENCIA_KIT = 'R$ 4,99';
export const INICIAIS_KIT = Object.freeze({ brasinha: 'Brasinha', gotalume: 'Gotalume', sementil: 'Sementil' });
const ARTE_KIT = '../../../assets/confusion/interface/kit-boas-vindas/';
const QUADROS_F2 = { Vaelith: 'vaelith', Brotavel: 'brotavel' };
const QUADROS_OFICIAIS = new Set(['brasinha-f1', 'ignavor-f2', 'ignaraz-f3', 'gotalume-f1', 'vaelirion-f3', 'sementil-f1', 'florivel-f3']);

export function formasDoInicialKit(inicial) {
  if (!Object.hasOwn(INICIAIS_KIT, inicial)) return [];
  const linha = LINHAS.find((l) => l.inicial === INICIAIS_KIT[inicial]);
  if (!linha) return [];
  return [linha.inicial, linha.atual, linha.evolucao].map((nome, i) => {
    const forma = i + 1;
    const previaNovo = forma === 1 ? previaVisualInicial(nome, 'normal') : null;
    const clip = previaNovo?.idle ? `../../../${previaNovo.idle}`
      : resolverAnimacaoOnirico(nome, 'idle', 'direita', forma)?.url ?? null;
    const pasta = clip?.split('/').at(-2);
    const oficialF2 = forma === 2 && Object.hasOwn(QUADROS_F2, nome) ? QUADROS_F2[nome] : null;
    const quadro = previaNovo?.arte ? `../../../${previaNovo.arte}`
      : QUADROS_OFICIAIS.has(pasta) ? `${ARTE_KIT}${pasta}-parado.webp`
      : oficialF2 ? `../../../assets/monsters/${oficialF2}/sprite-front.png` : null;
    return { nome, forma, clip, quadro };
  });
}

// Paletas só para leitura da prévia; não modificam o clipe nem a silhueta.
const PALETAS = {
  brasinha: { r:'0.025 0.35 0.72 0.96 1', g:'0.012 0.025 0.10 0.43 0.95', b:'0.025 0.11 0.16 0.18 0.63' },
  gotalume: { r:'0.018 0.05 0.07 0.24 0.70', g:'0.03 0.23 0.50 0.85 1', b:'0.055 0.37 0.66 0.93 0.94' },
  sementil: { r:'0.022 0.065 0.20 0.53 0.99', g:'0.043 0.31 0.57 0.78 0.94', b:'0.034 0.24 0.33 0.30 0.66' },
};
const filtros = `<svg aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute"><defs>${Object.entries(PALETAS).map(([id,c]) =>
  `<filter id="cw-kit-palette-${id}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/>
  <feComponentTransfer><feFuncR type="table" tableValues="${c.r}"/><feFuncG type="table" tableValues="${c.g}"/><feFuncB type="table" tableValues="${c.b}"/></feComponentTransfer></filter>`).join('')}</defs></svg>`;

const CSS = `
#kit-boas-vindas { background:#131b31; border:0; border-radius:10px; margin:8px 0 12px; color:#f5f6ff; }
#kit-boas-vindas summary { cursor:pointer; padding:8px 12px; min-height:44px; box-sizing:border-box; font-weight:700; }
#kit-boas-vindas :is(summary,select,button):focus-visible { outline:2px solid #93e4ff; outline-offset:2px; }
#kit-boas-vindas .cw-kit-corpo { padding:0 12px 10px; }
#kit-boas-vindas p { margin:4px 0 7px; }
#kit-boas-vindas .cw-kit-controles { display:flex; flex-wrap:wrap; gap:6px 10px; align-items:end; justify-content:center; }
#kit-boas-vindas .cw-kit-controles label { display:grid; gap:3px; text-align:left; min-width:0; }
#kit-boas-vindas select { min-height:44px; width:100%; max-width:100%; font:inherit; color:#f5f6ff; background:#283852; }
#kit-boas-vindas ol { display:grid; grid-template-columns:minmax(0,2fr) repeat(2,minmax(0,1fr)); gap:6px; list-style:none; padding:0; margin:7px 0 0; }
#kit-boas-vindas li { min-width:0; padding:5px; text-align:center; overflow-wrap:anywhere; border-radius:7px; background:#1c2842; }
#kit-boas-vindas .cw-kit-palco { min-height:clamp(122px,36dvh,222px); display:grid; place-items:center; background:radial-gradient(ellipse at 50% 85%,#394e67,#10192b 72%); border-radius:7px; margin:0 0 3px; }
#kit-boas-vindas [hidden] { display:none !important; }
#kit-boas-vindas img { display:block; height:clamp(40px,14dvh,92px); width:100%; object-fit:contain; margin-bottom:3px; }
#kit-boas-vindas .cw-kit-palco :is(img,video) { width:100%; height:clamp(122px,36dvh,222px); object-fit:contain; margin:0; }
#kit-boas-vindas .cw-kit-palco[data-brilhante="brasinha"] :is(img,video) { filter:url(#cw-kit-palette-brasinha); }
#kit-boas-vindas .cw-kit-palco[data-brilhante="gotalume"] :is(img,video) { filter:url(#cw-kit-palette-gotalume); }
#kit-boas-vindas .cw-kit-palco[data-brilhante="sementil"] :is(img,video) { filter:url(#cw-kit-palette-sementil); }
#kit-boas-vindas small { display:block; color:#e1e9f7; }
@media (max-width:600px){ #kit-boas-vindas ol { grid-template-columns:repeat(2,minmax(0,1fr)); } #kit-boas-vindas li:first-child{grid-column:1 / -1} }
`;

export function montarKitBoasVindas(host) {
  if (!host || host.dataset.kitMontado) return;
  host.dataset.kitMontado = 'true';
  const documento = host.ownerDocument;
  const estilo = documento.createElement('style');
  estilo.textContent = CSS;
  documento.head.append(estilo);
  host.innerHTML = `<summary>Kit Boas-vindas · Prévia</summary>
    <div class="cw-kit-corpo">
      <p><b>Preço de referência: ${PRECO_REFERENCIA_KIT} (simulado).</b> Sem cobrança, assinatura ou entrega.</p>
      ${filtros}
      <div class="cw-kit-controles">
        <label>Inicial<select id="cw-kit-inicial">${Object.entries(INICIAIS_KIT).map(([id,nome]) => `<option value="${id}">${nome}</option>`).join('')}</select></label>
        <label>Forma<select id="cw-kit-forma"></select></label>
        <label>Visual<select id="cw-kit-visual"><option value="normal">Normal</option><option value="brilhante" selected>Brilhante</option></select></label>
      </div>
      <ol aria-label="Três cosméticos fixos">
        <li><div class="cw-kit-palco">
          <video hidden muted loop playsinline preload="none" role="img"></video><img data-kit-quadro hidden alt="">
          <span data-kit-sem-clipe hidden>Animação lateral indisponível na prévia desta forma.</span>
        </div><b>Visual Brilhante</b><small data-kit-nome aria-live="polite"></small></li>
        <li><img src="${ARTE_KIT}anel-de-brasas-efeito-de-entrada.webp" alt="" loading="lazy"><b>Anel de Brasas</b><small>Efeito de entrada · arte estática</small></li>
        <li><img src="${ARTE_KIT}lanterna-do-refugio.webp" alt="" loading="lazy"><b>Lanterna do Refúgio</b><small>Decoração da Fazenda</small></li>
      </ol>
      <p>Paletas de teste em tempo real. Não mudam o inicial, tier, atributos ou itens grátis.</p>
    </div>`;
  const seletor = host.querySelector('#cw-kit-inicial'), forma = host.querySelector('#cw-kit-forma');
  const visual = host.querySelector('#cw-kit-visual'), palco = host.querySelector('.cw-kit-palco');
  const video = palco.querySelector('video'), quadro = palco.querySelector('[data-kit-quadro]');
  const vazio = palco.querySelector('[data-kit-sem-clipe]'), nome = host.querySelector('[data-kit-nome]');
  const reduzMovimento = documento.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const menu = host.closest('#modal-menu');
  const estaVisivel = () => host.open && (!menu || menu.classList.contains('aberto'));
  let exibicao = null;
  const atualizarPaleta = () => {
    palco.dataset.brilhante = visual.value === 'brilhante' ? seletor.value : '';
    const texto = exibicao ? `${exibicao.nome} · Forma ${exibicao.forma} · ${visual.value === 'brilhante' ? 'Brilhante' : 'Normal'}` : '';
    nome.textContent = texto;
    video.setAttribute('aria-label', texto);
    quadro.alt = texto;
  };
  const pararVideo = () => {
    video.pause();
    video.hidden = true;
    if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
  };
  const mostrarQuadro = () => {
    pararVideo();
    if (estaVisivel() && exibicao?.quadro) {
      quadro.src = exibicao.quadro;
      quadro.hidden = false;
      return;
    }
    quadro.hidden = true;
    quadro.removeAttribute('src');
    vazio.hidden = !estaVisivel();
  };
  const renderizar = () => {
    exibicao = formasDoInicialKit(seletor.value)[Number(forma.value) - 1] ?? null;
    atualizarPaleta();
    vazio.hidden = !estaVisivel() || Boolean(exibicao?.clip || exibicao?.quadro);
    if (!estaVisivel()) {
      pararVideo();
      quadro.hidden = true;
      quadro.removeAttribute('src');
      return;
    }
    if (!exibicao?.clip || reduzMovimento?.matches || !video.canPlayType('video/webm; codecs="vp9"')) {
      mostrarQuadro();
      return;
    }
    quadro.hidden = true;
    quadro.removeAttribute('src');
    video.hidden = false;
    video.muted = true;
    if (exibicao.quadro) video.poster = exibicao.quadro;
    else video.removeAttribute('poster');
    if (video.getAttribute('src') !== exibicao.clip) video.src = exibicao.clip;
    const esperado = exibicao;
    video.play()?.catch((e) => {
      if (e?.name !== 'AbortError' && exibicao === esperado && estaVisivel()) mostrarQuadro();
    });
  };
  const povoarFormas = () => {
    const anterior = forma.value;
    const opcoes = formasDoInicialKit(seletor.value);
    forma.replaceChildren(...opcoes.map(({ nome, forma: n, clip, quadro }) => {
      const op = documento.createElement('option');
      op.value = String(n);
      op.textContent = `${n} · ${nome}${clip ? '' : quadro ? ' (imagem estática)' : ' (sem clipe)'}`;
      return op;
    }));
    if (opcoes.some(({forma: n}) => String(n) === anterior)) forma.value = anterior;
    renderizar();
  };
  video.addEventListener('error', () => { if (video.hasAttribute('src')) mostrarQuadro(); });
  seletor.addEventListener('change', povoarFormas);
  forma.addEventListener('change', renderizar);
  visual.addEventListener('change', atualizarPaleta);
  host.addEventListener('toggle', renderizar);
  if (menu && documento.defaultView?.MutationObserver) {
    new documento.defaultView.MutationObserver(renderizar).observe(menu, { attributes: true, attributeFilter: ['class'] });
  }
  reduzMovimento?.addEventListener?.('change', renderizar);
  povoarFormas();
}

if (typeof document !== 'undefined') montarKitBoasVindas(document.getElementById('kit-boas-vindas'));
