export function exibirReforcoReliquia(r, fmtAttr, devolverFoco) {
  const dlg = document.createElement('dialog');
  dlg.dataset.relRefFeedback = '';
  dlg.setAttribute('aria-labelledby', 'rel-ref-titulo');
  dlg.style.cssText = 'box-sizing:border-box;width:min(430px,calc(100vw - 24px));max-height:85dvh;overflow:auto;background:#231a32;color:#fff4ea;border:1px solid #cdad73;border-radius:12px;padding:14px;font:14px system-ui';
  dlg.innerHTML = '<h2 id="rel-ref-titulo" style="margin:0">Fortalecimento</h2><p role="status"></p><progress aria-label="Progresso do reforço" style="width:100%"></progress><ul style="padding-inline-start:20px"></ul><button type="button" class="btn-pri" data-rel-ref-fechar>Fechar</button>';
  const status = dlg.querySelector('[role=status]'), progresso = dlg.querySelector('progress'), lista = dlg.querySelector('ul'), fechar = dlg.querySelector('button');
  let ocupada = r.ok;
  fechar.disabled = ocupada;
  fechar.onclick = () => dlg.close();
  dlg.addEventListener('cancel', e => { if (ocupada) e.preventDefault(); });
  dlg.addEventListener('close', () => { dlg.remove(); devolverFoco?.(); }, { once:true });
  document.body.append(dlg);
  dlg.showModal();
  if (!r.ok) {
    status.textContent = `Não foi possível fortalecer. ${r.motivo} Nada foi gasto.`;
    progresso.hidden = lista.hidden = true; fechar.focus(); return;
  }
  progresso.max = r.passos.length; progresso.value = 0;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bases = [r.antes.principal, ...r.antes.secundarios];
  function pintar(p, i, final) {
    progresso.value = i + 1;
    status.textContent = final ? `Reforço concluído: +${r.antes.nivel} → +${p.nivel} · ${r.ouro.toLocaleString('pt-BR')} ouro`
      : `Fortalecendo +${p.nivel} · ${i+1}/${r.passos.length}`;
    lista.replaceChildren(...[p.principal, ...p.secundarios].map((a, indice) => {
      const li=document.createElement('li');
      const antes=bases[indice]?.attr === a.attr ? bases[indice].valor : undefined;
      li.textContent = antes === undefined ? `Novo: ${fmtAttr(a.attr,a.valor)}`
        : `${fmtAttr(a.attr,antes)} → ${fmtAttr(a.attr,a.valor)}`;
      return li;
    }));
    if (final) { ocupada = false; fechar.disabled = false; fechar.focus(); }
  }
  if (reduz) { pintar(r.depois, r.passos.length - 1, true); return; }
  pintar(r.passos[0], 0, r.passos.length === 1);
  for (let i=1;i<r.passos.length;i++) setTimeout(() => {
    if (dlg.open) pintar(r.passos[i],i,i===r.passos.length-1);
  },i*170);
}
