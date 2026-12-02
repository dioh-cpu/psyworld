// Catálogo demonstrativo: sem serviços externos, dados da conta ou alteração do jogo.
export const PRECO_REFERENCIA_KIT = 'R$ 4,99';
export const INICIAIS_KIT = Object.freeze({
  brasinha: 'Brasinha',
  gotalume: 'Gotalume',
  sementil: 'Sementil',
});
const ARTE = '../../../assets/confusion/interface/';
const CSS = `
#kit-boas-vindas { background:#131b31; border:0; border-radius:10px; margin:8px 0 12px; color:#f5f6ff; }
#kit-boas-vindas summary { cursor:pointer; padding:8px 12px; min-height:42px; box-sizing:border-box; font-weight:700; }
#kit-boas-vindas :is(summary,select):focus-visible { outline:2px solid #93e4ff; outline-offset:2px; }
#kit-boas-vindas .cw-kit-corpo { padding:0 12px 10px; }
#kit-boas-vindas p { margin:4px 0 7px; }
#kit-boas-vindas select { min-height:34px; max-width:100%; font:inherit; color:#f5f6ff; background:#283852; }
#kit-boas-vindas ol { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; list-style:none; padding:0; margin:7px 0 0; }
#kit-boas-vindas li { min-width:0; padding:5px; text-align:center; overflow-wrap:anywhere; border-radius:7px; background:#1c2842; }
#kit-boas-vindas [hidden] { display:none !important; }
#kit-boas-vindas img { display:block; height:clamp(40px,14dvh,92px); width:100%; object-fit:contain; margin-bottom:3px; }
#kit-boas-vindas small { display:block; color:#cfd9ec; }
`;

export function montarKitBoasVindas(host) {
  if (!host || host.dataset.kitMontado) return;
  host.dataset.kitMontado = 'true';
  const estilo = host.ownerDocument.createElement('style');
  estilo.textContent = CSS;
  host.ownerDocument.head.append(estilo);
  host.innerHTML = `<summary>Kit Boas-vindas · Prévia</summary>
    <div class="cw-kit-corpo">
      <p><b>Preço de referência: ${PRECO_REFERENCIA_KIT} (simulado).</b> Sem cobrança, assinatura ou entrega. Artes ilustrativas.</p>
      <label for="cw-kit-inicial">Qual inicial você quer visualizar?</label>
      <select id="cw-kit-inicial"><option value="">Selecione um inicial</option>${Object.entries(INICIAIS_KIT).map(([id,nome]) => `<option value="${id}">${nome}</option>`).join('')}</select>
      <ol aria-label="Três cosméticos fixos">
        <li><img data-kit-retrato hidden alt=""><b>Skin Brasa do Refúgio</b><small data-kit-nome>Prévia para um dos três iniciais</small></li>
        <li><img src="${ARTE}vfx/aura-luz.png" alt="" loading="lazy"><b>Efeito visual de entrada</b></li>
        <li><img src="${ARTE}estrategia/reinos/01/fazenda.webp" alt="" loading="lazy"><b>Lanterna decorativa da Fazenda</b><small>Item provisório · imagem da Fazenda</small></li>
      </ol>
      <p>Só aparência. Não muda o seu inicial, tier, atributos ou itens grátis.</p>
    </div>`;
  const seletor = host.querySelector('#cw-kit-inicial'), imagem = host.querySelector('[data-kit-retrato]'), nome = host.querySelector('[data-kit-nome]');
  const mostrar = () => {
    const escolhido = Object.hasOwn(INICIAIS_KIT, seletor.value);
    imagem.hidden = !escolhido;
    if (escolhido) imagem.src = `${ARTE}descanso-v1/iniciais/${seletor.value}.webp`;
    else imagem.removeAttribute('src');
    nome.textContent = escolhido ? `${INICIAIS_KIT[seletor.value]} · retrato ilustrativo` : 'Prévia para um dos três iniciais';
  };
  seletor.addEventListener('change', mostrar);
  host.addEventListener('toggle', () => { if (!host.open) { seletor.value = ''; mostrar(); } });
}

if (typeof document !== 'undefined') montarKitBoasVindas(document.getElementById('kit-boas-vindas'));
