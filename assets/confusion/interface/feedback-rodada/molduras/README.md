# Molduras premium

PNGs RGBA com centro e canto superior esquerdo transparentes, conferidos por leitura do canal alfa. As bases são compartilháveis; a integração deve validar recorte, legibilidade e escala em cada tela antes de usar. Não são mockups completos.

| Arquivo | Dimensão original | Uso sugerido |
|---|---:|---|
| moldura-desktop.png | 1536 × 1024 | Painel de menu horizontal em desktop e paisagem |
| moldura-retrato.png | 1024 × 1536 | Painel de menu em celular retrato |
| moldura-faixa.png | 2172 × 724 | Faixa de cabeçalho ou painel largo |
| moldura-botao.png | 2172 × 724 | Referência ornamental para botão; verificar legibilidade em tamanho pequeno |

O brilho é estático nos PNGs. Estados do botão e aplicação do reflexo animado ficam com a integração. Preserve as proporções dos ornamentos e mantenha o centro livre para o conteúdo.

`reflexo-dourado.png` é uma camada estática com alfa para a equipe de interface experimentar um reflexo suave. O movimento ainda precisa ser implementado e testado; reduzir a intensidade se necessário. Na área central de 30% × 30% das molduras de botão e faixa, respectivamente 1,06% e 2,08% dos pixels têm alfa acima de 16 por causa dos ornamentos. Os quatro limites externos não apresentam pixels com alfa acima de 16.

## Aplicação no retângulo inteiro

A moldura acompanha o perímetro completo do elemento ao qual pertence: o botão inteiro ou o painel inteiro, em largura e altura, não apenas a área ocupada pelo texto. O texto e o ícone ficam por cima, dentro da área livre. Preserve cantos e proporções; confira a borda nos quatro lados em retrato e paisagem e não deixe ornamentos cobrirem os rótulos. Os filtros de elementos nas Torres não devem receber uma moldura apertada em torno de cada palavra.

`referencia-retangulo-inteiro.png`: referência de composição, não é moldura transparente nem arquivo pronto para aplicação direta.

## Linha de acabamento aprovada

- `moldura-retrato-luxo.png`: 1024 × 1536, borda para painel em celular retrato.
- `moldura-painel-luxo.png`: 1774 × 887, borda para painel horizontal.

Ambas são PNG RGBA com amostra do centro e do canto superior esquerdo totalmente transparente. A avaliação da borda completa e o teste de legibilidade nos menus ainda são necessários.

## Temas por sistema

- `moldura-torres.png`: Torres, arquitetura e cristais elementais.
- `moldura-reliquias.png`: Relíquias, joias e objetos arcanos.

Cada sistema deverá ter identidade própria. As duas molduras preservam o centro transparente; a adequação da largura do contorno e a legibilidade no celular ainda exigem teste na interface.

### Variantes por identidade

- `moldura-torres-arquitetura.png`: torres, arcos e cristais elementais; variante de Torres.
- `moldura-reliquias-joalheria.png`: bancada, joias, correntes e veludo; variante de Relíquias.

São artes independentes para revisão, com áreas centrais transparentes. A aplicação responsiva e a legibilidade permanecem sem teste.
- `moldura-calaboucos.png`: 1536 × 1024, pedra, grades e correntes.
- `moldura-campanha.png`: 1536 × 1024, pergaminhos, bússola e mapas.

Centro e canto superior esquerdo destes dois PNGs têm alfa zero; a checagem integral dos contornos e a adaptação em tela seguem pendentes.
- `moldura-invocacao.png`: 1672 × 941, astrolábios e luz celestial.
- `moldura-equipe.png`: 1672 × 941, salão de treino, armas e estandartes.
- `moldura-mochila.png`: 1536 × 1024, couro, fivelas e frascos.
- `moldura-missoes.png`: 1536 × 1024, livro, pergaminhos e pena.
- `moldura-colecao.png`: 1672 × 941, biblioteca e vitrines de espécimes.
- `moldura-passe-dinossauros.png`: 1672 × 941, fósseis, âmbar e vegetação.

### Molduras adicionais por painel

| Arquivo | Dimensão | Uso e motivo |
|---|---:|---|
| moldura-refugio.png | 782 × 419 | Painel principal do Refúgio, com madeira lavrada e lanternas de âmbar |
| moldura-batalha.png | 796 × 444 | Contêiner do painel de batalha, com aço gravado e escudos azulados |
| moldura-resultado-vitoria.png | 810 × 412 | Painel de vitória, com louros dourados |
| moldura-resultado-derrota.png | 793 × 434 | Painel de derrota, com brasões rachados e pedras vermelhas |
| moldura-campanha-mini.png | 796 × 450 | Painel de seleção de capítulos e fases da Campanha Mini, com mapas e bússola |
| moldura-essencias.png | 795 × 445 | Painel de Essências, com frascos e cristais em prata escura |
| moldura-ficha-onirico.png | 797 × 438 | Ficha detalhada do Onírico, com caderno de campo, rastros e folhas |
| moldura-domador-perfil.png | 799 × 437 | Painel de perfil do Domador, com esmalte azul e brasões de latão |
| moldura-mundo.png | 793 × 435 | Painel de Mundo, com mapas celestes e globos de navegação |
| moldura-login-7-dias.png | 791 × 435 | Painel de recompensas de Login, com cerejeira e selos de cera |
| moldura-configuracoes.png | 791 × 430 | Painel de Configurações, com engrenagens e prata escovada |
| moldura-eventos.png | 794 × 431 | Painel de Eventos, com lanternas e guirlandas de festival |

As 12 molduras adicionais são PNGs RGBA com 8 px de respiro externo transparente e alfa zero no miolo central (60% da largura × 40% da altura). Os quatro trechos centrais das bordas têm continuidade em toda a extensão verificada.

Aplique cada PNG no retângulo do painel correspondente. Em painéis com formato diferente da origem, preserve os cantos e ajuste o comprimento das laterais. Em cards e botões pequenos, use os ornamentos em tamanho que deixe livre o rótulo. O arquivo `reflexo-dourado.png` serve de camada opcional para um brilho breve na borda. A aplicação e a checagem nas três resoluções dependem da integração na interface.
