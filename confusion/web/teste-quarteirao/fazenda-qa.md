# Fazenda: protótipo de teste
Em um checkout completo da branch, rode `python -m http.server 8940` na raiz e abra `http://localhost:8940/confusion/web/teste-quarteirao/fazenda-qa.html?piloto=1`. Não há atalho na Lab nem conexão com economia/saves; A página não carrega sem `?piloto=1` e só funciona nesse caminho no localhost ou no [endereço explícito de teste da Lab](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/fazenda-qa.html?piloto=1), depois de publicada. A produção não é aceita. Tempo e quantidade são fixtures reversíveis.

1. Abra **Mochila de teste**: saldo inicial zero. Após o primeiro ciclo de teste, os três prédios vazios adicionam um material cada, automaticamente.
2. Em **Postos**, selecione um Onírico de elemento compatível e clique **Designar**. Cada UID ocupa uma única vaga. O piloto tem cinco vagas globais (parâmetro, não 5 por prédio); o elenco de teste tem seis. Mina usa Terra, que é um elemento do jogo separado de Pedra.
3. Veja idle/andar perto do posto via resolvedor oficial de clipes da evolução; se o vídeo não carregar ou movimento reduzido estiver ativo, a arte estática permanece. Remover retorna a unidade à lista sem perda; só reduz seu bônus no posto correspondente. Recursos já produzidos ficam na Mochila de teste enquanto a página estiver aberta.

Fixture: a cada 8 segundos, cada posto entrega base 1, somada a +1 por presença e +tier por unidade. Sem moeda, custos, rendimento offline, timers persistentes, incubação, cruzamento ou mutação. Nenhum número é proposta aprovada para o jogo. Recarregar reinicia o sandbox.

Testes do modelo: `node --test confusion/web/teste-quarteirao/fazenda-qa.test.mjs`.

## Visão espacial
Adicione `&vista=espacial` ao link opt-in. A versão anterior (sem `vista`) continua disponível. Selecione uma construção no cenário para abrir seu painel; a produção continua em todos os postos e os Oníricos caminham junto ao próprio posto. O painel mostra a base e a contribuição individual. A Incubadora tem um ovo inteiramente descartável e um brilho no posto quando fica pronto. Nada sai do sandbox ao fechar ou recarregar.

Artes integradas em `assets/confusion/interface/fazenda-piloto/`: `cenario.webp` (16:9), `fornalha.webp`, `madeireira.webp`, `mina.webp`, `incubadora.webp` (objetos com transparência). Posições em percentuais no mapa `POSICOES_FAZENDA`. Sem arquivos, permanecem o cenário simples e os botões com rótulos: isso é um fallback, não substitui o conjunto ilustrado. Não há alterações na incubadora da conta.
A passagem central e o primeiro plano ficam livres para etapas futuras de expansão; nenhuma regra de nível, custo ou materiais foi definida aqui.
