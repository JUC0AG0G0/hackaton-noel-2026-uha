import type { SaisieEnigme, TypeEnigme } from './api';

/** Modèles d'énigmes originaux, à personnaliser par chaque père Noël. */
export const MODELES: Record<TypeEnigme, { nom: string; description: string; exemple: SaisieEnigme }> = {
  devinette: {
    nom: 'Devinette',
    description: 'Une question, une réponse à écrire.',
    exemple: {
      type: 'devinette',
      scenario:
        "Minuit sonne à l'atelier. Sur l'établi, un lutin a gravé une phrase dans la glace avant de s'enfuir avec la dernière part de bûche.",
      question: 'Je descends sans escalier, je remonte sans ascenseur et je repars toujours plus léger. Qui suis-je ?',
      solution: 'Le père Noël',
      indice: 'Il passe par la cheminée.',
    },
  },
  qcm: {
    nom: 'QCM',
    description: 'Plusieurs propositions, une seule est la bonne.',
    exemple: {
      type: 'qcm',
      scenario: "Le traîneau est prêt, mais l'écurie compte les rennes avant le décollage. Un seul chiffre est juste.",
      question: 'Combien de rennes tirent le traîneau, sans compter celui au nez rouge ?',
      choix: ['Six', 'Huit', 'Douze'],
      solution: '1',
      indice: 'Autant que de pattes sur une araignée.',
    },
  },
  anagramme: {
    nom: 'Anagramme',
    description: 'Les lettres d’un mot sont mélangées : remets-les dans l’ordre.',
    exemple: {
      type: 'anagramme',
      scenario: 'Le blizzard a soufflé sur le sapin et mélangé les lettres de ce qui brille tout en haut.',
      question: 'Remets les lettres gelées dans le bon ordre.',
      solution: 'Etoile',
      indice: 'Elle guide les rois mages.',
    },
  },
  cadenas: {
    nom: 'Cadenas',
    description: 'Un code à chiffres ouvre le coffre aux secrets.',
    exemple: {
      type: 'cadenas',
      scenario: "Le coffre de l'atelier est fermé par un cadenas à quatre molettes. Une étiquette dit : « le jour, puis le mois, de la grande distribution ».",
      question: 'Quel code ouvre le coffre ?',
      solution: '2512',
      indice: 'Le matin où l’on ouvre les cadeaux.',
    },
  },
  cesar: {
    nom: 'Message codé',
    description: 'Chaque lettre a glissé dans l’alphabet (code de César).',
    exemple: {
      type: 'cesar',
      scenario: 'Un pigeon voyageur s’est posé sur la cheminée avec un parchemin illisible. Les lutins murmurent que chaque lettre a avancé de quelques cases.',
      question: 'Que dit le parchemin ?',
      solution: 'Joyeux reveillon',
      decalage: 3,
      indice: 'Recule chaque lettre de trois rangs.',
    },
  },
  morse: {
    nom: 'Morse',
    description: 'Des points et des traits à traduire.',
    exemple: {
      type: 'morse',
      scenario: 'La guirlande du salon clignote toute seule : courte, longue, courte… Quelqu’un essaie de te parler.',
      question: 'Quel mot la guirlande clignote-t-elle ?',
      solution: 'Cadeau',
      indice: 'Ce que tu trouveras sous le sapin.',
    },
  },
  rebus: {
    nom: 'Rébus emoji',
    description: 'Une suite d’emojis à transformer en mot ou en expression.',
    exemple: {
      type: 'rebus',
      scenario: 'Le lutin farceur a remplacé la carte de vœux par des autocollants. À toi de les lire à voix haute.',
      question: '🧑‍🎄 + 🌙 + 🔔',
      solution: 'Nuit de Noël',
      indice: 'Le moment où passe le traîneau.',
    },
  },
  'mot-mystere': {
    nom: 'Mot mystère',
    description: 'Seules la première et la dernière lettre sont visibles.',
    exemple: {
      type: 'mot-mystere',
      scenario: 'La neige a recouvert l’étiquette du plus gros paquet. On ne devine plus que deux lettres.',
      question: 'Ce qu’on accroche au sapin et qui fait tout scintiller.',
      solution: 'Guirlande',
      indice: 'Elle peut être lumineuse.',
    },
  },
};

export const TYPES: TypeEnigme[] = ['devinette', 'qcm', 'anagramme', 'cadenas', 'cesar', 'morse', 'rebus', 'mot-mystere'];
