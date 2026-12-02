// Camada visual do Idle em tempo real. Recebe o estado do loop e não altera regras.
// A integração da simulação fica em regiao1-idle.js (dioh292).

export const ZOOM_IDLE_MIN = 0.65;
export const ZOOM_IDLE_MAX = 2;
export const ZOOM_IDLE_PASSO = 0.1;
export const PIXELS_POR_UNIDADE_PADRAO = 40;
export const DIRETORIO_FRAGMENTOS_IDLE = '../../../assets/confusion/interface/idle-areas/';
export const FRAGMENTO_IDLE_LARGURA = 1600;
export const FRAGMENTO_IDLE_ALTURA = 900;
export const FRAGMENTOS_IDLE_LINHAS = 3;
export const FRAGMENTOS_IDLE_COLUNAS = 3;
export const MAPA_IDLE_LARGURA = FRAGMENTO_IDLE_LARGURA * FRAGMENTOS_IDLE_COLUNAS;
export const MAPA_IDLE_ALTURA = FRAGMENTO_IDLE_ALTURA * FRAGMENTOS_IDLE_LINHAS;

const ELEMENTOS_FRAGMENTOS_IDLE = new Set([
  'fogo', 'agua', 'planta', 'terra', 'luz', 'trevas', 'neutro',
  'lutador', 'voador', 'veneno', 'psiquico', 'inseto', 'pedra', 'fantasma',
  'eletrico', 'gelo', 'dragao', 'aco', 'fada',
]);

const COOLDOWNS_UI = Object.freeze({ basico: 1_000, hab1: 3_000, hab2: 5_000, hab3: 10_000 });
const HABILIDADES_UI = Object.freeze([
  ['basico', 'B'],
  ['hab1', '1'],
  ['hab2', '2'],
  ['hab3', '3'],
]);

export function limitarZoomIdle(zoom) {
  const valor = Number(zoom);
  if (!Number.isFinite(valor)) return 1;
  return Math.max(ZOOM_IDLE_MIN, Math.min(ZOOM_IDLE_MAX, valor));
}

export function calcularQuadroIdle(larguraJanela, alturaJanela) {
  const largura = Math.max(1, Number(larguraJanela) || 1280);
  const altura = Math.max(1, Number(alturaJanela) || 720);
  const larguraCampo = Math.min(largura, altura * (16 / 9));
  return {
    largura: larguraCampo,
    altura: larguraCampo * (9 / 16),
    esquerda: (largura - larguraCampo) / 2,
    topo: (altura - larguraCampo * (9 / 16)) / 2,
  };
}

export function slugElementoIdle(elemento) {
  const slug = String(elemento || '').trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return ELEMENTOS_FRAGMENTOS_IDLE.has(slug) ? slug : null;
}

const gradeIdle = (elemento) => slugElementoIdle(elemento) === 'agua'
  ? { linhas: 2, altura: MAPA_IDLE_ALTURA / 2, sufixo: '-3x2' }
  : { linhas: FRAGMENTOS_IDLE_LINHAS, altura: FRAGMENTO_IDLE_ALTURA, sufixo: '' };

export function caminhoFragmentoIdle(elemento, linha, coluna, { leve = false } = {}) {
  const tipo = slugElementoIdle(elemento);
  const l = Number(linha), c = Number(coluna);
  const { linhas, sufixo } = gradeIdle(tipo);
  if (!tipo || !Number.isInteger(l) || !Number.isInteger(c) || l < 1 || l > linhas || c < 1 || c > 3) return null;
  return `${DIRETORIO_FRAGMENTOS_IDLE}${tipo}${sufixo}${sufixo && leve ? '-leve' : ''}-${l}${c}.webp`;
}

export function calcularFragmentosVisiveisIdle({ area, camera, largura, altura, zoom = 1 } = {}) {
  const larguraSqm = Number(area?.larguraSqm), alturaSqm = Number(area?.alturaSqm);
  const w = Number(largura) || 1280, h = Number(altura) || 720;
  if (!(larguraSqm > 0) || !(alturaSqm > 0) || !(w > 0) || !(h > 0)) return [];
  const fator = limitarZoomIdle(zoom) * (w / 1280);
  const mapaX = MAPA_IDLE_LARGURA / larguraSqm;
  const mapaY = MAPA_IDLE_ALTURA / alturaSqm;
  const esquerda = w / 2 - (Number(camera?.x) || 0) * mapaX * fator;
  const topo = h / 2 - (Number(camera?.z) || 0) * mapaY * fator;
  const visiveis = [];
  const { linhas, altura: alturaTile } = gradeIdle(area?.elemento ?? area?.id ?? area?.regiaoId);
  for (let linha = 1; linha <= linhas; linha += 1) {
    for (let coluna = 1; coluna <= FRAGMENTOS_IDLE_COLUNAS; coluna += 1) {
      const x = esquerda + (coluna - 1) * FRAGMENTO_IDLE_LARGURA * fator;
      const y = topo + (linha - 1) * alturaTile * fator;
      const direita = x + FRAGMENTO_IDLE_LARGURA * fator;
      const baixo = y + alturaTile * fator;
      if (direita > 0 && baixo > 0 && x < w && y < h) visiveis.push({ linha, coluna });
    }
  }
  return visiveis;
}

export function escalaCameraAreaFarm(area) {
  const larguraSqm = Number(area?.larguraSqm);
  const alturaSqm = Number(area?.alturaSqm);
  if (!(larguraSqm > 0) || !(alturaSqm > 0)) return null;
  return {
    x: Number(area?.pontoEntrada?.x ?? larguraSqm / 2),
    z: Number(area?.pontoEntrada?.z ?? area?.pontoEntrada?.y ?? alturaSqm / 2),
    larguraSqm,
    alturaSqm,
    pixelsPorUnidade: Math.min(1280 / larguraSqm, 720 / alturaSqm),
  };
}

export function normalizarLiderParaTela(lider) {
  if (!lider || typeof lider !== 'object') return null;
  const pos = lider.posicao && typeof lider.posicao === 'object' ? lider.posicao : lider;
  const x = Number(pos.x);
  const z = Number(pos.z ?? pos.y);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return {
    ...lider,
    uid: String(lider.uid ?? lider.id ?? 'cw-lider'),
    nome: String(lider.nome ?? lider.name ?? 'Líder'),
    x,
    z,
  };
}

export function projetarPosicaoIdle(unidade, { largura, altura, zoom = 1, camera = { x: 0, z: 0 }, pixelsPorUnidade = PIXELS_POR_UNIDADE_PADRAO, pixelsPorUnidadeY = pixelsPorUnidade } = {}) {
  const w = Math.max(1, Number(largura) || 1280);
  const h = Math.max(1, Number(altura) || 720);
  const escala = limitarZoomIdle(zoom) * (w / 1280);
  return {
    x: w / 2 + ((Number(unidade?.x) || 0) - (Number(camera?.x) || 0)) * pixelsPorUnidade * escala,
    y: h / 2 + ((Number(unidade?.z) || 0) - (Number(camera?.z) || 0)) * pixelsPorUnidadeY * escala,
    escala,
  };
}

export function percentualVidaIdle(unidade) {
  const max = Math.max(1, Number(unidade?.hpMax) || 1);
  return Math.max(0, Math.min(100, (Math.max(0, Number(unidade?.hp) || 0) / max) * 100));
}

function criarElemento(doc, tag, classe, texto = '') {
  const el = doc.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
}

function criarUnidade(doc) {
  const raiz = criarElemento(doc, 'div', 'cw-rt-unit');
  const aura = criarElemento(doc, 'div', 'cw-rt-unit__aura');
  const visual = criarElemento(doc, 'div', 'cw-rt-unit__visual');
  const img = criarElemento(doc, 'img', 'cw-rt-unit__sprite');
  img.alt = '';
  img.decoding = 'async';
  const video = criarElemento(doc, 'video', 'cw-rt-unit__sprite cw-rt-unit__video');
  video.muted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.setAttribute('aria-hidden', 'true');
  const iniciais = criarElemento(doc, 'span', 'cw-rt-unit__fallback', '✦');
  const badge = criarElemento(doc, 'span', 'cw-rt-unit__elemento');
  const folha = criarElemento(doc, 'span', 'cw-rt-unit__sprite cw-rt-unit__folha');
  folha.hidden = true;
  folha.setAttribute('aria-hidden','true');
  visual.append(img, video, folha, iniciais, badge);

  const nome = criarElemento(doc, 'span', 'cw-rt-unit__nome');
  const placa = criarElemento(doc, 'div', 'cw-rt-unit__placa');
  const vida = criarElemento(doc, 'div', 'cw-rt-unit__vida');
  const vidaFill = criarElemento(doc, 'i', 'cw-rt-unit__vida-fill');
  const vidaTxt = criarElemento(doc, 'span', 'cw-rt-unit__vida-txt');
  vida.append(vidaFill, vidaTxt);
  const cooldowns = criarElemento(doc, 'div', 'cw-rt-unit__cooldowns');
  const cooldownNodos = {};
  for (const [id, sigla] of HABILIDADES_UI) {
    const nodo = criarElemento(doc, 'span', 'cw-rt-cd', sigla);
    nodo.dataset.cooldown = id;
    cooldowns.append(nodo);
    cooldownNodos[id] = nodo;
  }
  placa.append(nome, vida, cooldowns);
  const respawn = criarElemento(doc, 'span', 'cw-rt-unit__respawn');
  raiz.append(aura, visual, placa, respawn);
  return { raiz, img, video, folha, iniciais, badge, nome, vida, vidaFill, vidaTxt, cooldowns, cooldownNodos, respawn };
}

function criarImagemFragmento(doc, elemento, linha, coluna) {
  const img = criarElemento(doc, 'img', 'cw-rt-fragment');
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  img.dataset.linha = String(linha);
  img.dataset.coluna = String(coluna);
  img.dataset.caminho = caminhoFragmentoIdle(elemento, linha, coluna) || '';
  img.style.left = `${(coluna - 1) * FRAGMENTO_IDLE_LARGURA}px`;
  img.style.top = `${(linha - 1) * FRAGMENTO_IDLE_ALTURA}px`;
  return img;
}

function cooldownMaximo(id, duracoes = {}) {
  return Math.max(1, Number(duracoes[id] ?? COOLDOWNS_UI[id]) || 1);
}

/**
 * Monta a tela visual desacoplada. `atualizar` recebe exatamente o estado imutável
 * que o loop expõe; sprites/nomes são apenas metadados de apresentação.
 */
export function criarTelaIdleTempoReal({
  raiz,
  obterApresentacao = () => ({}),
  duracoesCooldown = {},
  pixelsPorUnidade = PIXELS_POR_UNIDADE_PADRAO,
  cameraInicial = { x: 0, z: 0 },
  onZoom = () => {},
} = {}) {
  if (!raiz?.ownerDocument) throw new TypeError('Passe um elemento raiz do DOM para montar o campo do Idle.');
  const doc = raiz.ownerDocument;
  const host = criarElemento(doc, 'section', 'cw-rt-screen');
  host.setAttribute('aria-label', 'Campo de farm em tempo real');
  const rotate = criarElemento(doc, 'div', 'cw-rt-rotate', 'Gire o dispositivo para jogar na horizontal.');
  rotate.setAttribute('role', 'status');
  const stage = criarElemento(doc, 'div', 'cw-rt-stage');
  stage.setAttribute('aria-label', 'Campo visto de cima');
  const mapa = criarElemento(doc, 'div', 'cw-rt-map');
  mapa.setAttribute('aria-hidden', 'true');
  const mundoFragmentos = criarElemento(doc, 'div', 'cw-rt-fragment-world');
  mundoFragmentos.hidden = true;
  const fragmentos = [];
  for (let linha = 1; linha <= FRAGMENTOS_IDLE_LINHAS; linha += 1) {
    for (let coluna = 1; coluna <= FRAGMENTOS_IDLE_COLUNAS; coluna += 1) {
      const img = criarImagemFragmento(doc, null, linha, coluna);
      mundoFragmentos.append(img);
      fragmentos.push(img);
    }
  }
  mundoFragmentos.style.width = `${MAPA_IDLE_LARGURA}px`;
  mundoFragmentos.style.height = `${MAPA_IDLE_ALTURA}px`;
  mapa.append(mundoFragmentos);
  const caminho = criarElemento(doc, 'div', 'cw-rt-path');
  caminho.setAttribute('aria-hidden', 'true');
  const entidades = criarElemento(doc, 'div', 'cw-rt-entities');
  const aviso = criarElemento(doc, 'div', 'cw-rt-trigger');
  aviso.setAttribute('aria-live', 'polite');
  const hud = criarElemento(doc, 'div', 'cw-rt-hud');
  const marca = criarElemento(doc, 'div', 'cw-rt-brand');
  marca.innerHTML = '<span class="cw-rt-brand__spark">✦</span><span><b>CAMPO DE FARM</b><small>Combate automático</small></span>';
  const area = criarElemento(doc, 'div', 'cw-rt-area');
  const areaNome = criarElemento(doc, 'b', '', 'Área de farm');
  const areaLinha = criarElemento(doc, 'span', '', 'Campo aberto · visão automática');
  area.append(areaNome, areaLinha);
  const metricas = criarElemento(doc, 'div', 'cw-rt-metrics');
  const metricasAlvos = criarElemento(doc, 'span', '', 'ALVOS <b>0</b>');
  const metricasAbates = criarElemento(doc, 'span', '', 'ABATES <b>0</b>');
  metricas.append(metricasAlvos, metricasAbates);
  const status = criarElemento(doc, 'div', 'cw-rt-status');
  const statusDot = criarElemento(doc, 'i', 'cw-rt-status__dot');
  const statusTexto = criarElemento(doc, 'span', '', 'Farm contínuo');
  status.append(statusDot, statusTexto);
  const zoom = criarElemento(doc, 'div', 'cw-rt-zoom');
  zoom.setAttribute('aria-label', 'Zoom do campo');
  const zoomMenos = criarElemento(doc, 'button', '', '−');
  zoomMenos.type = 'button';
  zoomMenos.setAttribute('aria-label', 'Diminuir zoom');
  const zoomValor = criarElemento(doc, 'output', '', '100%');
  const zoomMais = criarElemento(doc, 'button', '', '+');
  zoomMais.type = 'button';
  zoomMais.setAttribute('aria-label', 'Aumentar zoom');
  zoom.append(zoomMenos, zoomValor, zoomMais);

  stage.append(mapa, caminho, entidades, aviso);
  hud.append(marca, area, metricas, status, zoom);
  host.append(stage, hud, rotate);
  raiz.replaceChildren(host);

  let zoomAtual = 1;
  let destroyed = false;
  const unidades = new Map();
  const leiturasAnteriores = new Map();
  const timersImpacto = new Map();
  const onZoomClick = (delta) => {
    zoomAtual = limitarZoomIdle(Math.round((zoomAtual + delta) * 100) / 100);
    zoomValor.value = `${Math.round(zoomAtual * 100)}%`;
    zoomValor.textContent = zoomValor.value;
    redesenharPosicoes();
    onZoom(zoomAtual);
  };
  const onMenos = () => onZoomClick(-ZOOM_IDLE_PASSO);
  const onMais = () => onZoomClick(ZOOM_IDLE_PASSO);
  zoomMenos.addEventListener('click', onMenos);
  zoomMais.addEventListener('click', onMais);
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => redesenharPosicoes());
  resizeObserver?.observe(stage);

  let ultimoEstado = null;
  let ultimaMeta = {};
  let areaAtual = null;
  let fundoAtual = '';
  let fragmentosAtivos = false;
  let elementoFragmentos = null;
  let pixelsPorUnidadeAtual = pixelsPorUnidade;
  const camera = { x: Number(cameraInicial?.x) || 0, z: Number(cameraInicial?.z) || 0 };

  function definirArea(area, detalhes = {}) {
    if (typeof area === 'string') area = { id: area };
    if (!area || typeof area !== 'object') return;
    areaAtual = area;
    const id = String(area.id ?? area.regiaoId ?? detalhes.areaId ?? '').trim();
    const idAnterior = host.dataset.areaId || '';
    if (id) host.dataset.areaId = id;
    else delete host.dataset.areaId;
    if (id !== idAnterior) {
      const enquadramento = escalaCameraAreaFarm(area);
      if (enquadramento) {
        camera.x = enquadramento.x;
        camera.z = enquadramento.z;
        // Câmera que segue o líder: a janela mostra cerca de 40% da largura da área.
        pixelsPorUnidadeAtual = 1280 / (enquadramento.larguraSqm * 0.4);
      } else {
        camera.x = Number(cameraInicial?.x) || 0;
        camera.z = Number(cameraInicial?.z) || 0;
        pixelsPorUnidadeAtual = pixelsPorUnidade;
      }
    }
    areaNome.textContent = String(area.nome ?? area.name ?? detalhes.nomeArea ?? 'Área de farm');
    const faixa = Array.isArray(area.faixaNivel) ? area.faixaNivel : null;
    const faixaTexto = faixa ? `Nível ${faixa[0]}–${faixa[1]}` : '';
    areaLinha.textContent = String(detalhes.subtitulo ?? area.subtitulo ?? (faixaTexto ? `${faixaTexto} · farm automático` : 'Campo aberto · visão automática'));

    const elemento = slugElementoIdle(area.elemento ?? detalhes.elemento ?? area.id ?? area.regiaoId);
    const usarFragmentos = Boolean((area.fragmentos ?? area.usarFragmentos ?? detalhes.fragmentos) && elemento);
    if (usarFragmentos) {
      const elementoMudou = !fragmentosAtivos || elementoFragmentos !== elemento;
      fragmentosAtivos = true;
      elementoFragmentos = elemento;
      if (elementoMudou) {
        // A densidade é escolhida na entrada, nunca durante a patrulha/zoom.
        const previaAgua = elemento === 'agua' ? String(area.fundo ?? '').trim() : '';
        const via = previaAgua ? new URL(previaAgua, import.meta.url).href.replace(/["\\]/g, '\\$&') : '';
        // A miniatura, do mesmo master, cobre peças em trânsito ou ausentes
        // usando exatamente a transformação do mundo; não se move separadamente.
        mundoFragmentos.style.backgroundImage = via ? `url("${via}")` : '';
        mundoFragmentos.style.backgroundSize = via ? '100% 100%' : '';
        const leve = elemento === 'agua' && (mapa.clientWidth || doc.documentElement.clientWidth || 1280) <= 880;
        for (const img of fragmentos) {
          img.removeAttribute('src');
          img.dataset.caminho = caminhoFragmentoIdle(elemento, img.dataset.linha, img.dataset.coluna, { leve }) || '';
          img.dataset.carregado = 'false';
          const { linhas, altura } = gradeIdle(elemento);
          img.hidden = Number(img.dataset.linha) > linhas;
          // O WebP tem 16 px de imagem vizinha de cada lado para o codec.
          // A margem é cortada no navegador; não altere o mundo nem o culling.
          const margem = elemento === 'agua' ? (leve ? 25 : 16) : 0;
          img.style.left = `${(Number(img.dataset.coluna) - 1) * FRAGMENTO_IDLE_LARGURA - margem}px`;
          img.style.top = `${(Number(img.dataset.linha) - 1) * altura - margem}px`;
          img.style.width = `${FRAGMENTO_IDLE_LARGURA + 2 * margem}px`;
          img.style.height = `${altura + 2 * margem}px`;
          img.style.clipPath = margem ? `inset(${margem - .25}px)` : '';
        }
      }
      fundoAtual = '';
      mapa.style.backgroundImage = 'none';
      mapa.style.backgroundSize = '';
      mapa.style.backgroundPosition = '';
      mapa.classList.add('cw-rt-map--fragmentos');
      mapa.classList.remove('cw-rt-map--area');
      host.classList.add('cw-rt-screen--fundo-area');
      mundoFragmentos.hidden = false;
      caminho.hidden = true;
      atualizarFundoMundo();
      return;
    }
    fragmentosAtivos = false;
    elementoFragmentos = null;
    mundoFragmentos.hidden = true;
    for (const img of fragmentos) {
      img.removeAttribute('src');
      img.dataset.carregado = 'false';
    }
    mapa.classList.remove('cw-rt-map--fragmentos');
    const fundo = String(area.fundo ?? area.background ?? detalhes.fundo ?? '').trim();
    if (fundo === fundoAtual && fundo) return;
    fundoAtual = fundo;
    if (!fundo) {
      mapa.style.backgroundImage = '';
      mapa.classList.remove('cw-rt-map--area');
      host.classList.remove('cw-rt-screen--fundo-area');
      caminho.hidden = false;
      return;
    }
    const url = new URL(fundo, import.meta.url).href.replace(/["\\]/g, '\\$&');
    mapa.style.backgroundImage = `url("${url}")`;
    mapa.style.backgroundRepeat = 'no-repeat';
    mapa.classList.add('cw-rt-map--area');
    host.classList.add('cw-rt-screen--fundo-area');
    caminho.hidden = true;
  }

  // Posiciona o fundo para que o mapa inteiro acompanhe a câmera (o mapa é o mundo).
  function atualizarFundoMundo() {
    const area = areaAtual;
    const L = Number(area?.larguraSqm), A = Number(area?.alturaSqm);
    if (!(L > 0) || !(A > 0)) return;
    const w = mapa.clientWidth || 1280, h = mapa.clientHeight || 720;
    if (fragmentosAtivos && elementoFragmentos) {
      const fator = (w / 1280) * zoomAtual;
      const escalaX = MAPA_IDLE_LARGURA / L;
      const escalaY = MAPA_IDLE_ALTURA / A;
      const left = w / 2 - camera.x * escalaX * fator;
      const top = h / 2 - camera.z * escalaY * fator;
      mundoFragmentos.style.transform = `translate(${left}px, ${top}px) scale(${fator})`;
      const visiveis = new Set(calcularFragmentosVisiveisIdle({ area: { larguraSqm: L, alturaSqm: A, elemento: elementoFragmentos }, camera, largura: w, altura: h, zoom: zoomAtual }).map(({ linha, coluna }) => `${linha}:${coluna}`));
      for (const img of fragmentos) {
        const chave = `${img.dataset.linha}:${img.dataset.coluna}`;
        const caminhoSrc = visiveis.has(chave) ? img.dataset.caminho : null;
        const url = caminhoSrc ? new URL(caminhoSrc, import.meta.url).href : '';
        if (url && img.src !== url) {
          img.src = url;
          img.dataset.carregado = 'true';
        } else if (!url && img.hasAttribute('src')) {
          img.removeAttribute('src');
          img.dataset.carregado = 'false';
        }
      }
      return;
    }
    if (!mapa.style.backgroundImage) return;
    const topo = projetarPosicaoIdle({ x: 0, z: 0 }, { largura: w, altura: h, zoom: zoomAtual, camera, pixelsPorUnidade: pixelsPorUnidadeAtual });
    const fim = projetarPosicaoIdle({ x: L, z: A }, { largura: w, altura: h, zoom: zoomAtual, camera, pixelsPorUnidade: pixelsPorUnidadeAtual });
    mapa.style.backgroundSize = `${Math.round(fim.x - topo.x)}px ${Math.round(fim.y - topo.y)}px`;
    mapa.style.backgroundPosition = `${Math.round(topo.x)}px ${Math.round(topo.y)}px`;
  }

  function desenharCooldowns(nodos, mapaCooldowns) {
    for (const [id] of HABILIDADES_UI) {
      const restante = Math.max(0, Number(mapaCooldowns?.[id]) || 0);
      const maximo = cooldownMaximo(id, duracoesCooldown);
      const progresso = Math.max(0, Math.min(1, 1 - restante / maximo));
      const nodo = nodos[id];
      nodo.style.setProperty('--cw-cd-ready', String(progresso));
      nodo.classList.toggle('pronto', restante <= 0);
      nodo.title = restante > 0 ? `${id}: ${(restante / 1000).toFixed(1)} s` : `${id}: pronto`;
      nodo.setAttribute('aria-label', nodo.title);
    }
  }

  function desenharEntidade(unidade, lado) {
    const uid = String(unidade?.uid ?? '');
    if (!uid) return;
    let nodo = unidades.get(uid);
    if (!nodo) {
      nodo = criarUnidade(doc);
      nodo.raiz.dataset.uid = uid;
      entidades.append(nodo.raiz);
      unidades.set(uid, nodo);
    }
    const visualBase = obterApresentacao(uid, unidade) || {};
    const visual = lado === 'lider' ? { ...visualBase, ...(ultimaMeta.apresentacaoLider || {}) } : visualBase;
    const aliado = lado === 'lider' || Boolean(visual.aliado ?? (lado === 'aliado' || unidade.lado === 'aliado'));
    const morto = Number(unidade.hp) <= 0;
    const leftTop = projetarPosicaoIdle(unidade, {
      largura: stage.clientWidth,
      altura: stage.clientHeight,
      zoom: zoomAtual,
      camera,
      pixelsPorUnidade: fragmentosAtivos && Number(areaAtual?.larguraSqm) > 0
        ? MAPA_IDLE_LARGURA / Number(areaAtual.larguraSqm) : pixelsPorUnidadeAtual,
      pixelsPorUnidadeY: fragmentosAtivos && Number(areaAtual?.alturaSqm) > 0
        ? MAPA_IDLE_ALTURA / Number(areaAtual.alturaSqm) : pixelsPorUnidadeAtual,
    });
    nodo.raiz.style.left = `${leftTop.x}px`;
    nodo.raiz.style.top = `${leftTop.y}px`;
    nodo.raiz.style.setProperty('--cw-unit-scale', String(leftTop.escala));
    nodo.raiz.classList.toggle('aliado', aliado);
    nodo.raiz.classList.toggle('inimigo', !aliado);
    nodo.raiz.classList.toggle('lider', lado === 'lider');
    nodo.raiz.classList.toggle('caido', morto);
    const nome = String(visual.nome ?? unidade.nome ?? uid);
    nodo.nome.textContent = nome;
    nodo.raiz.setAttribute('aria-label', lado === 'lider' && !Number.isFinite(unidade.hp)
      ? nome : `${nome}, ${morto ? 'derrotado' : `HP ${unidade.hp} de ${unidade.hpMax}`}`);
    const usaFolha = Boolean(visual.sprite && Number.isInteger(visual.quadroFolha));
    if (visual.video && nodo.video.getAttribute('src') !== visual.video) {
      delete nodo.video.dataset.falhou;
      nodo.video.src = visual.video;
    }
    if (visual.sprite && !usaFolha && nodo.img.getAttribute('src') !== visual.sprite) {
      delete nodo.img.dataset.falhou;
      nodo.img.src = visual.sprite;
    }
    const decidirMidia = () => {
      const usaVideo = !usaFolha && Boolean(visual.video && !nodo.video.dataset.falhou);
      const usaImg = !usaFolha && !usaVideo && Boolean(visual.sprite && !nodo.img.dataset.falhou);
      nodo.video.hidden = !usaVideo;
      nodo.img.hidden = !usaImg;
      nodo.folha.hidden = !usaFolha;
      nodo.iniciais.hidden = usaVideo || usaImg || usaFolha;
      if (!nodo.iniciais.hidden) nodo.iniciais.textContent = String(visual.sigla ?? nome.slice(0, 1).toUpperCase());
    };
    nodo.img.onerror = () => { nodo.img.dataset.falhou='1'; decidirMidia(); };
    nodo.video.onerror = () => { nodo.video.dataset.falhou='1'; decidirMidia(); };
    if (usaFolha) {
      nodo.folha.style.backgroundImage = `url("${visual.sprite}")`;
      nodo.folha.style.backgroundPositionX = `${visual.quadroFolha * 100 / 3}%`;
    }
    if (!visual.video && nodo.video.hasAttribute('src')) {
      nodo.video.pause();
      nodo.video.removeAttribute('src');
      nodo.video.load();
    }
    decidirMidia();
    const elemento = String(visual.elemento ?? unidade.elemento ?? '');
    nodo.badge.textContent = visual.iconeElemento ?? '';
    nodo.badge.hidden = !nodo.badge.textContent;
    if (elemento) nodo.raiz.dataset.elemento = elemento.toLowerCase();
    else delete nodo.raiz.dataset.elemento;
    const hpPct = percentualVidaIdle(unidade);
    nodo.vidaFill.style.width = `${hpPct}%`;
    nodo.vidaTxt.textContent = `${Math.max(0, Math.round(Number(unidade.hp) || 0))}/${Math.max(1, Math.round(Number(unidade.hpMax) || 1))}`;
    const mostraVida = lado !== 'lider' || Number.isFinite(Number(unidade.hpMax));
    nodo.vida.hidden = !mostraVida;
    const cooldowns = ultimoEstado?.cooldowns?.[uid] ?? unidade.cooldowns;
    nodo.cooldowns.hidden = lado === 'lider' && !visual.mostrarCooldowns;
    if (!nodo.cooldowns.hidden) desenharCooldowns(nodo.cooldownNodos, cooldowns);
    const tempoMorto = Math.max(0, Number(unidade.mortoHaMs) || 0);
    const tempoRespawn = Math.max(0, Number(visual.tempoRespawnMs ?? 10_000) - tempoMorto);
    nodo.respawn.textContent = morto ? `↻ ${Math.ceil(tempoRespawn / 1000)}s` : '';
    nodo.respawn.hidden = !morto;
  }

  function redesenharPosicoes() {
    if (!ultimoEstado || destroyed) return;
    atualizarFundoMundo();
    const aliados = ultimoEstado.aliados || [];
    const inimigos = ultimoEstado.inimigos || [];
    const lider = normalizarLiderParaTela(ultimaMeta.lider ?? ultimoEstado.lider);
    const atuais = [...aliados, ...inimigos, ...(lider ? [lider] : [])];
    const idsAtuais = new Set(atuais.map((unidade) => String(unidade?.uid ?? '')).filter(Boolean));
    for (const [uid, nodo] of unidades) {
      if (idsAtuais.has(uid)) continue;
      nodo.raiz.remove();
      unidades.delete(uid);
      leiturasAnteriores.delete(uid);
      const timer = timersImpacto.get(uid);
      if (timer) clearTimeout(timer);
      timersImpacto.delete(uid);
    }
    for (const unidade of aliados) desenharEntidade(unidade, 'aliado');
    for (const unidade of inimigos) desenharEntidade(unidade, 'inimigo');
    if (lider) desenharEntidade(lider, 'lider');
  }

  function atualizar(estado, meta = {}) {
    if (destroyed || !estado) return;
    if (meta.area || meta.areaId || meta.fundo || estado.area || estado.areaId) {
      definirArea(meta.area ?? estado.area ?? meta.areaId ?? estado.areaId, meta);
    } else if (meta.nomeArea || meta.subtitulo) {
      areaNome.textContent = String(meta.nomeArea ?? areaNome.textContent);
      areaLinha.textContent = String(meta.subtitulo ?? areaLinha.textContent);
    }
    ultimaMeta = meta;
    host.classList.toggle('cw-rt-teste-manual', Boolean(meta.modoManual));
    if (meta.modoManual) {
      marca.querySelector('small').textContent = 'Patrulha pausada';
      areaLinha.textContent = 'Movimento de teste';
    }
    const lider = normalizarLiderParaTela(meta.lider ?? estado.lider);
    if (lider && Number.isFinite(Number(lider.x)) && Number.isFinite(Number(lider.z))) {
      camera.x = Number(lider.x);
      camera.z = Number(lider.z);
    }
    atualizarFundoMundo();
    const atuais = [...(estado.aliados || []), ...(estado.inimigos || []), ...(lider ? [lider] : [])];
    for (const unidade of atuais) {
      const uid = String(unidade?.uid ?? '');
      if (!uid) continue;
      const anterior = leiturasAnteriores.get(uid);
      const x = Number(unidade.x) || 0;
      const z = Number(unidade.z ?? unidade.y) || 0;
      const hp = Number(unidade.hp) || 0;
      const nodo = unidades.get(uid);
      const moveu = Boolean(anterior && (Math.abs(anterior.x - x) > 0.0001 || Math.abs(anterior.z - z) > 0.0001));
      nodo?.raiz.classList.toggle('movendo', moveu);
      if (anterior && hp < anterior.hp && nodo) {
        nodo.raiz.classList.add('atingido');
        const timerAnterior = timersImpacto.get(uid);
        if (timerAnterior) clearTimeout(timerAnterior);
        timersImpacto.set(uid, setTimeout(() => {
          nodo.raiz.classList.remove('atingido');
          timersImpacto.delete(uid);
        }, 260));
      }
      leiturasAnteriores.set(uid, { x, z, hp });
    }
    ultimoEstado = estado;
    const vivos = (estado.inimigos || []).filter((i) => Number(i.hp) > 0).length;
    const abates = Math.max(0, Number(estado.abates) || 0);
    if (!areaAtual) {
      areaNome.textContent = String(meta.nomeArea ?? 'Área de farm');
      areaLinha.textContent = String(meta.subtitulo ?? 'Campo aberto · visão automática');
    }
    metricasAlvos.innerHTML = `ALVOS <b>${vivos}</b>`;
    metricasAbates.innerHTML = `ABATES <b>${abates}</b>`;
    status.classList.toggle('pausado', Boolean(estado.pausado));
    statusTexto.textContent = meta.modoManual ? 'Teste sem recompensas' : estado.pausado ? 'Equipe precisa reviver' : 'Farm contínuo';
    statusDot.classList.toggle('pausado', Boolean(estado.pausado));
    const textoGatilho = meta.modoManual ? 'PATRULHA PAUSADA · movimento de teste' : estado.pausado
      ? 'FARM PAUSADO · aguarde o retorno da equipe'
      : vivos > 0
        ? `AGGRO AUTOMÁTICO · ${vivos} ${vivos === 1 ? 'alvo no campo' : 'alvos no campo'}`
        : 'AGGRO AUTOMÁTICO · procurando alvos na área';
    if (aviso.textContent !== textoGatilho) aviso.textContent = textoGatilho;
    aviso.classList.toggle('pausado', Boolean(estado.pausado));
    redesenharPosicoes();
  }

  function destruir() {
    if (destroyed) return;
    destroyed = true;
    zoomMenos.removeEventListener('click', onMenos);
    zoomMais.removeEventListener('click', onMais);
    resizeObserver?.disconnect();
    for (const timer of timersImpacto.values()) clearTimeout(timer);
    timersImpacto.clear();
    host.remove();
    unidades.clear();
    leiturasAnteriores.clear();
  }

  return {
    atualizar,
    definirArea,
    destruir,
    getZoom: () => zoomAtual,
    getArea: () => areaAtual,
    setZoom(valor) {
      zoomAtual = limitarZoomIdle(valor);
      zoomValor.value = `${Math.round(zoomAtual * 100)}%`;
      zoomValor.textContent = zoomValor.value;
      redesenharPosicoes();
      onZoom(zoomAtual);
    },
  };
}
