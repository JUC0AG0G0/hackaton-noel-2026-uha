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
        scenario: "Minuit sonne à l'atelier. Sur l'établi, un lutin a gravé une phrase dans la glace avant de s'enfuir avec la dernière part de bûche.",
        question: 'Je descends sans escalier, je remonte sans ascenseur et je repars toujours plus léger. Qui suis-je ?',
        solution: 'Le père Noël',
        indice: 'Il passe par la cheminée.',
      },
      {
        type: 'devinette',
        scenario: 'Un mot glissé dans ta chaussette, écrit à la paillette, te met au défi.',
        question: 'J’ai plein d’aiguilles mais je ne couds jamais, je reste vert tout l’hiver et j’adore porter des boules. Qui suis-je ?',
        solution: 'Le sapin',
        indice: 'On le décore en famille.',
      },
      {
        type: 'devinette',
        scenario: 'Sur la table du réveillon, à côté de ton assiette, un petit papier plié dit : « Tire, et tu sauras. »',
        question: 'On me tire par les deux bouts, je claque, et je laisse tomber une blague. Que suis-je ?',
        solution: 'Une papillote',
        indice: 'Souvent remplie de chocolat.',
      },
      {
        type: 'devinette',
        scenario: 'Le lutin éclairagiste a laissé une note brûlée sur un coin de nappe.',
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
        scenario: "Le traîneau est prêt, mais l'écurie compte les rennes avant le décollage. Un seul chiffre est juste.",
        question: 'Combien de rennes tirent le traîneau, sans compter celui au nez rouge ?',
        choix: ['Six', 'Huit', 'Douze'],
        solution: '1',
        indice: 'Autant que de pattes sur une araignée.',
      },
      {
        type: 'qcm',
        scenario: 'Une carte postale enneigée est arrivée sans adresse d’expéditeur. Le tampon est à moitié effacé.',
        question: 'Dans quel pays se trouve le village officiel du Père Noël ?',
        choix: ['Finlande', 'Canada', 'Islande', 'Norvège'],
        solution: '0',
        indice: 'Le pays des mille lacs.',
      },
      {
        type: 'qcm',
        scenario: 'Le bonhomme de neige du jardin a perdu son nez pendant la nuit. Les lutins enquêtent.',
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
        scenario: 'Le blizzard a soufflé sur le sapin et mélangé les lettres de ce qui brille tout en haut.',
        question: 'Remets les lettres gelées dans le bon ordre.',
        solution: 'Etoile',
        indice: 'Elle guide les rois mages.',
      },
      {
        type: 'anagramme',
        scenario: 'Le pâtissier lutin a fait tomber l’étiquette du dessert le plus attendu du réveillon.',
        question: 'Quel dessert se cache derrière ces lettres ?',
        solution: 'Buche',
        indice: 'Elle a la forme d’un tronc.',
      },
      {
        type: 'anagramme',
        scenario: 'Un chat a joué avec la décoration du sapin et tout emmêlé, même les lettres de son nom.',
        question: 'Démêle les lettres pour retrouver la décoration.',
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
        scenario: "Le coffre de l'atelier est fermé par un cadenas à quatre molettes. Une étiquette dit : « le jour, puis le mois, de la grande distribution ».",
        question: 'Quel code ouvre le coffre ?',
        solution: '2512',
        indice: 'Le matin où l’on ouvre les cadeaux.',
      },
      {
        type: 'cadenas',
        scenario: 'Sur la porte de l’écurie, un cadenas à trois chiffres. Gravé dessous : « les cases du calendrier de l’Avent, puis les rennes du traîneau ».',
        question: 'Quel code ouvre l’écurie ?',
        solution: '248',
        indice: '24 cases, 8 rennes.',
      },
      {
        type: 'cadenas',
        scenario: 'La boîte à biscuits de mamie a un cadenas. Le mot dit : « les branches d’un flocon, les pattes d’un renne, puis les pouces d’une moufle ».',
        question: 'Quel code ouvre la boîte à biscuits ?',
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
        scenario: 'Un pigeon voyageur s’est posé sur la cheminée avec un parchemin illisible. Les lutins murmurent que chaque lettre a avancé de quelques cases.',
        question: 'Que dit le parchemin ?',
        solution: 'Joyeux reveillon',
        decalage: 3,
        indice: 'Recule chaque lettre de trois rangs.',
      },
      {
        type: 'cesar',
        scenario: 'Le facteur du pôle Nord code toujours ses messages, mais il est paresseux : il ne décale que d’un seul cran.',
        question: 'Où se cache ton cadeau ?',
        solution: 'Sous le sapin',
        decalage: 1,
        indice: 'Un seul cran en arrière.',
      },
      {
        type: 'cesar',
        scenario: 'Une chanson a été chiffrée par un lutin qui coupe toujours l’alphabet en deux.',
        question: 'Quel est le début de cette chanson ?',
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
        scenario: 'Le lutin farceur a remplacé la carte de vœux par des autocollants. À toi de les lire à voix haute.',
        question: '🧑‍🎄 + 🌙 + 🔔',
        solution: 'Nuit de Noël',
        indice: 'Le moment où passe le traîneau.',
      },
      {
        type: 'rebus',
        scenario: 'Sur le frigo, des aimants forment un message. Il fait très froid dehors…',
        question: '❄️ + 👨',
        solution: 'Bonhomme de neige',
        indice: 'Il a une carotte pour nez.',
      },
      {
        type: 'rebus',
        scenario: 'Après la bataille de boules de neige, un message t’attend sur la table de la cuisine.',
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
        scenario: 'La neige a recouvert l’étiquette du plus gros paquet. On ne devine plus que deux lettres.',
        question: 'Ce qu’on accroche au sapin et qui fait tout scintiller.',
        solution: 'Guirlande',
        indice: 'Elle peut être lumineuse.',
      },
      {
        type: 'mot-mystere',
        scenario: 'Près de la cheminée, une étiquette a pris l’eau : seules deux lettres ont survécu.',
        question: 'Ce qu’on suspend à la cheminée pour recevoir des surprises.',
        solution: 'Chaussette',
        indice: 'On en porte deux aux pieds.',
      },
      {
        type: 'mot-mystere',
        scenario: 'Au fond de ta chaussette roule un petit fruit dont le nom s’est effacé.',
        question: 'Le petit agrume qu’on épluche en décembre.',
        solution: 'Clementine',
        indice: 'Elle ressemble à une mandarine.',
      },
    ],
  },
};

export const TYPES: TypeEnigme[] = ['devinette', 'qcm', 'anagramme', 'cadenas', 'cesar', 'rebus', 'mot-mystere'];
