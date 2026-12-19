import { corMolduraDoTier, molduraUnicaDoTier } from './regiao1-molduras-tier.js';
import { apresentacaoElemento, marcaElemento, chavesElementos, condizComElemento } from './regiao1-icone-elemento.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';

// A formação muda só as quatro vagas de combate, nunca a coleção.
export const CSS_FORMACAO = `
  #modal-exp .formacao-pane { color:#eff6ff; display:grid; grid-template-columns:minmax(200px,1fr) minmax(200px,1.2fr); gap:8px; height:100%; min-height:0; padding:4px; }
  #modal-exp .formacao-pane section { display:flex; flex-direction:column; min-width:0; min-height:0; padding:7px; border-radius:12px; border:1px solid #6c8ea7; background:#101c30f5; }
  #modal-exp .formacao-pane h3 { font-size:15px; margin:0; color:#b8deff; }
  #modal-exp .formacao-pane p { font-size:10px; margin:3px 0 5px; color:#d0e3f7; }
  #modal-exp .formacao-slots { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
  #modal-exp .formacao-pane button { min-height:40px; }
  #modal-exp .formacao-slots button, #modal-exp .formacao-lista button { display:flex; align-items:center; gap:6px; text-align:left; border-color:#456688; background:#162940; color:#eff6ff; padding:3px 6px; }
  #modal-exp .formacao-slots button[aria-pressed="true"] { border:2px solid #8adaff; background:#235372; }
  #modal-exp .formacao-pane button:focus-visible, #modal-exp .formacao-pane :is(input,select):focus-visible { outline:2px solid #c1e6ff; outline-offset:1px; }
  #modal-exp .formacao-pane button img { object-fit:contain; width:28px; height:30px; flex:none; }
  #modal-exp .formacao-pane button small { display:block; color:#b5d3eb; font-size:9px; }
  #modal-exp .formacao-pane button b { display:block; font-size:11px; overflow-wrap:anywhere; }
  #modal-exp .formacao-acoes { display:flex; gap:5px; margin-top:5px; align-items:center; }
  #modal-exp .formacao-acoes button { padding-inline:7px; }
  #modal-exp .formacao-pane label { display:block; font-size:10px; margin:4px 0; }
  #modal-exp .formacao-pane input { box-sizing:border-box; display:block; width:100%; min-height:32px; background:#0e182a; border:1px solid #587798; border-radius:6px; color:#eff6ff; padding:3px 6px; }
  #modal-exp .formacao-lista { display:grid; align-content:start; gap:4px; min-height:0; overflow:auto; overscroll-behavior:contain; padding-right:4px; }
  #modal-exp .formacao-lista [hidden] { display:none; }
  #modal-exp .formacao-colecao-busca { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:end; gap:6px; }
  #modal-exp .formacao-colecao-busca button { min-height:32px; margin-bottom:4px; padding:3px 7px; font-size:11px; }
  #modal-exp .formacao-colecao-busca button:disabled { opacity:.55; }
  #modal-exp .formacao-colecao-campos { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; margin-bottom:4px; }
  #modal-exp .formacao-colecao-campos label { min-width:0; margin:0; }
  #modal-exp .formacao-colecao-campos select { box-sizing:border-box; display:block; width:100%; min-height:38px; padding:2px; background:#0e182a; border:1px solid #587798; border-radius:6px; color:#eff6ff; font-size:11px; }
  #modal-exp .formacao-colecao-titulo { display:flex; align-items:baseline; justify-content:space-between; gap:4px; }
  #modal-exp .formacao-colecao-titulo [role="status"] { color:#bfd5e8; font-size:10px; white-space:nowrap; }
  @media (pointer:coarse) {
    #modal-exp .formacao-colecao-campos select, #modal-exp .formacao-colecao-busca :is(input,button) { min-height:44px; }
  }
  @media (max-width:475px) {
    #modal-exp .formacao-colecao-campos { grid-template-columns:repeat(2,minmax(0,1fr)); }
  }
  #modal-exp .formacao-pane { position:relative; }
  #modal-exp .formacao-opcoes { display:flex; gap:5px; flex-wrap:wrap; }
  #modal-exp .formacao-opcoes summary { display:flex; align-items:center; justify-content:center; cursor:pointer; min-height:34px; padding:3px 8px; border:1px solid #5882a5; border-radius:6px; background:#182a43; font-size:12px; }
  #modal-exp .formacao-opcoes summary:focus-visible { outline:2px solid #aeddff; }
  #modal-exp .formacao-opcoes-painel { position:absolute; z-index:8; inset:4px auto auto 4px; box-sizing:border-box; width:min(395px,calc(100% - 10px)); max-height:min(245px,calc(100dvh - 72px)); overflow:auto; padding:8px; border:1px solid #8ec6f4; border-radius:10px; background:#13243dfc; box-shadow:0 8px 24px #000b; }
  #modal-exp .formacao-opcoes-painel header { display:flex; align-items:center; justify-content:space-between; gap:5px; }
  #modal-exp .formacao-opcoes-painel .btn-sec { min-height:33px; padding:3px 7px; font-size:11px; }
  #modal-exp .formacao-opcoes-painel label { flex:1; }
  #modal-exp .formacao-opcoes-painel select { display:block; width:100%; min-height:32px; border:1px solid #587998; border-radius:6px; background:#0e182a; color:#eff6ff; font-size:12px; }
  #modal-exp .formacao-linha { display:flex; gap:5px; align-items:end; }
  #modal-exp .formacao-linha select:disabled { opacity:.55; cursor:not-allowed; }
  #modal-exp .formacao-opcoes-painel [data-form-pedido] { color:#e4f2ff; font-weight:600; }
  #modal-exp .formacao-opcoes-painel [data-form-erro] { color:#ffb7a5; font-size:11px; }
  #modal-exp .formacao-linha button { margin-block:4px; }
  #modal-exp .formacao-puxador { margin-left:auto; padding:4px 3px; min-width:24px; flex:none; text-align:center; font-size:15px; touch-action:none; cursor:grab; user-select:none; color:#b7dcfd; }
  #modal-exp [data-form-uid], #modal-exp [data-form-origem] { user-select:none; }
  #modal-exp [data-form-alvo] { outline:2px solid #8ce4ff; outline-offset:-2px; }
  .formacao-fantasma { position:fixed; left:0; top:0; z-index:99999; background:#173452; border:1px solid #96deff; padding:6px 9px; border-radius:7px; color:#fff; font-size:12px; pointer-events:none; }
  #modal-exp[data-tela="formacao"] .exp-card {
    background:linear-gradient(90deg,#080b1594 0%,#090d1773 37%,#090e1826 62%,#070b158c 100%),
      url('../../../assets/confusion/interface/menus-v1/equipe/sala-de-estrategia.webp') center 54% / cover no-repeat,#111b2c;
  }
  #modal-exp[data-tela="formacao"] .formacao-pane { grid-template-columns:minmax(0,1.4fr) minmax(0,1fr); gap:clamp(6px,13vw,235px); }
  #modal-exp[data-tela="formacao"] .formacao-pane section {
    border-color:#b59463b8; border-radius:10px;
    background:linear-gradient(148deg,#131725f5,#0b121ff0); box-shadow:0 8px 26px #0005,inset 0 0 0 2px #d3ad7022;
  }
  #modal-exp[data-tela="formacao"] :is(.formacao-pane h3,.formacao-slots small) { color:#f0d3a0; }
  #modal-exp[data-tela="formacao"] :is(.formacao-slots button,.formacao-lista button){
    border-color:#8c74518c; background:linear-gradient(145deg,#172538,#101723); border-radius:7px;
  }
  #modal-exp[data-tela="formacao"] .formacao-slots button[aria-pressed="true"]{
    border-color:#8adaff; background:linear-gradient(145deg,#234d73,#13304d);
    box-shadow:inset 0 0 9px #4cb0f858,0 0 8px #378bdb63;
  }
  #modal-exp[data-tela="formacao"] .formacao-acoes button { background:linear-gradient(175deg,#3a2335,#231927); border-color:#a8825c; }
  #modal-exp[data-tela="formacao"] .formacao-acoes button:disabled{opacity:.65}
  @media(min-width:950px) and (min-height:535px){
    #modal-exp[data-tela="formacao"] .formacao-pane { padding:10px 14px 14px; }
    #modal-exp[data-tela="formacao"] .formacao-pane section {padding:12px;}
  }
  @media (min-width:476px) and (max-height:340px) {
    #modal-exp[data-tela="formacao"] .formacao-pane {
      grid-template-columns:minmax(200px,1fr) minmax(200px,1.2fr); gap:8px;
    }
    #modal-exp[data-tela="formacao"] .formacao-pane section > p {margin:2px 0 3px;line-height:1.2;}
  }
  #modal-exp[data-tela="formacao"] .exp-card { width:min(1160px,98vw); box-sizing:border-box; }
  #modal-exp[data-tela="formacao"] .exp-card > :is(.modal-head,.exp-corpo) { max-width:none; }
  #modal-exp[data-tela="formacao"] .formacao-pane { gap:clamp(6px,2vw,24px); grid-template-columns:minmax(0,1.27fr) minmax(0,1fr); box-sizing:border-box; }
  #modal-exp[data-tela="formacao"] .formacao-pane section { border:1px solid #7fa4ce50; box-shadow:0 8px 26px #0005; }
  #modal-exp[data-tela="formacao"] .formacao-vagas { overflow:auto; overscroll-behavior:contain; min-width:0; }
  #modal-exp[data-tela="formacao"] .formacao-slots { flex:1 0 auto; grid-template-rows:repeat(2,minmax(0,1fr)); }
  #modal-exp[data-tela="formacao"] .formacao-slots button {
    position:relative; display:grid; grid-template-rows:auto minmax(78px,1fr) auto; gap:3px;
    align-items:stretch; min-width:0; min-height:clamp(148px,24dvh,235px); padding:7px;
    background:radial-gradient(ellipse at 50% 42%, color-mix(in srgb,var(--formacao-elemento,#6383a5) 24%,transparent), transparent 72%),
      linear-gradient(148deg,#1a2c41,#111a29 75%);
  }
  #modal-exp[data-tela="formacao"] .formacao-slots button[aria-pressed="true"]{
    background:radial-gradient(ellipse at 50% 40%,color-mix(in srgb,var(--formacao-elemento,#6383a5) 37%,transparent),transparent 74%),
      linear-gradient(148deg,#254564,#13304d);
  }
  #modal-exp .formacao-vaga-numero { justify-self:start; align-self:start; padding-right:24px; }
  #modal-exp .formacao-vaga-arte { position:relative; display:grid; place-items:center; min-width:0; min-height:0; }
  #modal-exp .formacao-pane button .formacao-retrato { position:absolute; inset:0; margin:auto; width:100%; height:100%; min-width:0; min-height:0; max-height:260px; object-fit:contain; }
  #modal-exp .formacao-lista-retrato { position:relative; width:28px; height:30px; flex:none; }
  #modal-exp .formacao-lista-retrato > img { position:absolute; inset:0; }
  #modal-exp .formacao-pane button .formacao-moldura-tier { position:absolute; z-index:1; inset:0; margin:0; width:100%; height:100%; max-height:none; object-fit:fill; pointer-events:none; }
  /* No PNG T5, o relevo dourado recua no meio dos lados. Esta luz de borda
     fica no retrato fixo, sem recortar a coroa nem alterar a escala do Onírico. */
  #modal-exp .formacao-pane :is(.formacao-vaga-arte,.formacao-lista-retrato):has(> [data-moldura-tier="5"])::before {
    content:""; position:absolute; z-index:1; inset:0; border-radius:3px; pointer-events:none;
    box-shadow:inset 0 0 0 1px color-mix(in srgb,${corMolduraDoTier(5)} 62%,transparent),
      inset 0 0 7px color-mix(in srgb,${corMolduraDoTier(5)} 16%,transparent);
  }
  #modal-exp[data-tela="formacao"] .formacao-slots button[data-form-origem],
  #modal-exp[data-tela="formacao"] .formacao-lista button[data-form-uid] { border-color:transparent; }
  #modal-exp .formacao-vaga-arte > span { color:#8aa8c6; font-size:38px; line-height:1; }
  #modal-exp .formacao-slots .formacao-ident { padding:4px; border-radius:5px; background:#0d1828bc; }
  #modal-exp .formacao-slots button b { font-size:clamp(12px,1.3vw,17px); }
  #modal-exp .formacao-slots .formacao-puxador { position:absolute; top:3px; right:4px; padding:3px; min-width:24px; }
  #modal-exp .formacao-slots .formacao-status { grid-template-columns:repeat(auto-fit,minmax(min(100%,58px),1fr)); }
  #modal-exp[data-tela="formacao"] .formacao-pane .marca-elemento > img.icone-elemento { width:17px; height:17px; }
  #modal-exp .formacao-ident { display:block; flex:1; min-width:0; }
  #modal-exp .formacao-ident .formacao-classificacao { display:flex; align-items:center; flex-wrap:wrap; gap:2px 6px; color:#dcecff; font-size:clamp(10px,1.3vw,13px); }
  #modal-exp .formacao-status { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:2px 7px; margin-top:3px; font-size:clamp(9px,1.2vw,12px); font-variant-numeric:tabular-nums; }
  #modal-exp .formacao-status span { white-space:nowrap; min-width:0; overflow:hidden; text-overflow:ellipsis; letter-spacing:-.05em; }
  #modal-exp .formacao-status strong { font-size:.83em; color:#c1d4ec; }
  #modal-exp .formacao-acoes { flex-wrap:wrap; }
  @media(min-width:476px) and (orientation:landscape) and (max-height:500px) {
    #modal-exp[data-tela="formacao"] .formacao-pane { min-height:267px; height:auto; }
    #modal-exp[data-tela="formacao"] .formacao-vagas { max-height:calc(100dvh - 96px); }
    #modal-exp[data-tela="formacao"] .formacao-slots button { min-height:146px; padding:5px; }
    #modal-exp .formacao-puxador { min-width:18px; padding-inline:0; }
    #modal-exp .formacao-lista { max-height:max(88px,calc(100dvh - 168px)); }
    /* Mantenha os filtros legíveis em paisagem; a lista rola no próprio painel. */
    #modal-exp[data-tela="formacao"] [data-form-colecao] { max-height:calc(100dvh - 96px); }
    #modal-exp [data-form-colecao] .formacao-colecao-campos { grid-template-columns:repeat(3,minmax(0,1fr)); }
  }
  @media(max-width:475px) {
    #modal-exp[data-tela="formacao"] .formacao-pane {grid-template-columns:minmax(0,1fr);gap:6px}
  }
  @media (max-width:475px) {
    #modal-exp .formacao-pane { grid-template-columns:minmax(0,1fr); height:auto; }
    #modal-exp .formacao-lista { max-height:45dvh; }
  }

  /* Em telefones, painel e coleção permanecem visíveis juntos. Só a lista da
     coleção rola; as quatro vagas ativas não desaparecem durante a escolha. */
  @media (max-width:475px) {
    #modal-exp[data-tela="formacao"] .exp-card {
      width:100vw; height:100dvh; max-height:100dvh; padding:calc(4px + env(safe-area-inset-top,0px)) calc(5px + env(safe-area-inset-right,0px)) calc(4px + env(safe-area-inset-bottom,0px)) calc(5px + env(safe-area-inset-left,0px)); border-radius:0;
    }
    #modal-exp[data-tela="formacao"] .modal-head { min-height:30px; margin:0; padding:1px 2px; }
    #modal-exp[data-tela="formacao"] #exp-recursos { display:none !important; }
    #modal-exp[data-tela="formacao"] .modal-head h3 { font-size:15px; }
    #modal-exp[data-tela="formacao"] .exp-corpo { flex:1 1 0; min-height:0; overflow:hidden; padding-bottom:0; }
    #modal-exp[data-tela="formacao"] .formacao-pane {
      display:grid; width:100%; height:100%; min-height:0; box-sizing:border-box;
      grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(190px,.44fr) minmax(0,.56fr);
      gap:4px; padding:3px; overflow:hidden;
    }
    #modal-exp[data-tela="formacao"] .formacao-pane section { min-height:0; padding:5px; overflow:hidden; }
    #modal-exp[data-tela="formacao"] .formacao-pane h3 { font-size:13px; }
    #modal-exp[data-tela="formacao"] .formacao-pane section > p { margin:2px 0; font-size:9px; line-height:1.1; }
    #modal-exp[data-tela="formacao"] .formacao-vagas { display:flex; flex-direction:column; overflow:hidden; }
    #modal-exp[data-tela="formacao"] .formacao-slots {
      display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); grid-template-rows:minmax(0,1fr);
      flex:1 1 auto; min-height:0; gap:3px; margin-block:2px;
    }
    #modal-exp[data-tela="formacao"] .formacao-slots button {
      display:grid; grid-template-rows:auto minmax(48px,1fr) auto; gap:1px;
      min-width:0; min-height:0; padding:3px 2px; overflow:hidden;
    }
    #modal-exp .formacao-vaga-numero { display:flex; align-items:center; gap:3px; max-width:100%; padding:0 14px 0 0; font-size:8px; white-space:nowrap; overflow:hidden; }
    #modal-exp .formacao-slots .formacao-vaga-arte { min-height:48px; }
    #modal-exp .formacao-pane button .formacao-retrato { max-height:78px; }
    #modal-exp .formacao-slots .formacao-ident { padding:1px; }
    #modal-exp .formacao-slots button b { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:9px; }
    #modal-exp .formacao-slots .formacao-classificacao { justify-content:center; gap:0 2px; font-size:8px; line-height:1.05; }
    #modal-exp[data-tela="formacao"] .formacao-pane .marca-elemento > img.icone-elemento { width:11px; height:11px; }
    #modal-exp .formacao-slots .formacao-status { grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 2px; margin-top:1px; font-size:8px; }
    #modal-exp .formacao-slots .formacao-status strong { font-size:8px; }
    #modal-exp .formacao-puxador { min-width:15px; padding:0; font-size:12px; }
    #modal-exp .formacao-slots .formacao-puxador { top:0; right:1px; }
    #modal-exp[data-tela="formacao"] .formacao-acoes { gap:3px; margin-top:1px; }
    #modal-exp[data-tela="formacao"] .formacao-acoes button { min-height:28px; padding:2px 5px; font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-opcoes { gap:3px; }
    #modal-exp[data-tela="formacao"] .formacao-opcoes summary { min-height:27px; padding:2px 6px; font-size:10px; }
    #modal-exp[data-tela="formacao"] [data-form-colecao] { display:flex; flex-direction:column; }
    #modal-exp[data-tela="formacao"] [data-form-colecao] > p { display:none; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-titulo { flex:none; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-busca { flex:none; gap:4px; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-busca label { margin:2px 0; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-busca :is(input,button) { min-height:32px; margin:0; font-size:10px; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-campos { flex:none; grid-template-columns:repeat(3,minmax(0,1fr)); gap:3px; margin:2px 0; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-campos label { margin:0; font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-campos select { min-height:28px; font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-lista { flex:1 1 0; min-height:0; max-height:none; overflow:auto; gap:3px; }
    #modal-exp[data-tela="formacao"] .formacao-lista button { min-height:38px; padding:2px 4px; }
    #modal-exp .formacao-lista-retrato { width:30px; height:32px; }
    #modal-exp .formacao-lista .formacao-ident b { font-size:10px; }
    #modal-exp .formacao-lista .formacao-ident small { font-size:8px; line-height:1.05; }
  }
  @media (min-width:476px) and (orientation:landscape) and (max-height:500px) {
    #modal-exp[data-tela="formacao"] .exp-card { height:100dvh; max-height:100dvh; padding-block:3px; }
    #modal-exp[data-tela="formacao"] .modal-head #exp-fechar { margin-inline-end:24px; }
    #modal-exp[data-tela="formacao"] #exp-recursos { display:none !important; }
    #modal-exp[data-tela="formacao"] .formacao-pane {
      height:auto; flex:1 1 0; min-height:0; grid-template-columns:minmax(0,1.1fr) minmax(0,1fr); gap:5px; padding:3px;
    }
    #modal-exp[data-tela="formacao"] .formacao-pane section { padding:5px; }
    #modal-exp[data-tela="formacao"] .formacao-vagas { max-height:none; }
    #modal-exp[data-tela="formacao"] .formacao-vagas > p { display:none; }
    #modal-exp[data-tela="formacao"] .formacao-slots {
      flex:1 1 0; min-height:0; grid-template-columns:repeat(4,minmax(0,1fr));
      grid-template-rows:minmax(0,1fr); gap:3px;
    }
    #modal-exp[data-tela="formacao"] .formacao-slots button {
      min-width:0; min-height:0; grid-template-rows:auto minmax(30px,1fr) auto; gap:1px; padding:3px 2px; overflow:hidden;
    }
    #modal-exp .formacao-slots .formacao-vaga-arte { min-height:42px; }
    #modal-exp .formacao-pane button .formacao-retrato { max-height:86px; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-status { font-size:8px; }
    #modal-exp[data-tela="formacao"] .formacao-pane section > p { margin:1px 0; font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-lista { max-height:none; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-busca label { margin:1px 0; font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-busca :is(input,button) { min-height:28px; padding:2px 4px; font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-campos { grid-template-columns:repeat(3,minmax(0,1fr)); gap:2px; margin:1px 0; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-campos label { margin:0; font-size:8px; }
    #modal-exp[data-tela="formacao"] .formacao-colecao-campos select { min-height:24px; padding:1px; font-size:8px; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-ident { padding:1px; }
    #modal-exp[data-tela="formacao"] .formacao-slots button b { font-size:9px; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-classificacao { font-size:7px; line-height:1; gap:0 1px; }
    #modal-exp[data-tela="formacao"] .formacao-slots .marca-elemento > img.icone-elemento { width:10px; height:10px; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-status { grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 2px; font-size:8px; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-vaga-arte { min-height:26px; }
    #modal-exp[data-tela="formacao"] .formacao-nivel-vaga { display:none; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-status span { font-size:8px; line-height:1; }
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-acoes button { min-height:27px; }

  }
  @media (min-width:476px) and (max-width:600px) and (max-height:410px) {
    #modal-exp[data-tela="formacao"] .formacao-slots .formacao-status span { font-size:7px; }
  }
`;

export function lerMinimosFormacao(opcoes) {
  return [1, 2].map((n) => {
    const select = opcoes.querySelector(`[data-form-elemento="${n}"]`);
    const minimo = opcoes.querySelector(`[data-form-minimo="${n}"]`);
    return { elemento: select.value, nome: select.selectedOptions[0]?.textContent, quantidade: select.value ? Number(minimo.value) : 0 };
  });
}

export function atualizarPedidoFormacao(opcoes) {
  for (const n of [1, 2]) {
    const elemento = opcoes.querySelector(`[data-form-elemento="${n}"]`).value;
    const minimo = opcoes.querySelector(`[data-form-minimo="${n}"]`);
    if (!elemento && minimo.value) minimo.dataset.ultimoMinimo = minimo.value;
    minimo.disabled = !elemento;
    minimo.value = elemento ? (minimo.value || minimo.dataset.ultimoMinimo || '1') : '';
  }
  const totais = new Map();
  let total = 0;
  for (const { elemento, nome, quantidade } of lerMinimosFormacao(opcoes)) {
    if (!elemento) continue;
    totais.set(elemento, { nome, quantidade: (totais.get(elemento)?.quantidade || 0) + quantidade });
    total += quantidade;
  }
  const pedido = opcoes.querySelector('[data-form-pedido]');
  const vagas = 4 - total;
  const livres = vagas === 1 ? '1 vaga livre' : `${vagas} vagas livres`;
  const minimos = [...totais.values()].map(({ nome, quantidade }) => `${quantidade} de ${nome}`).join(' + ');
  pedido.textContent = total > 4 ? `Pedido: ${minimos}. ${total} para 4 vagas.` :
    total ? `Pedido: ${minimos}. ${vagas ? livres + ' (qualquer elemento, com prioridade para Brilhantes)' : 'Sem vagas livres'}.` :
      'Sem mínimos. Até 4 vagas livres, com prioridade para Brilhantes.';
  const erro = opcoes.querySelector('[data-form-erro]');
  erro.textContent = '';
  erro.hidden = true;
}

function renderOpcoes({ presets, elementos, esc }) {
  const quota = (i) => `<div class="formacao-linha"><label>Elemento ${i}<select data-form-elemento="${i}"><option value="">Sem mínimo</option>${elementos.map(([id, nome]) => `<option value="${esc(id)}">${esc(nome)}</option>`).join('')}</select></label>
    <label>Mínimo<select data-form-minimo="${i}" disabled><option value="" disabled selected>—</option>${[1, 2, 3, 4].map((n) => `<option value="${n}">${n}</option>`).join('')}</select></label></div>`;
  return `<div class="formacao-opcoes">
    <details name="formacao-opcoes"><summary>Autoformar</summary><div class="formacao-opcoes-painel">
      <header><h3>Autoformar</h3><button type="button" class="btn-sec" data-form-fechar-opcoes="1" aria-label="Fechar Autoformar">Fechar</button></header>
      <p data-form-pedido role="status">Sem mínimos. Até 4 vagas livres, com prioridade para Brilhantes.</p>
      ${quota(1)}${quota(2)}
      <button type="button" class="btn-sec" data-form-auto="1">Aplicar autoformação</button>
      <p data-form-erro role="status" hidden></p>
    </div></details>
    <details name="formacao-opcoes"><summary>Times salvos · ${presets.length}/8</summary><div class="formacao-opcoes-painel">
      <header><h3>Times salvos</h3><button type="button" class="btn-sec" data-form-fechar-opcoes="1" aria-label="Fechar Times salvos">Fechar</button></header>
      <div class="formacao-linha"><label>Time salvo<select data-form-preset><option value="">Escolha um time</option>${presets.map(({ nome }) => `<option value="${esc(nome)}">${esc(nome)}</option>`).join('')}</select></label>
        <button type="button" class="btn-sec" data-form-aplicar="1" ${presets.length ? '' : 'disabled'}>Aplicar</button>
        <button type="button" class="btn-sec" data-form-pedir-exclusao="1" ${presets.length ? '' : 'disabled'}>Excluir</button></div>
      <p data-form-excluir-painel hidden><span data-form-excluir-texto></span> <button type="button" class="btn-sec" data-form-excluir="1">Confirmar exclusão</button> <button type="button" class="btn-sec" data-form-cancelar-exclusao="1">Cancelar</button></p>
      <div class="formacao-linha"><label>Nome do novo time<input data-form-nome-preset maxlength="28" autocomplete="off" placeholder="Ex.: Missão Fogo e Planta"></label>
        <button type="button" class="btn-sec" data-form-salvar-preset="1">Salvar novo</button></div>
    </div></details>
  </div>`;
}
const puxador = '<span class="formacao-puxador" data-form-puxador aria-hidden="true" title="Arrastar">⠿</span>';
const marcasFormacao = (principal, secundario) => marcaElemento(principal) +
  (secundario && secundario !== principal ? ` / ${marcaElemento(secundario)}` : '');

export function novosFiltrosFormacao() {
  return { nivel: '', tier: '', estrelas: '', elemento: '', classe: '', shiny: '' };
}

function normalizarBusca(texto) {
  return String(texto).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

// Os cartões são recriados quando o elenco muda; as teclas só mudam sua visibilidade.
const termosBuscaColecao = new WeakMap();
function combinaBuscaColecao(botao, consulta) {
  if (!consulta) return true;
  let termos = termosBuscaColecao.get(botao);
  if (!termos) {
    termos = [normalizarBusca(botao.dataset.formNome), normalizarBusca(botao.dataset.formClasse || '')];
    termosBuscaColecao.set(botao, termos);
  }
  return termos.some(termo => termo.includes(consulta));
}

export function atualizarColecaoFormacao(colecao, busca, filtros) {
  if (!colecao) return;
  const nome = normalizarBusca(busca);
  const selecionados = Object.entries(filtros).filter(([, v]) => v);
  const lista = colecao.querySelector('.formacao-lista');
  const scroll = lista.scrollTop;
  const itens = lista.querySelectorAll('[data-form-uid]');
  let visiveis = 0;
  for (const botao of itens) {
    const ocultar = !combinaBuscaColecao(botao, nome) || !selecionados.every(([id, v]) => id === 'elemento'
      ? condizComElemento(botao.getAttribute('data-colecao-elemento'), botao.getAttribute('data-colecao-elemento-secundario'), v)
      : botao.getAttribute(`data-colecao-${id}`) === v);
    if (botao.hidden !== ocultar) botao.hidden = ocultar;
    if (!ocultar) visiveis += 1;
  }
  lista.querySelector('[data-form-vazio]').hidden = visiveis !== 0;
  const contagem = colecao.querySelector('[data-form-contagem]');
  const texto = `${visiveis} de ${itens.length}`;
  if (contagem.textContent !== texto) contagem.textContent = texto;
  colecao.querySelector('[data-form-limpar]').disabled = !nome && !selecionados.length;
  lista.scrollTop = scroll;
}

function renderFiltrosColecao(dados, filtros, elementos, esc) {
  const nomes = new Map(elementos);
  return [
    ['nivel', 'Nível', (v) => `Nv. ${v}`],
    ['tier', 'Tier', (v) => `T${v}`],
    ['estrelas', 'Estrelas', (v) => `${v}★`],
    ['classe', 'Classe', (v) => v],
    ['elemento', 'Elemento', (v) => nomes.get(v) || v],
    ['shiny', 'Shiny', (v) => v === 'brilhante' ? 'Brilhantes' : 'Normais'],
  ].map(([id, rotulo, formatar]) => {
    const valores = new Set(id === 'shiny' ? ['brilhante', 'normal'] :
      id === 'elemento' ? dados.flatMap(m => chavesElementos(m.elemento, m.elementoSecundario)) :
        dados.map((m) => m[id]).filter(Boolean));
    if (filtros[id]) valores.add(filtros[id]);
    const opcoes = [...valores].sort((a, b) => formatar(a).localeCompare(formatar(b), 'pt-BR', { numeric: true }));
    return `<label>${rotulo}<select data-form-filtro="${id}"><option value="">Todos</option>${opcoes.map((v) => `<option value="${esc(v)}"${v === filtros[id] ? ' selected' : ''}>${esc(formatar(v))}</option>`).join('')}</select></label>`;
  }).join('');
}

const molduraFormacao = tier => `<img class="formacao-moldura-tier" data-moldura-tier="${Number(tier) >= 5 ? '5' : ''}" src="../../../${molduraUnicaDoTier(tier)}" alt="" aria-hidden="true">`;

// Shiny sem arte própria recebe o filtro brilhante no retrato (como nas
// demais superfícies); inicial F1 shiny já mostra a arte shiny colorida.
const filtroRetratoFormacao = (m) => (m?.shiny === true || m?.brilhante === true) && !shinyInicialComArtePropria(m)
    ? attrsBrilhante({ especie: m.especie, shiny: true }) : '';
// Cartões das vagas são estreitos: do Nv. alto em diante os atributos passam de
// seis dígitos e invadiam a coluna ao lado. Valor completo fica no title.
const COMPACTO_FORMACAO = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumSignificantDigits: 2 });
export const valorStatusFormacao = (valor) => {
  const n = Number(valor) || 0;
  return Math.abs(n) >= 100000 ? COMPACTO_FORMACAO.format(n).replace(/\s/g, '\u00a0') : n.toLocaleString('pt-BR');
};
export function renderFormacao({ equipe, formacao, vaga, arteDe, esc, presets, elementos, mostrarDetalhes,
  busca = '', filtros = novosFiltrosFormacao(), atributos, lerStatus }) {
  const ocupadas = formacao.filter(Boolean).length;
  const porUid = new Map(equipe.map((m) => [m.uid, m]));
  const slots = formacao.map((uid, i) => {
    const m = porUid.get(uid);
    const a = m && atributos(m), v = m && lerStatus?.(m);
    const valores = v ? [['HP', v.hp], ['ATQ', v.atq], ['DEF', v.def], ['VEL', v.vel], ['MEN', v.men ?? v.elemental ?? 0]] : [];
    const elemento = a ? apresentacaoElemento(a.elemento) : null;
    return `<button type="button" class="btn-sec" data-form-vaga="${i}" ${m ? `data-form-origem="${i}" data-form-nome="${esc(m.especie)}"` : ''} aria-pressed="${i === vaga}"${elemento ? ` style="--formacao-elemento:${elemento.cor}"` : ''}>
      <small class="formacao-vaga-numero"><span>Pos. ${i + 1}</span>${m ? `<span class="formacao-nivel-vaga">Nv.${Number(m.nivel) || 1}</span>` : ''}</small>
      <span class="formacao-vaga-arte">${m ? `<img class="formacao-retrato" src="${esc(arteDe(m))}"${filtroRetratoFormacao(m)} alt="">${molduraFormacao(a.tier)}` : '<span aria-hidden="true">+</span>'}</span>
      <span class="formacao-ident">
      <b${elemento ? ` style="color:${elemento.cor}"` : ''}>${m ? esc(m.especie) : 'Vazia'}</b>
      ${a ? `<small class="formacao-classificacao">${esc(a.classe || '')} ${marcasFormacao(a.elemento, a.elementoSecundario)}</small>` : ''}
      ${valores.length ? `<span class="formacao-status">${valores.map(([rotulo, valor]) => `<span title="${rotulo} ${(Number(valor) || 0).toLocaleString('pt-BR')}"><strong>${rotulo}</strong>\u2009${valorStatusFormacao(valor)}</span>`).join('')}</span>` : ''}
      </span>${m ? puxador : ''}</button>`;
  }).join('');
  const dados = [...equipe].sort((a, b) => a.especie.localeCompare(b.especie, 'pt-BR')).map((m) => {
    const { tier, estrelas, elemento, elementoSecundario, classe, shiny } = atributos(m);
    return { m, nivel: String(m.nivel || 1), tier, estrelas, elemento, elementoSecundario, classe, shiny };
  });
  const lista = dados.map(({ m, nivel, tier, estrelas, elemento, elementoSecundario, classe, shiny }) => {
    const atual = formacao.indexOf(m.uid);
    return `<button type="button" class="btn-sec" data-form-uid="${esc(m.uid)}" data-form-nome="${esc(m.especie)}" data-form-classe="${esc(classe || '')}"
      data-colecao-nivel="${esc(nivel)}" data-colecao-tier="${esc(tier)}" data-colecao-estrelas="${esc(estrelas)}" data-colecao-elemento="${esc(elemento)}" data-colecao-elemento-secundario="${esc(elementoSecundario || '')}" data-colecao-classe="${esc(classe || '')}" data-colecao-shiny="${esc(shiny)}">
      <span class="formacao-lista-retrato"><img src="${esc(arteDe(m))}"${filtroRetratoFormacao(m)} alt="" loading="lazy">${molduraFormacao(tier)}</span><span class="formacao-ident"><b style="color:${apresentacaoElemento(elemento).cor}">${esc(m.especie)}</b><small class="formacao-classificacao">${esc(classe || '')} ${marcasFormacao(elemento, elementoSecundario)}</small><small>Nv. ${esc(nivel)} · T${esc(tier)} · ${esc(estrelas)}★ · ${atual < 0 ? 'Coleção' : `Posição ${atual + 1}`}</small></span>${puxador}</button>`;
  }).join('');
  return `<div class="formacao-pane">
    <section class="formacao-vagas" aria-label="Vagas de combate"><h3>Vagas · ${ocupadas}/${formacao.length}</h3>
      <p>1. Escolha uma vaga.</p><div class="formacao-slots">${slots}</div>
      <div class="formacao-acoes"><button type="button" class="btn-sec formacao-remover" data-form-remover="1" ${!formacao[vaga] || ocupadas <= 1 ? 'disabled' : ''}>Retirar da posição ${vaga + 1}</button>
      ${mostrarDetalhes && formacao[vaga] ? `<button type="button" class="btn-sec" data-form-detalhes="${esc(formacao[vaga])}">Detalhes</button>` : ''}</div>
      <p>${ocupadas <= 1 ? 'Mantenha um Onírico ativo. Você pode substituí-lo direto.' : 'Retirar da vaga mantém o Onírico na coleção.'}</p>
      ${renderOpcoes({ presets, elementos, esc })}
    </section>
    <section aria-label="Oníricos para escalar" data-form-colecao><div class="formacao-colecao-titulo"><h3>Coleção</h3><span data-form-contagem role="status"></span></div>
      <p>2. Escolha quem vai para a posição ${vaga + 1}. Ou arraste pelo ⠿.</p>
      <div class="formacao-colecao-busca">
        <label>Buscar na coleção<input type="search" data-form-busca placeholder="Nome ou classe" autocomplete="off" value="${esc(busca)}"></label>
        <button type="button" class="btn-sec" data-form-limpar aria-label="Limpar busca e filtros da coleção">Limpar</button>
      </div>
      <div class="formacao-colecao-campos" role="group" aria-label="Filtros da coleção">${renderFiltrosColecao(dados, filtros, elementos, esc)}</div>
      <div class="formacao-lista">${lista}<p data-form-vazio ${lista ? 'hidden' : ''}>Nenhum Onírico encontrado.</p></div>
    </section>
  </div>`;
}
