// Ping de acesso ao link de teste da lab (ntfy).
// Dispara UMA vez por carregamento da página de teste, somente quando a URL
// tem ?testeLocal=1 (o link de teste). Todos os acessos contam, inclusive os
// do João — o próprio F5 dele é o teste vivo de que o ping funciona.
// Envio best-effort: nunca bloqueia nem quebra o jogo (try/catch, sem await,
// keepalive). Sem cabeçalhos personalizados para não disparar preflight CORS.
// Tópico ntfy: cw-lab-acessos-x7k2q9 — assinar no app ntfy para receber o push
// em tempo real; as mensagens ficam salvas no tópico e servem de log.
// Não muda gameplay, balanceamento, arte ou save. Reversão: reverter o PR na lab.

(function () {
  try {
    var params = new URLSearchParams(window.location.search || '');
    if (params.get('testeLocal') !== '1') return;
    var hora = new Date().toLocaleString('pt-BR', {
      timeZone: 'America/Fortaleza',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    fetch('https://ntfy.sh/cw-lab-acessos-x7k2q9', {
      method: 'POST',
      body: 'Lab de teste aberta — ' + hora + ' -03 (testeLocal=1)',
      keepalive: true
    }).catch(function () {});
  } catch (_) {}
})();
