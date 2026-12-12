# Fases e critérios de aceite

Cada fase é um PR pequeno para `lab`. Só passa para a próxima com os critérios conferidos em 914×411, 568×320 e 1280×800, e com os testes em Node passando.

## Fase 0 — preparação
Branch a partir de `lab`; Three.js em `vendor/three/`; código em `confusion/web/teste-quarteirao/mundo3d/`; liga só com `?visual=mundo3d`. Confirmar e preencher a tabela de `03-sistemas-psyworld.md`.
**Aceite:** sem o parâmetro o jogo é idêntico; tabela de sistemas preenchida com arquivo e função de cada um.

## Fase 1 — mapa andável
Câmera fixa sem zoom com giro de 90°, grade com alturas, colisão, jogador como sprite de 4 diagonais. Referências do pacote v3 incluem o protótipo e `02-camera-e-sprites.md`.
**Aceite:** os 7 critérios da Fase 1 do pacote anterior (sem atravessar paredes nos 4 giros, degrau de 0,5, quadro certo ao girar, sem zoom, giro sem acumular, 60 fps no PC, controles usáveis em 568×320).

## Fase 2 — mundo aberto em chunks
Chunks de 32×32 carregados ao redor do jogador e descartados longe; formato de região em JSON; uma região de teste com 3 biomas.
**Aceite:** andar de ponta a ponta sem tela de carregamento nem travada visível; memória estável depois de 10 min andando; menos de 150 chamadas de desenho; colisão igual na borda entre chunks.

## Fase 3 — Oníricos no mundo
Aparecimento por bioma/horário com limite de ativos, andar à toa, temperamento (curioso, arisco, agressivo), sumir longe, Shiny com brilho.
**Aceite:** nunca nascem dentro de parede ou água; no máximo N ativos; arisco foge, agressivo persegue até um raio; o mesmo bioma sempre usa a tabela certa (teste com semente).

## Fase 4 — batalha a partir do mundo
Encostar abre a batalha atual com transição; voltar ao mesmo ponto; Onírico vencido some do mundo (ou fica atordoado, se houver combate no mundo).
**Aceite:** entrar e sair 20 vezes sem erro nem vazamento; posição e giro da câmera mantidos; regras de batalha intactas.

## Fase 5 — captura com esferas oníricas
Tudo de `04-captura-esferas-oniricas.md`: atordoado com estrelinhas, botão "Capturar", chance por tier/level, 3 balanços, fuga, entrada na coleção, save.
**Aceite:** os 6 testes obrigatórios da captura passam; estrelinhas na cabeça certa em 3 espécies; botão legível e tocável em 568×320.

## Fase 6 — sistemas
Mochila, equipe/formação, coleção, campanha, torre, calabouços, passe, eventos e diálogos ligados pelos pontos de entrada.
**Aceite:** cada linha da tabela de sistemas abre a partir do mundo e volta para ele; save antigo carrega; save novo guarda região, posição e capturas.

## Fase 7 — conteúdo e polimento
Editor ou importação do Tiled para regiões; ciclo dia/noite (sugestão); oclusão de paredes; viagem rápida (sugestão); arte da Vassago no lugar dos placeholders.
**Aceite:** uma região nova entra só com arquivos de dados; jogador nunca some atrás de parede; desempenho das fases anteriores mantido no celular.

## Ideias futuras (fora do escopo)
Multiplayer, montaria, clima dinâmico, construção.
