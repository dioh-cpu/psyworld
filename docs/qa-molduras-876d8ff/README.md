# Revisão visual das molduras do PR #224

Base: `lab` em `876d8ff2734bdc2c6e390106882056690f04b20d`.

Capturas feitas no Chromium local em `844×390` (paisagem) e `390×844` (retrato). Os PNGs originais foram convertidos para WebP apenas para reduzir o tamanho dos anexos. Cada imagem mostra o estado visível da tela no momento da captura.

| Tela | Paisagem | Retrato | Resultado visual |
|---|---|---|---|
| Refúgio | [captura](landscape/refugio.webp) | [captura](portrait/refugio.webp) | Sem corte lateral. A moldura própria não aparece no cenário do Refúgio. |
| Batalha | [captura](landscape/batalha.webp) | [captura](portrait/batalha.webp) | Arena em tela cheia; não há quadro externo. A arte `moldura-batalha.png` não é aplicada. |
| Vitória | [captura](landscape/vitoria.webp) | [captura](portrait/vitoria.webp) | O resultado usa `glamour/painel-resultados.png`, não `moldura-resultado-vitoria.png`. |
| Derrota | [captura](landscape/derrota.webp) | [captura](portrait/derrota.webp) | O resultado usa o mesmo painel genérico; `moldura-resultado-derrota.png` não é aplicada. Texto e ações estão visíveis. |
| Campanha Mini | [captura](landscape/campanha-mini.webp) | [captura](portrait/campanha-mini.webp) | A tela abre e rola em ambas as orientações; a moldura PNG não aparece. |
| Essências | [captura](landscape/essencias.webp) | [captura](portrait/essencias.webp) | Usa a moldura geral de Relíquias; `moldura-essencias.png` não é aplicada. |
| Ficha | [captura](landscape/ficha.webp) | [captura](portrait/ficha.webp) | Usa o painel Equipe; `moldura-ficha-onirico.png` não é aplicada. |
| Domador | [captura](landscape/domador.webp) | [captura](portrait/domador.webp) | A aba Domadores usa o painel Equipe; `moldura-domador-perfil.png` não aparece. |
| Mundo | [captura](landscape/mundo.webp) | [captura](portrait/mundo.webp) | Usa o modal Mundo próprio; `moldura-mundo.png` não aparece. |
| Login | [captura](landscape/login.webp) | [captura](portrait/login.webp) | Usa o painel de Login atual; `moldura-login-7-dias.png` não aparece. |
| Configurações | [captura](landscape/configuracoes.webp) | [captura](portrait/configuracoes.webp) | Usa o modal Configurações próprio; `moldura-configuracoes.png` não aparece. |
| Eventos | [captura](landscape/eventos.webp) | [captura](portrait/eventos.webp) | Usa o modal de Halloween atual; `moldura-eventos.png` não aparece. |
| Torres | [captura](landscape/torres.webp) | [captura](portrait/torres.webp) | Moldura permanece dentro do painel. Nos dois cantos superiores, o ornamento chega perto do título; no retrato, a folhagem da esquerda passa atrás da linha do título, mas as letras continuam legíveis. Nenhum botão foi cortado. |
| Calabouços | [captura](landscape/calaboucos.webp) | [captura](portrait/calaboucos.webp) | Moldura permanece dentro do painel. O detalhe do topo chega perto do título e dos filtros; não encontrei texto totalmente encoberto. Conteúdo longo segue no scroll interno. |

## Conclusão

Nas capturas, não há rolagem horizontal nem arte escapando da caixa externa dos painéis em que a `border-image` está ativa. A revisão encontrou **crowding visual** no título de Torres e próximo ao cabeçalho/filtros dos Calabouços, sem perda de leitura. O principal bloqueio é de aplicação: vários PNGs específicos existem no repositório, mas os componentes reais dessas telas não usam essas imagens.

Verificação estática: o CSS de molduras em `regiao1-expansao.js` seleciona `#modal-exp[data-tela] .exp-corpo > .bl`. Campanha Mini, resultados, Mundo, Login, Configurações e Eventos usam componentes/IDs próprios. A ficha, Domador e Essências são estados/abas de Equipe/Relíquias e não selecionam as molduras dedicadas que estão no README.
