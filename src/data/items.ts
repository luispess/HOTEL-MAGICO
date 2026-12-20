import { AvatarLook, CardDef, FurnitureDef, OutfitDef, PetDef, WandDef } from '../types';
import { defaultLook } from '../engine/avatar';
import { ACC } from '../types';

// ============================================================ VARINHAS

export const WANDS: WandDef[] = [
  {
    id: 'aprendiz', name: 'Varinha de Aprendiz', price: 0,
    desc: 'Simples, leal e perfeita para quem está começando em Hogwarts.',
    hpBonus: 0, dmgMult: 1.0, timingBonus: 0, gestureBonus: 0,
  },
  {
    id: 'salgueiro', name: 'Varinha de Salgueiro', price: 100,
    desc: 'Flexível e boa em curas. Afia o timing dos feitiços.',
    hpBonus: 10, dmgMult: 1.08, timingBonus: 0.04, gestureBonus: 4,
  },
  {
    id: 'fenix', name: 'Varinha de Fênix', price: 240,
    desc: 'Núcleo de pena de fênix: poderosa e cheia de personalidade.',
    hpBonus: 25, dmgMult: 1.2, timingBonus: 0.07, gestureBonus: 8,
  },
  {
    id: 'ancia', name: 'Varinha de Anciã', price: 480,
    desc: 'A mais cobiçada do mundo. Dizem que ela escolhe o seu dono.',
    hpBonus: 40, dmgMult: 1.38, timingBonus: 0.11, gestureBonus: 13,
  },
];

// ============================================================ ROUPAS (Madame Malkin)

export const OUTFITS: OutfitDef[] = [
  {
    id: 'quadribol', name: 'Traje de Quadribol', desc: 'Casaco vermelho e dourado para voar rápido.', price: 80, icon: '🧹',
    apply: { top: 3, topColor: 0, bottomColor: 0, shoes: 1 },
  },
  {
    id: 'inverno', name: 'Casaco de Inverno', desc: 'Quentinho para os corredores gelados de Hogwarts.', price: 70, icon: '🧣',
    apply: { top: 3, topColor: 11, bottomColor: 1, shoes: 1 },
  },
  {
    id: 'gala', name: 'Traje de Gala', desc: 'Elegante para o Baile de Inverno.', price: 95, icon: '🎩',
    apply: { top: 2, topColor: 6, bottomColor: 3, shoes: 0, acc: 0 },
  },
  {
    id: 'trevas', name: 'Manto das Trevas', desc: 'Visual sombrio de quem conhece magias antigas.', price: 150, icon: '🐍',
    apply: { top: 1, topColor: 8, bottomColor: 3, shoes: 0, acc: ACC.LONGBEARD | ACC.SCAR },
  },
];

// ============================================================ MOVEIS (Catalogo)

export const FURNITURE: FurnitureDef[] = [
  { id: 'cadeira', name: 'Cadeira de Madeira', desc: 'Cadeira simples de carvalho.', price: 15, sprite: 'cadeira', fw: 1, fh: 1, solid: true },
  { id: 'poltrona', name: 'Poltrona da Casa', desc: 'Confortável e com as cores da sua casa.', price: 45, sprite: 'poltrona', fw: 1, fh: 1, solid: true, houseTint: true },
  { id: 'mesa', name: 'Mesa de Madeira', desc: 'Uma mesa rústica de 2 lugares.', price: 30, sprite: 'mesa', fw: 2, fh: 1, solid: true },
  { id: 'banco', name: 'Banco Comprido', desc: 'Para acomodar os amigos no Salão.', price: 35, sprite: 'banco', fw: 3, fh: 1, solid: true },
  { id: 'mesa_leitura', name: 'Escrivaninha', desc: 'Mesa com livro, tinteiro e vela.', price: 40, sprite: 'mesa_leitura', fw: 2, fh: 1, solid: true },
  { id: 'mesa_festa', name: 'Mesa de Banquete', desc: 'Banquete digno do Salão Principal.', price: 130, sprite: 'mesa_festa', fw: 3, fh: 2, solid: true },
  { id: 'bau', name: 'Baú Antigo', desc: 'Guarda relíquias (ou meias).', price: 50, sprite: 'bau', fw: 1, fh: 1, solid: true },
  { id: 'estante', name: 'Estante de Livros', desc: 'Livros de feitiços e histórias.', price: 60, sprite: 'estante', fw: 1, fh: 1, solid: true },
  { id: 'armario', name: 'Armário de Carvalho', desc: 'Armário alto com portas e puxadores dourados.', price: 55, sprite: 'armario', fw: 1, fh: 1, solid: true },
  { id: 'cama', name: 'Cama da Casa', desc: 'Cobertor nas cores da sua casa (3x2).', price: 90, sprite: 'cama', fw: 3, fh: 2, solid: true, houseTint: true },
  { id: 'caldeirao', name: 'Caldeirão', desc: 'Caldeirão borbulhante de poção verde.', price: 40, sprite: 'caldeirao', fw: 1, fh: 1, solid: true },
  { id: 'caldeirao_grande', name: 'Caldeirão Gigante', desc: 'Para poções em tamanho família (3x2).', price: 150, sprite: 'caldeirao_grande', fw: 3, fh: 2, solid: true },
  { id: 'lareira', name: 'Lareira', desc: 'Aconchegante, com fogo sempre aceso (2x1).', price: 120, sprite: 'lareira', fw: 2, fh: 1, solid: true },
  { id: 'mandragora', name: 'Mandrágora', desc: 'Cuidado com o grito!', price: 25, sprite: 'mandragora', fw: 1, fh: 1, solid: true },
  { id: 'candelabro', name: 'Candelabro Dourado', desc: 'Três velas e luz tremulante.', price: 35, sprite: 'candelabro', fw: 1, fh: 1, solid: true },
  { id: 'trofeu', name: 'Troféu da Casa', desc: 'Símbolo de vitória.', price: 65, sprite: 'trofeu', fw: 1, fh: 1, solid: true },
  { id: 'coruja', name: 'Poleiro de Coruja', desc: 'Uma coruja-correio sempre atenta.', price: 45, sprite: 'coruja', fw: 1, fh: 1, solid: true },
  { id: 'vassoura', name: 'Suporte de Vassouras', desc: 'Vassouras de varredura (e de voo).', price: 30, sprite: 'vassoura', fw: 1, fh: 1, solid: true },
  { id: 'pocao_mesa', name: 'Mesa de Poções', desc: 'Frascos coloridos e pergaminhos (2x1).', price: 45, sprite: 'pocao_mesa', fw: 2, fh: 1, solid: true },
  { id: 'fonte', name: 'Fonte do Pátio', desc: 'Fonte de pedra com água fresca (3x3).', price: 160, sprite: 'fonte', fw: 3, fh: 3, solid: true },
  { id: 'armadura', name: 'Armadura Encantada', desc: 'Dizem que ela anda à noite.', price: 80, sprite: 'armadura', fw: 1, fh: 1, solid: true },
  { id: 'planta', name: 'Planta Vaso', desc: 'Um toque de verde no ambiente.', price: 20, sprite: 'planta', fw: 1, fh: 1, solid: true },
  { id: 'tapete', name: 'Tapete da Casa', desc: 'Tapete 3x2 nas cores da sua casa.', price: 35, sprite: 'tapete', fw: 3, fh: 2, solid: false, layer: 'floor', houseTint: true },
  { id: 'malas', name: 'Malas de Viagem', desc: 'Malas de um aluno recém-chegado.', price: 15, sprite: 'malas', fw: 1, fh: 1, solid: true },
];

export function furnitureById(id: string): FurnitureDef {
  return FURNITURE.find((f) => f.id === id) || FURNITURE[0];
}

export function wandById(id: string): WandDef {
  return WANDS.find((w) => w.id === id) || WANDS[0];
}

// ============================================================ CARTAS DE SAPOS DE CHOCOLATE

function look(house: number, patch: Partial<AvatarLook>): AvatarLook {
  return { ...defaultLook(house), ...patch };
}

export const CARDS: CardDef[] = [
  {
    id: 'harry', name: 'Harry Potter', house: 'Grifinória', rarity: 'lendaria',
    desc: 'O Menino Que Sobreviveu. Ótimo em quadribol e em confusões.',
    look: look(0, { hair: 1, hairColor: 0, acc: ACC.SCAR | ACC.GLASSES }),
  },
  {
    id: 'hermione', name: 'Hermione Granger', house: 'Grifinória', rarity: 'rara',
    desc: 'A aluna mais brilhante de sua geração. Livros, livros, livros!',
    look: look(0, { hair: 3, hairColor: 3, skin: 1 }),
  },
  {
    id: 'rony', name: 'Rony Weasley', house: 'Grifinória', rarity: 'comum',
    desc: 'Melhor amigo leal e imbatível no xadrez bruxo.',
    look: look(0, { hair: 0, hairColor: 4, top: 0, acc: ACC.SCARF }),
  },
  {
    id: 'dumbledore', name: 'Alvo Dumbledore', house: 'Hogwarts', rarity: 'lendaria',
    desc: 'Diretor de Hogwarts. Sua barba prateada é lendária.',
    look: look(-1, { hair: 2, hairColor: 6, acc: ACC.LONGBEARD | ACC.GLASSES, top: 2, topColor: 4 }),
  },
  {
    id: 'snape', name: 'Severo Snape', house: 'Sonserina', rarity: 'rara',
    desc: 'Professor de Poções. Não sorria perto dele.',
    look: look(1, { hair: 2, hairColor: 0, top: 1, topColor: 8, bottomColor: 3 }),
  },
  {
    id: 'mcgonagall', name: 'Minerva McGonagall', house: 'Grifinória', rarity: 'rara',
    desc: 'Professora de Transfiguração e chefe da Grifinória.',
    look: look(0, { hair: 4, hairColor: 0, acc: ACC.GLASSES, top: 2, topColor: 1 }),
  },
  {
    id: 'hagrid', name: 'Rúbeo Hagrid', house: 'Hogwarts', rarity: 'comum',
    desc: 'Guarda-caça. Adora criaturas perigosas e bolos.',
    look: look(-1, { hair: 3, hairColor: 1, skin: 2, acc: ACC.LONGBEARD, top: 3, topColor: 7 }),
  },
  {
    id: 'draco', name: 'Draco Malfoy', house: 'Sonserina', rarity: 'comum',
    desc: 'Orgulhoso herdeiro dos Malfoy. Cabelo loiro impecável.',
    look: look(1, { hair: 7, hairColor: 5, top: 2, topColor: 1 }),
  },
  {
    id: 'luna', name: 'Luna Lovegood', house: 'Corvina', rarity: 'rara',
    desc: 'Sonhadora e excêntrica. Acredita em criaturas fantásticas.',
    look: look(2, { hair: 2, hairColor: 6, top: 0, topColor: 2 }),
  },
  {
    id: 'cedric', name: 'Cedrico Diggory', house: 'Lufa-Lufa', rarity: 'comum',
    desc: 'Campeão justo e corajoso de Lufa-Lufa.',
    look: look(3, { hair: 0, hairColor: 2, top: 2, topColor: 3 }),
  },
  {
    id: 'neville', name: 'Neville Longbottom', house: 'Grifinória', rarity: 'comum',
    desc: 'Timido, mas com um coração de leão.',
    look: look(0, { hair: 0, hairColor: 2, skin: 1, acc: ACC.GLASSES }),
  },
  {
    id: 'voldemort', name: 'Lord Voldemort', house: 'Sonserina', rarity: 'lendaria',
    desc: 'Aquele-Que-Não-Deve-Ser-Nomeado. Cuidado!',
    look: look(1, { hair: 5, hairColor: 0, skin: 0, top: 1, topColor: 8, bottomColor: 3 }),
  },
];

export const RARITY_WEIGHT: Record<CardDef['rarity'], number> = { comum: 70, rara: 24, lendaria: 6 };
export const RARITY_COLOR: Record<CardDef['rarity'], string> = { comum: '#6f7a90', rara: '#2f6fd0', lendaria: '#d99a1e' };

// ============================================================ QUIZ

export interface QuizQ {
  q: string;
  opts: string[];
  a: number;
  why: string;
}

export const QUIZ: QuizQ[] = [
  { q: 'Qual casa valoriza a astúcia e a ambição?', opts: ['Grifinória', 'Sonserina', 'Corvina', 'Lufa-Lufa'], a: 1, why: 'Sonserina já formou grandes bruxos ambiciosos.' },
  { q: 'Quem é o diretor de Hogwarts?', opts: ['Severo Snape', 'Alvo Dumbledore', 'Filius Flitwick', 'Rúbeo Hagrid'], a: 1, why: 'Dumbledore dirige a escola há décadas.' },
  { q: 'Qual feitiço desarma o oponente?', opts: ['Expelliarmus', 'Lumos', 'Episkey', 'Alohomora'], a: 0, why: 'Expelliarmus! O feitiço de desarmamento.' },
  { q: 'Qual criatura guarda a câmara de poções e é um réptil gigante?', opts: ['Basilisco', 'Hipogrifo', 'Acromântula', 'Dragão Húngaro'], a: 0, why: 'O basilisco vive na Câmara Secreta.' },
  { q: 'Qual é a plataforma do Expresso de Hogwarts?', opts: ['9', '9 e 3/4', '10 e 1/2', '13'], a: 1, why: 'Plataforma 9¾, atravessando a barreira!' },
  { q: 'Quem é o professor de Poções?', opts: ['Flitwick', 'Snape', 'Quirrell', 'Slughorn'], a: 1, why: 'Severo Snape leciona Poções nas masmorras.' },
  { q: 'Em que posição Harry joga no quadribol?', opts: ['Batedor', 'Apanhador', 'Goleiro', 'Artilheiro'], a: 1, why: 'Ele é o Apanhador da Grifinória.' },
  { q: 'O que é um Niffler?', opts: ['Uma coruja', 'Um animal que atrai objetos brilhantes', 'Um doce', 'Um feitiço'], a: 1, why: 'Nifflers adoram tudo que brilha.' },
  { q: 'Qual dessas é uma das Relíquias da Morte?', opts: ['A Pedra da Lua', 'A Capa da Invisibilidade', 'O Espelho de Ojesed', 'A Chave de Salomão'], a: 1, why: 'Capa, Pedra e Varinha: as Relíquias da Morte.' },
  { q: 'Qual é o nome do banco dos bruxos no Beco Diagonal?', opts: ['Gringotes', 'Gringotts & Cia', 'Banco de Gringotes', 'Todos acima, ora!'], a: 3, why: 'Gringotes! Guardado por duendes.' },
  { q: 'O que acontece ao usar um Feitiço do Patrono?', opts: ['Cria um cervo prateado', 'Abre portas', 'Cura feridas', 'Faz chover'], a: 0, why: 'O Patrono assume a forma de um animal prateado.' },
  { q: 'Qual casa tem o leão como mascote?', opts: ['Corvina', 'Lufa-Lufa', 'Grifinória', 'Sonserina'], a: 2, why: 'Grifinória, cujo leão representa a coragem.' },
];

// ============================================================ POCOES

export interface Recipe {
  id: string;
  name: string;
  desc: string;
  color: string;
  ingredients: string[];
  decoys: string[];
  stirs: number;
  heat: [number, number];
  mult: number;
}

export const RECIPES: Recipe[] = [
  {
    id: 'cura', name: 'Poção de Cura', desc: 'Restaura a saúde e levanta o ânimo. Receita simples.',
    color: '#e85a5a', ingredients: ['Semente de Abóbora', 'Beijo de Fada', 'Cogumelo Seco'],
    decoys: ['Olho de Salamandra', 'Pó de Estrela', 'Raiz de Mandrágora'], stirs: 2, heat: [0.4, 0.66], mult: 1,
  },
  {
    id: 'polissuco', name: 'Poção Polissuco', desc: 'Transforma quem bebe em outra pessoa. Exige cuidado.',
    color: '#b66be0', ingredients: ['Sanguessuga', 'Casco de Crisopódio', 'Cabelo de Polissuco'],
    decoys: ['Pena de Coruja', 'Lágrima de Fênix', 'Cera de Abelha'], stirs: 3, heat: [0.24, 0.44], mult: 1.5,
  },
  {
    id: 'felix', name: 'Felix Felicis', desc: 'Sorte líquida! A poção mais difícil da aula.',
    color: '#e8c04a', ingredients: ['Trevo de Ouro', 'Orvalho da Manhã', 'Pena de Fênix'],
    decoys: ['Casca de Ovo', 'Sal de Cozinha', 'Folha de Louro'], stirs: 4, heat: [0.56, 0.71], mult: 2.2,
  },
];

// ============================================================ MISSOES

export type Metric =
  | 'visits' | 'chatsSent' | 'spellsDone' | 'potionsBrewed' | 'duelWins' | 'purchases'
  | 'placedTotal' | 'frogsOpened' | 'quizCorrect' | 'snitchesCaught' | 'cardsNew' | 'housePointsEarned';

export interface QuestDef {
  title: string;
  desc: string;
  metric: Metric;
  count: number;
  gold: number;
  points: number;
}

export const QUESTS: QuestDef[] = [
  { title: 'Bem-vindo a Hogwarts', desc: 'Visite 2 lugares diferentes de Hogwarts.', metric: 'visits', count: 2, gold: 30, points: 5 },
  { title: 'Primeiro Feitiço', desc: 'Complete um desafio de Feitiços na Torre.', metric: 'spellsDone', count: 1, gold: 25, points: 8 },
  { title: 'Aula de Poções', desc: 'Prepare uma poção com o Professor Snape.', metric: 'potionsBrewed', count: 1, gold: 25, points: 8 },
  { title: 'Duelo de Aprendiz', desc: 'Vença um duelo no Clube de Duelos.', metric: 'duelWins', count: 1, gold: 35, points: 10 },
  { title: 'Dicionário do Beco', desc: 'Compre qualquer item no Beco Diagonal.', metric: 'purchases', count: 1, gold: 20, points: 5 },
  { title: 'Dono da Casa', desc: 'Coloque um móvel na sua Sala Comunal.', metric: 'placedTotal', count: 1, gold: 30, points: 8 },
  { title: 'Sapos de Chocolate', desc: 'Abra 2 sapos de chocolate.', metric: 'frogsOpened', count: 2, gold: 20, points: 6 },
  { title: 'Olho de Lince', desc: 'Acerte 4 perguntas no quiz da Biblioteca.', metric: 'quizCorrect', count: 4, gold: 30, points: 8 },
  { title: 'Apanhador de Pomos', desc: 'Pegue 3 pomos de ouro no Quadribol.', metric: 'snitchesCaught', count: 3, gold: 40, points: 12 },
  { title: 'Lenda de Hogwarts', desc: 'Vença mais 2 duelos para provar seu valor.', metric: 'duelWins', count: 2, gold: 80, points: 15 },
];

// ============================================================ RIVAIS DE DUELO

export interface RivalDef {
  name: string;
  title: string;
  hp: number;
  dmg: number;
  taunt: string;
  look: AvatarLook;
}

export const RIVALS: RivalDef[] = [
  {
    name: 'Draco Malfoy', title: 'Rival de Primeiro Ano', hp: 55, dmg: 7,
    taunt: 'Acha que consegue me vencer? Que piada!',
    look: look(1, { hair: 7, hairColor: 5, top: 2, topColor: 1 }),
  },
  {
    name: 'Cedrico Diggory', title: 'Campeão de Lufa-Lufa', hp: 78, dmg: 9,
    taunt: 'Boa sorte! Vou dar o meu melhor.',
    look: look(3, { hair: 0, hairColor: 2, top: 2, topColor: 3 }),
  },
  {
    name: 'Severo Snape', title: 'Mestre de Poções', hp: 100, dmg: 11,
    taunt: 'Trolls não passariam nesta disciplina.',
    look: look(1, { hair: 2, hairColor: 0, top: 1, topColor: 8, bottomColor: 3 }),
  },
  {
    name: 'Lord Voldemort', title: 'Aquele-Que-Não-Deve-Ser-Nomeado', hp: 126, dmg: 13,
    taunt: 'Avada... quer dizer, vamos duelar!',
    look: look(1, { hair: 5, hairColor: 0, skin: 0, top: 1, topColor: 8, bottomColor: 3 }),
  },
];

// ============================================================ MASCOTES

export const PETS: PetDef[] = [
  { id: 'coruja', name: 'Coruja', desc: 'Coruja-correio que adora planar atrás do seu bruxo.', price: 55, icon: '🦉' },
  { id: 'gato', name: 'Gato', desc: 'Um gato curioso que segue você por toda Hogwarts.', price: 40, icon: '🐱' },
  { id: 'sapo', name: 'Sapo', desc: 'Sapinho saltitante (não é de chocolate!).', price: 30, icon: '🐸' },
  { id: 'rato', name: 'Rato', desc: 'Ratinho esperto e ligeiro. Não é o Perebas!', price: 35, icon: '🐭' },
];

export const PET_IDS = PETS.map((p) => p.id);

export function petById(id: string): PetDef | null {
  return PETS.find((p) => p.id === id) || null;
}

// ============================================================ RANKING DO TORNEIO

export interface DuelistDef {
  name: string;
  pts: number;
  look: AvatarLook;
}

export const TOUR_LEGENDS: DuelistDef[] = [
  { name: 'Alvo Dumbledore', pts: 900, look: look(-1, { hair: 2, hairColor: 6, acc: ACC.LONGBEARD | ACC.GLASSES, top: 2, topColor: 4 }) },
  { name: 'Severo Snape', pts: 720, look: look(1, { hair: 2, hairColor: 0, top: 1, topColor: 8, bottomColor: 3 }) },
  { name: 'Cedrico Diggory', pts: 560, look: look(3, { hair: 0, hairColor: 2, top: 2, topColor: 3 }) },
  { name: 'Draco Malfoy', pts: 380, look: look(1, { hair: 7, hairColor: 5, top: 2, topColor: 1 }) },
];

export const GOAL_POINTS = 300;
