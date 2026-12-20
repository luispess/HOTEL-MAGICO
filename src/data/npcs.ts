import { ACC, AvatarLook } from '../types';
import { defaultLook } from '../engine/avatar';

export interface NpcInfo {
  name: string;
  role: string;
  look: AvatarLook | ((houseIdx: number) => AvatarLook);
  lines: string[];
  ambient: string[];
  action?: string;
  actionLabel?: string;
}

function mk(house: number, patch: Partial<AvatarLook>): AvatarLook {
  return { ...defaultLook(house), ...patch };
}

export const NPCS: Record<string, NpcInfo> = {
  // ---------------------------------------------------------- SALAO PRINCIPAL
  dumbledore: {
    name: 'Alvo Dumbledore', role: 'Diretor de Hogwarts',
    look: mk(-1, { hair: 2, hairColor: 6, acc: ACC.LONGBEARD | ACC.GLASSES, top: 2, topColor: 4, skin: 0 }),
    lines: [
      'Bem-vindo ao Clube de Duelos de Hogwarts! Aqui os alunos resolvem diferenças com feitiços... e bom humor.',
      'Os duelos são por turnos: escolha um feitiço, pare o marcador na zona dourada e observe o que o rival pretende fazer.',
      'Cada adversário vencido abre caminho para um rival mais forte. Você está pronto?',
    ],
    ambient: ['A felicidade pode ser encontrada até nos momentos mais sombrios...', 'Não são nossas habilidades que mostram quem realmente somos.'],
    action: 'duel', actionLabel: 'Entrar em Duelo',
  },
  mcgonagall: {
    name: 'Minerva McGonagall', role: 'Chefe da Grifinória',
    look: mk(0, { hair: 4, hairColor: 0, acc: ACC.GLASSES, top: 2, topColor: 1, skin: 0 }),
    lines: [
      'A Taça das Casas é disputada durante todo o trimestre. Cada atividade em Hogwarts rende pontos para a sua casa!',
      'As casas rivais também pontuam — fique de olho no placar na parede. A primeira casa a alcançar 300 pontos vence o trimestre.',
      'O vencedor leva 200 galeões e um troféu para decorar a Sala Comunal.',
    ],
    ambient: ['Silêncio nos corredores!', 'Pontualidade é essencial em Hogwarts.'],
    action: 'cup', actionLabel: 'Ver Taça das Casas',
  },
  aluno_salao_1: {
    name: 'Nina Fonseca', role: 'Aluna da Corvina',
    look: mk(2, { hair: 3, hairColor: 3, skin: 2, top: 0, acc: ACC.SCARF }),
    lines: ['Você viu o placar das casas? A rivalidade está acirrada neste trimestre!', 'Dizem que o Professor Dumbledore organiza duelos ali no canto do Salão.'],
    ambient: ['O jantar está quase pronto!', 'Você já visitou o Beco Diagonal?'],
  },
  aluno_salao_2: {
    name: 'Téo Valente', role: 'Aluno da Lufa-Lufa',
    look: mk(3, { hair: 1, hairColor: 4, skin: 1, top: 2, acc: 0 }),
    lines: ['Sabe qual é o segredo do Salão Principal? O teto é encantado e mostra o céu!', 'Eu treino quadribol todo dia no campo. Um dia serei Apanhador!'],
    ambient: ['Alguém viu minha varinha?', 'Vamos jogar quadribol depois!'],
  },

  // ---------------------------------------------------------- PATIO
  filch: {
    name: 'Argus Filch', role: 'Zelador de Hogwarts',
    look: mk(-1, { hair: 5, hairColor: 7, skin: 0, top: 3, topColor: 7, bottomColor: 2, acc: 0 }),
    lines: ['Nada de correr no Pátio! E nada de magia fora do horário, ouviu bem?', 'Se eu pegar alguém fazendo travessuras depois do toque de recolher...'],
    ambient: ['Quem sujou esse chão de novo?!', 'Gato, cadê você?'],
  },
  fred_patio: {
    name: 'Fred Weasley', role: 'Inventor de Travessuras',
    look: mk(0, { hair: 1, hairColor: 4, skin: 0, top: 0, topColor: 10, acc: ACC.SCARF }),
    lines: [
      'Oi! O Beco Diagonal fica pelo Floo do Salão Principal. Lá tem varinhas, roupas e sapos de chocolate!',
      'Dica: compre móveis no Catálogo e decore a sua Sala Comunal. A minha já tem três caldeirões!',
      'Ah, e não conte pro Filch, mas... os quadros da parede vivem cochichando.',
    ],
    ambient: ['Isso vai ser divertido!', 'Galeões voam longe!'],
  },
  aluno_patio_1: {
    name: 'Rony Weasley', role: 'Aluno da Grifinória',
    look: mk(0, { hair: 0, hairColor: 4, skin: 0, top: 0, acc: ACC.SCARF }),
    lines: ['Sapos de chocolate! Eu só preciso da carta do Dumbledore para completar a coleção...', 'Cuidado com as escadas da Torre: elas mudam de lugar!'],
    ambient: ['Alguém tem um sapo de chocolate sobrando?', 'Vai ter jogo de quadribol hoje?'],
  },
  aluno_patio_2: {
    name: 'Luna Lovegood', role: 'Aluna da Corvina',
    look: mk(2, { hair: 2, hairColor: 6, skin: 0, top: 0 }),
    lines: ['Os Narguiles estão agitados hoje... ou será fome?', 'A fonte do Pátio faz um barulho bonito quando ninguém está olhando.'],
    ambient: ['Você acredita em Cruptópodes?', 'Que dia lindo para procurar criaturas raras.'],
  },

  // ---------------------------------------------------------- MASMORRAS
  snape: {
    name: 'Severo Snape', role: 'Professor de Poções',
    look: mk(1, { hair: 2, hairColor: 0, skin: 0, top: 1, topColor: 8, bottomColor: 3, shoes: 0 }),
    lines: [
      'Silêncio nas masmorras! Aqui não há lugar para borrões nem para desculpas.',
      'Prepare a poção seguindo três passos: adicione os ingredientes na ordem, mexa no caldeirão e controle o fogo.',
      'Escolha a receita com sabedoria. Felix Felicis não é para amadores.',
    ],
    ambient: ['Mexa devagar...', 'O caldeirão não vai ferver sozinho.'],
    action: 'potions', actionLabel: 'Preparar Poção',
  },
  aluno_masmorras_1: {
    name: 'Quim Borralho', role: 'Aluno da Sonserina',
    look: mk(1, { hair: 0, hairColor: 1, skin: 3, top: 2, acc: 0 }),
    lines: ['Snape assusta, mas as poções dão galeões e pontos que é uma beleza.', 'Cuidado para não deixar o caldeirão ferver demais!'],
    ambient: ['Minha poção está borbulhando demais...', 'Cheiro de enxofre de novo.'],
  },

  // ---------------------------------------------------------- TORRE
  flitwick: {
    name: 'Filius Flitwick', role: 'Professor de Feitiços',
    look: mk(2, { hair: 0, hairColor: 6, skin: 0, top: 2, topColor: 5, acc: 0 }),
    lines: [
      'Um feitiço não é só palavra: é movimento preciso da varinha!',
      'Trace o caminho pontilhado com o dedo ou o mouse, sem pressa. Feitiços mais difíceis exigem mais capricho.',
      'Passe de 80% de precisão para dominar o feitiço!',
    ],
    ambient: ['Wingardium Leviosa!', 'Swish and flick!'],
    action: 'spells', actionLabel: 'Praticar Feitiços',
  },
  aluno_torre_1: {
    name: 'Iara Vasconcelos', role: 'Aluna da Corvina',
    look: mk(2, { hair: 7, hairColor: 0, skin: 2, top: 0, acc: ACC.SCARF }),
    lines: ['Visualize a magia antes de traçar. Funciona comigo!', 'A vista da Torre é linda, mas o vento bagunça o cabelo.'],
    ambient: ['Lumos! ...Ops, apagou.', 'Preciso treinar mais Wingardium Leviosa.'],
  },

  // ---------------------------------------------------------- BIBLIOTECA
  pince: {
    name: 'Madame Pince', role: 'Bibliotecária',
    look: mk(-1, { hair: 4, hairColor: 7, skin: 0, top: 2, topColor: 1, acc: ACC.GLASSES }),
    lines: [
      'Psiu! Nada de barulho na Biblioteca. Se quiser testar seus conhecimentos, responda ao meu quiz.',
      'São 5 perguntas sobre o mundo bruxo. Cada acerto rende galeões e pontos para a sua casa.',
      'E devolva os livros no prazo!',
    ],
    ambient: ['Silêncio, por favor!', 'Livros não são travesseiros.'],
    action: 'quiz', actionLabel: 'Responder Quiz',
  },
  aluno_biblioteca_1: {
    name: 'Davi Nobre', role: 'Aluno da Grifinória',
    look: mk(0, { hair: 7, hairColor: 2, skin: 1, top: 0, acc: ACC.GLASSES }),
    lines: ['Estudar aqui é ótimo, só não pode espirrar.', 'Já leu "História de Hogwarts"? Tem umas partes bem malucas.'],
    ambient: ['Hmm, interessante...', 'Preciso terminar este capítulo.'],
  },
  aluno_biblioteca_2: {
    name: 'Sofia Lemos', role: 'Aluna da Lufa-Lufa',
    look: mk(3, { hair: 2, hairColor: 4, skin: 3, top: 0, acc: 0 }),
    lines: ['O quiz da Madame Pince é bem mais fácil do que parece.', 'Quando eu crescer, quero ser quebra-cabeças no Ministério.'],
    ambient: ['Zzz... não estava dormindo!', 'Só mais um livro...'],
  },

  // ---------------------------------------------------------- QUADRIBOL
  hooch: {
    name: 'Madame Hooch', role: 'Árbitra de Quadribol',
    look: mk(-1, { hair: 0, hairColor: 6, skin: 1, top: 3, topColor: 0, bottomColor: 2, acc: 0 }),
    lines: [
      'Bem-vindo ao campo! O objetivo é simples: voe e pegue o pomo de ouro.',
      'Arraste na tela para pilotar a vassoura. Desvie dos balaços — você tem três vidas — e capture o máximo de pomos em 30 segundos.',
      'Cada pomo vale galeões e pontos para a sua casa. Nada de dormir no cabo de vassoura!',
    ],
    ambient: ['Vassouras prontas?', 'Olho no pomo!'],
    action: 'quidditch', actionLabel: 'Jogar Quadribol',
  },
  aluno_quadribol_1: {
    name: 'Gina Weasley', role: 'Apanhadora Reserva',
    look: mk(0, { hair: 2, hairColor: 4, skin: 0, top: 0, topColor: 0, acc: 0 }),
    lines: ['O pomo é rápido, mas você se acostuma. Eu peguei cinco na última partida!', 'Os balaços vêm em linha reta. Desvie para o lado!'],
    ambient: ['Vai, pomo, vai!', 'Boa sorte no voo!'],
  },

  // ---------------------------------------------------------- BECO DIAGONAL
  ollivander: {
    name: 'Sr. Olivaras', role: 'Fabricante de Varinhas',
    look: mk(-1, { hair: 2, hairColor: 6, skin: 0, top: 2, topColor: 7, acc: ACC.LONGBEARD | ACC.GLASSES }),
    lines: [
      'A varinha escolhe o bruxo, meu jovem. Qual delas está chamando você?',
      'Varinhas melhores aumentam seus pontos de vida, o dano dos feitiços, a zona de timing e a tolerância dos gestos.',
      'Escolha com calma. E lembre-se: a varinha fica equipada assim que você comprar.',
    ],
    ambient: ['Varinhas de salgueiro, recém-chegadas...', 'Curioso... muito curioso.'],
    action: 'shop_wands', actionLabel: 'Ver Varinhas',
  },
  malkin: {
    name: 'Madame Malkin', role: 'Alfaiate do Beco Diagonal',
    look: mk(-1, { hair: 4, hairColor: 2, skin: 1, top: 2, topColor: 6, acc: 0 }),
    lines: [
      'Bem-vindo à loja! Tenho trajes para todas as ocasiões: quadribol, baile, inverno e até para quem gosta de um visual mais... sombrio.',
      'As roupas compradas ficam disponíveis no seu Armário para sempre. Experimente à vontade!',
    ],
    ambient: ['O caimento ficou perfeito!', 'Seda de acromântula? Tenho sim!'],
    action: 'shop_outfits', actionLabel: 'Ver Roupas',
  },
  florean: {
    name: 'Florean Fortescue', role: 'Sorveteiro e Vendedor de Doces',
    look: mk(-1, { hair: 1, hairColor: 1, skin: 1, top: 3, topColor: 9, acc: ACC.HAT }),
    lines: [
      'Sapos de chocolate fresquinhos! Cada sapo vem com uma carta de bruxo famoso para colecionar.',
      'São 12 cartas no total. Cartas repetidas viram 10 galeões, e quem completar a coleção leva 300 galeões de bônus!',
    ],
    ambient: ['Sapos de chocolate quentinhos!', 'Experimente o sorvete de creme de abóbora!'],
    action: 'shop_frogs', actionLabel: 'Comprar Sapos de Chocolate',
  },
  aluno_beco_1: {
    name: 'Hermione Granger', role: 'Aluna da Grifinória',
    look: mk(0, { hair: 3, hairColor: 3, skin: 1, top: 0, acc: 0 }),
    lines: ['Antes de comprar qualquer coisa, leia a descrição! Cada item ajuda de um jeito diferente.', 'A coleção de cartas tem 12 bruxos. Já tenho quase todas!'],
    ambient: ['Você já leu "Feitiços e Defesa"?', 'A vírgula muda tudo!'],
  },
  aluno_beco_2: {
    name: 'Neville Longbottom', role: 'Aluno da Grifinória',
    look: mk(0, { hair: 0, hairColor: 2, skin: 1, top: 0, acc: ACC.GLASSES }),
    lines: ['Eu perdi minha lista de materiais... de novo. Você sabe onde fica a loja de varinhas?', 'Dizem que a varinha de salgueiro é ótima para quem está começando.'],
    ambient: ['Onde será que deixei meu sapo?', 'Com licença, preciso passar!'],
  },
  colega_comunal: {
    name: 'Colega de Casa', role: 'Morador da Sala Comunal',
    look: (h: number) => mk(h, { hair: 1, hairColor: 2, skin: 1, top: 0, acc: h === 1 ? 0 : ACC.SCARF }),
    lines: [
      'Adoro a nossa Sala Comunal! Use o Catálogo para comprar móveis e o Inventário para colocá-los aqui.',
      'Clique em "Arrumar" para guardar um móvel que você já colocou. Assim dá para decorar e redecorar sempre!',
      'Cada móvel colocado aqui conta para as missões do Diário.',
    ],
    ambient: ['A lareira está uma beleza hoje.', 'Essa poltrona é muito confortável.'],
  },
};

export const STUDENT_PREFIX = 'aluno_';
