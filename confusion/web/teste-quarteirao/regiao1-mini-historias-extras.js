// Conteúdo opcional para a prévia da Campanha Mini. Dados, sem efeitos colaterais.
const fala=(quem,texto)=>({quem,texto});
const cena=(texto)=>fala('Cena',texto);
const inicial=(Brasinha,Gotalume,Sementil)=>({quem:'Inicial',variantes:{Brasinha,Gotalume,Sementil}});
const az=(texto)=>fala('Azazel',texto);
const EXTRAS=[
  [1,3,'A Marca na Raiz',
    [cena('[Uma raiz estala. Folhas escorregam para o córrego.]'),
     az('A trilha cedeu. Se a gente fechar a passagem, os Oníricos ficam presos com a gente.'),
     inicial('Eu seguro esse lado. Ninguém vai cair na água hoje.','Deixa a margem rasa livre. Dá pra cruzar por ali.','A raiz de cima ainda segura. Não pisa no broto.')],
    [az('Pronto. Quem vier depois da gente também vai conseguir passar.'),
     cena('[A água baixa e deixa à mostra um sulco na raiz.]')]],
  [2,3,'Câmara de Resina',
    [cena('[A mesma parede devolve um zumbido curto e outro comprido.]'),
     fala('Melissa','Quando o enxame chama, alguém responde. Esse segundo som não espera por ninguém.'),
     inicial('Eu não vou responder a um barulho preso na parede. Vou cuidar da saída.','Tem um intervalo entre os dois. Dá pra proteger a entrada sem abafar nenhum.','A resina segura o som. Vou abrir espaço sem arrancar a camada.')],
    [fala('Melissa','O zumbido curto voltou a mudar. O comprido não. Quero que a rainha ouça isso.')]],
  [3,5,'O Clarão de Volta',
    [cena('[Um clarão acende no barranco. O som chega depois.]'),
     fala('Orin','Daqui parece que são dois clarões. Quero subir um mirante e ver se continuam dois.'),
     inicial('Eu fico atrás da última pedra. Se eu sumir, não é outro clarão: sou eu, tá?','Se for reflexo, mudar de lugar muda o que a gente vê.','Os Oníricos estão se abrigando do vento. Vamos contornar sem fechar o abrigo.')],
    [fala('Orin','Mudou de lugar quando a gente subiu. Já dá pra riscar uma das rotas do mapa.')]],
  [4,5,'Entre Duas Marés',
    [cena('[A vazante expõe uma faixa de pedras cobertas de sal.]'),
     fala('Nara','O corredor abriu, mas a maré já está virando. Precisamos deixar uma saída pros dois lados.'),
     inicial('Eu seguro esta ponta. A outra fica livre pra eles.','A água baixa primeiro junto às raízes. É por ali que a passagem dura mais.','Já tem brotos entre as pedras. Passa pela beirada seca.')],
    [fala('Nara','Viu a direção dos riscos no sal? Copia no mapa. A próxima onda leva todos.')]],
  [5,8,'Um Fio Fora do Compasso',
    [cena('[O vento para. Só um fio muda de nota.]'),
     fala('Lira','Se cortar tudo, a gente apaga o aviso de verdade junto com a repetição.'),
     inicial('Eu seguro a passagem. E longe dos fios, prometo.','O fio do meio parou quando o vento caiu. Os outros não perceberam.','Por baixo dos fios tem terra firme. Segue sem puxar a trama.')],
    [fala('Lira','Marca onde ele mudou de nota. O Tecelão precisa ver a trama inteira, não um fio cortado.')]],
  [6,5,'A Peça que Ainda Canta',
    [cena('[Uma peça de terracota vibra entre as demais, sem tocar nelas.]'),
     fala('Thales','Aquela está rachada. Se cair, a gente perde as marcas na borda. Dá pra apoiar pelo fundo?'),
     inicial('Eu achava que era só panela. Pera, vou segurar com cuidado.','O som vem da boca da peça. Apoia pelo fundo, sem tampá-la.','Essa areia é macia. Faz um apoio aqui antes de levantar.')],
    [fala('Thales','As marcas ficaram inteiras. A peça tem um compasso, mas não é o registro mais antigo.')]],
  [7,5,'O Reflexo que Chegou Depois',
    [cena('[O reflexo de um passo se apaga numa pedra e só então aparece na outra.]'),
     fala('Kael','O segundo brilho chegou atrasado. Quero ver de novo sem ninguém mudar de lado.'),
     inicial('Se aparecer outro eu com atraso, pode deixar ele terminar o meu trabalho?','Dou um passo de cada vez. Assim a gente mede o atraso.','Põe uma pedrinha aqui. Quando o reflexo mudar, a gente sabe que o chão não mudou.')],
    [fala('Kael','Mesma imagem, outro tempo. Vamos guardar a pausa, não perseguir a cópia.')]],
  [8,5,'Contagem no Nevoeiro',
    [cena('[Um toque atravessa a névoa. Depois de uma pausa, volta com o mesmo som.]'),
     fala('Irmã Sílvia','Escuta pelos dois lados da ponte. Alguém que pede ajuda de verdade tenta de novo quando ninguém responde.'),
     inicial('Vou ficar bem quietinho. Se alguém precisar, eu quero ouvir.','Eu conto as pausas, não os toques. O nevoeiro confunde a distância.','As folhas pararam. Mesmo assim voltou na hora certa.')],
    [fala('Irmã Sílvia','Duas pausas iguais. Vamos levar a contagem, não a conclusão.')]],
  [9,5,'A Válvula que Não se Fecha',
    [cena('[Uma válvula apita. Outra solta vapor sem repetir o apito.]'),
     fala('Torin','A segunda está aliviando a pressão. Se fecharem as duas, o forno não tem por onde respirar.'),
     inicial('Tá. Segurar a entrada, não mexer no botão mais tentador da sala.','Vapor contínuo na segunda. Vou ficar fora do jato e manter passagem.','O chão treme menos perto da parede. Leva a equipe por ali.')],
    [fala('Torin','O apito parou e a pressão continua baixando. Ótimo: não estragamos a defesa do forno.')]],
  [10,5,'A Luz de Ontem',
    [cena('[Uma faixa de aurora atravessa o gelo, mas não alcança o alto da trilha.]'),
     fala('Freya','A marca parece nova porque a luz é forte. Vamos comparar com a neve que caiu por cima.'),
     inicial('Eu prometo não derreter o calendário. Anda, me mostra onde eu piso.','Tem duas camadas. A marca está na de baixo.','As pegadas frescas desviam da marca. Vamos pelo mesmo lado.')],
    [fala('Freya','Tem neve recente por cima. A marca não apareceu hoje. Vamos anotar quando a vimos, sem datar o pedido ainda.')]],
  [11,5,'O Vitral sem Sombra',
    [cena('[Ao passar uma nuvem, só um dos reflexos escurece.]'),
     fala('Zafir','Iluminação de verdade muda com o céu. O outro brilho está contando o que viu em outro momento.'),
     inicial('Vou guardar a minha luz pra não atrapalhar o teste.','Marca o que escureceu primeiro. Ele ainda está respondendo ao sol.','Essa duna dá sombra mesmo sem nuvem. É um bom lugar pra comparar.')],
    [fala('Zafir','Agora temos um jeito de conferir a direção. Ainda não é a resposta da Esfinge.')]],
  [12,5,'Último Sinal de Travessia',
    [cena('[As ondas quebram em ritmos diferentes. O toque do Farol atravessa todas elas sem mudar.]'),
     fala('Cassio','Pra orientar quem cruza, precisamos de um sinal que não se misture ao alerta. Primeiro garante que a saída fica livre.'),
     inicial('Eu quero que o próximo barco saiba: dá pra passar. E que saiba quando não dá também.','Vamos testar na pausa entre as ondas. Ninguém precisa tentar adivinhar a mensagem.','Deixa a rampa livre. Se alguém ouvir errado, tem de poder voltar.')],
    [fala('Cassio','A passagem ficou livre e já sabemos onde um sinal claro teria de chegar. Não mexemos na luz do Farol.')]],
];

function ondaComum(fase,indice){
  return fase?.ondas?.[indice]?.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&e[0]&&
    Number.isInteger(e[1])&&e[1]>0&&typeof e[2]==='string'&&e[2]&&
    !e[3]?.visitaMini&&!e[3]?.elite&&!e[3]?.chefe) || [];
}
function tupla([especie,nivel,elemento,opcoes={}]) {
  // Reaproveita a forma e o balanceamento da onda; não herda metadados de campanha.
  const meta = {};
  if (Number.isInteger(opcoes.forma)) meta.forma=opcoes.forma;
  if (opcoes.bonus) {
    meta.bonus=Object.fromEntries(Object.entries(opcoes.bonus).filter(([,v])=>Number.isFinite(v)));
  }
  return [especie,nivel,elemento,meta];
}
function congelar(v){
  if(!v || typeof v!=='object')return v;
  Object.values(v).forEach(congelar);
  return Object.freeze(v);
}

/** Projeta o catálogo fornecido (somente leitura) em encontros opcionais da prévia. */
export function criarExtrasMini(fasesPorId,panoramaDeCapitulo){
  const saida={};
  if(typeof panoramaDeCapitulo!=='function')return Object.freeze(saida);
  for(const [capitulo,numero,nome,antes,depois] of EXTRAS){
    const faseA=fasesPorId?.[`${capitulo}-${numero}`];
    const aposFase=`${capitulo}-${numero+1}`;
    const faseB=fasesPorId?.[aposFase];
    const primeira=ondaComum(faseA,0).slice(0,2);
    const avancada=ondaComum(faseB,0).slice(0,2);
    const complemento=ondaComum(faseA,1).find(e=>!avancada.some(x=>x[0]===e[0]));
    const arena=panoramaDeCapitulo(capitulo);
    if(primeira.length!==2||avancada.length!==2||!complemento||!arena)continue;
    const ondas=[primeira.map(tupla),[...avancada,complemento].map(tupla)];
    const id=`extra:C${capitulo}`;
    saida[id]=congelar({id,capitulo,nome,opcional:true,aposFase,arena,ondas,
      inimigos:ondas.at(-1),dialogos:{antes,depois}});
  }
  return Object.freeze(saida);
}

/** Inclui só o inicial escolhido; em equipe desconhecida, deixa a cena sem ele. */
export function dialogoExtraMini(extra,momento,inicialEscolhido){
  const linhas=extra?.dialogos?.[momento];
  if(!Array.isArray(linhas))return [];
  return linhas.flatMap(({quem,texto,variantes})=>variantes
    ? typeof inicialEscolhido==='string'&&Object.hasOwn(variantes,inicialEscolhido)
      ? [{quem:inicialEscolhido,texto:variantes[inicialEscolhido]}] : []
    : [{quem,texto}]);
}
