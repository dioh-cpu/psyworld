# As Doze Marés do Sonho — revisão da Campanha Mini

Este PR retoma o roteiro do piloto em cima do código atual, sem substituir a cinemática aprovada do Vale. São **218 diálogos antes da primeira batalha**, fechamento narrativo nos doze chefes de capítulo e doze rotas opcionais, uma por capítulo. Os encontros opcionais têm duas ondas com formações recombinadas de Oníricos do próprio capítulo, ficam disponíveis após a fase indicada no mapa e não mudam o caminho obrigatório, o catálogo principal ou a Endless Zone.

O texto pode ser avançado, pulado ou revisto no diário durante a sessão. A primeira entrada manual apresenta a cena; repetições, batalha rápida e avanço automático mantêm o fluxo já existente. Esc cancela a cena sem abrir a arena. Em rotas opcionais, a formação é uma cópia, e não há gravação de progresso, XP de fuga, prêmios, custo de energia ou dados novos no save. Não há alteração nos arquivos de conta, Supabase, API ou regras de recompensas.

## Testar sem publicar

Esta versão só habilita o conteúdo em loopback, na rota normal da Mini, com `?testeLocal=1&historiaMini=1`. Para testes manuais, sirva a raiz da branch localmente em um perfil novo do navegador e use a opção de jogar sem conta. Exemplo:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8080/confusion/web/teste-quarteirao/regiao1.html?testeLocal=1&historiaMini=1`. A opção de conta online não faz parte do teste; não reutilize um perfil com dados reais. O teste automatizado abaixo adapta a decisão de origem da conta **só na sessão efêmera local**, para garantir o uso de armazenamento de aba e bloquear todas as chamadas externas.

```sh
node --test confusion/web/teste-quarteirao/regiao1-historia-campanha.test.mjs confusion/web/teste-quarteirao/regiao1-mini-historias-extras.test.mjs
# Com Playwright para Python e Chromium disponível; CHROME pode apontar para um binário local.
python tools/testar-historia-campanha-mini.py
```

## Mídia para o Vassago

**Nenhum arquivo aprovado novo a subir neste PR.** A história usa texto e retratos já presentes no jogo. As rotas extras reaproveitam o panorama de batalha de seu capítulo; cruzamento: C1 → panorama 01, C2 → 02, e assim até C12 → 12 pela função existente `caminhoPanoramaCapitulo`. Se um retrato faltar, a caixa continua legível. A cinemática do Vale não é alterada nem redistribuída.

Dublagem, trilha, vídeos e retratos novos não apontam para arquivos não aprovados. Quando houver aprovação, registrar cada mídia por ID da cena ou fase, personagem, uso e nome de arquivo; Vassago cuida da entrega via R2. Não é parte desta revisão.

**Não mesclar nem publicar.** A branch de revisão não configura deploy e não contém mídias novas.
