import type { SaisieEnigme, TypeEnigme } from './api';

type Forme = { nom: string; description: string; exemples: SaisieEnigme[] };

/** Formes d'énigmes et modèles originaux, à personnaliser par chaque père Noël. */
export const MODELES: Record<TypeEnigme, Forme> = {
  devinette: {
    nom: 'Devinette',
    description: 'Une question, une réponse à écrire.',
    exemples: [
      {
        type: 'devinette',
        question: 'Je descends sans escalier, je remonte sans ascenseur et je repars toujours plus léger. Qui suis-je ?',
        solution: 'Le père Noël',
        indice: 'Il passe par la cheminée.',
      },
      {
        type: 'devinette',
        question: 'J’ai plein d’aiguilles mais je ne couds jamais, je reste vert tout l’hiver et j’adore porter des boules. Qui suis-je ?',
        solution: 'Le sapin',
        indice: 'On le décore en famille.',
      },
      {
        type: 'devinette',
        question: 'On me tire par les deux bouts, je claque, et je laisse tomber une blague. Que suis-je ?',
        solution: 'Une papillote',
        indice: 'Souvent remplie de chocolat.',
      },
      {
        type: 'devinette',
        question: 'Plus je travaille, plus je raccourcis ; on souffle sur moi pour faire un vœu. Qui suis-je ?',
        solution: 'La bougie',
        indice: 'Elle éclaire le dîner aux chandelles.',
      },
    ],
  },
  qcm: {
    nom: 'QCM',
    description: 'Plusieurs propositions, une seule est la bonne.',
    exemples: [
      {
        type: 'qcm',
        question: 'Combien de rennes tirent le traîneau, sans compter celui au nez rouge ?',
        choix: ['Six', 'Huit', 'Douze'],
        solution: '1',
        indice: 'Autant que de pattes sur une araignée.',
      },
      {
        type: 'qcm',
        question: 'Dans quel pays se trouve le village officiel du Père Noël ?',
        choix: ['Finlande', 'Canada', 'Islande', 'Norvège'],
        solution: '0',
        indice: 'Le pays des mille lacs.',
      },
      {
        type: 'qcm',
        question: 'Quel légume sert traditionnellement de nez au bonhomme de neige ?',
        choix: ['Un poireau', 'Une carotte', 'Un navet'],
        solution: '1',
        indice: 'Il est orange.',
      },
    ],
  },
  anagramme: {
    nom: 'Anagramme',
    description: 'Les lettres d’un mot sont mélangées : remets-les dans l’ordre.',
    exemples: [
      {
        type: 'anagramme',
        question: 'Le blizzard a mélangé les lettres de ce qui brille tout en haut du sapin. Remets-les dans l’ordre !',
        solution: 'Etoile',
        indice: 'Elle guide les rois mages.',
      },
      {
        type: 'anagramme',
        question: 'Le pâtissier lutin a fait tomber l’étiquette du dessert le plus attendu du réveillon. Lequel se cache derrière ces lettres ?',
        solution: 'Buche',
        indice: 'Elle a la forme d’un tronc.',
      },
      {
        type: 'anagramme',
        question: 'Un chat a tout emmêlé dans le sapin, même les lettres de cette décoration. Laquelle ?',
        solution: 'Guirlande',
        indice: 'Elle peut clignoter.',
      },
    ],
  },
  cadenas: {
    nom: 'Cadenas',
    description: 'Un code à chiffres ouvre le coffre aux secrets.',
    exemples: [
      {
        type: 'cadenas',
        question: 'Le coffre de l’atelier a un cadenas à 4 chiffres : le jour, puis le mois, de la grande distribution des cadeaux. Quel est le code ?',
        solution: '2512',
        indice: 'Le matin où l’on ouvre les cadeaux.',
      },
      {
        type: 'cadenas',
        question: 'Le cadenas de l’écurie a 3 chiffres : les cases du calendrier de l’Avent, puis les rennes du traîneau. Quel est le code ?',
        solution: '248',
        indice: '24 cases, 8 rennes.',
      },
      {
        type: 'cadenas',
        question: 'La boîte à biscuits a un cadenas : les branches d’un flocon, les pattes d’un renne, puis les pouces d’une moufle. Quel est le code ?',
        solution: '641',
        indice: 'Un flocon a 6 branches.',
      },
    ],
  },
  cesar: {
    nom: 'Message codé',
    description: 'Chaque lettre a glissé dans l’alphabet (code de César).',
    exemples: [
      {
        type: 'cesar',
        question: 'Un pigeon a apporté un parchemin où chaque lettre a avancé de quelques cases. Que dit-il ?',
        solution: 'Joyeux reveillon',
        decalage: 3,
        indice: 'Recule chaque lettre de trois rangs.',
      },
      {
        type: 'cesar',
        question: 'Le facteur du pôle Nord ne décale ses lettres que d’un cran. Où se cache ton cadeau ?',
        solution: 'Sous le sapin',
        decalage: 1,
        indice: 'Un seul cran en arrière.',
      },
      {
        type: 'cesar',
        question: 'Un lutin a chiffré un titre de chanson de Noël en coupant l’alphabet en deux. Lequel ?',
        solution: 'Vive le vent',
        decalage: 13,
        indice: 'Le décalage vaut la moitié de l’alphabet.',
      },
    ],
  },
  rebus: {
    nom: 'Rébus emoji',
    description: 'Une suite d’emojis à transformer en mot ou en expression.',
    exemples: [
      {
        type: 'rebus',
        question: '🧑‍🎄 + 🌙 + 🔔',
        solution: 'Nuit de Noël',
        indice: 'Le moment où passe le traîneau.',
      },
      {
        type: 'rebus',
        question: '❄️ + 👨',
        solution: 'Bonhomme de neige',
        indice: 'Il a une carotte pour nez.',
      },
      {
        type: 'rebus',
        question: '🍫 + 🔥 + 🥛',
        solution: 'Chocolat chaud',
        indice: 'Ça se boit avec une guimauve.',
      },
    ],
  },
  'mot-mystere': {
    nom: 'Mot mystère',
    description: 'Seules la première et la dernière lettre sont visibles.',
    exemples: [
      {
        type: 'mot-mystere',
        question: 'Ce qu’on accroche au sapin et qui fait tout scintiller.',
        solution: 'Guirlande',
        indice: 'Elle peut être lumineuse.',
      },
      {
        type: 'mot-mystere',
        question: 'Ce qu’on suspend à la cheminée pour recevoir des surprises.',
        solution: 'Chaussette',
        indice: 'On en porte deux aux pieds.',
      },
      {
        type: 'mot-mystere',
        question: 'Le petit agrume qu’on épluche en décembre.',
        solution: 'Clementine',
        indice: 'Elle ressemble à une mandarine.',
      },
    ],
  },
};

export const TYPES: TypeEnigme[] = ['devinette', 'qcm', 'anagramme', 'cadenas', 'cesar', 'rebus', 'mot-mystere'];
