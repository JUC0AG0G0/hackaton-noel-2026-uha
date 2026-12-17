/**
 * Tirage au sort des pères Noël : chaque membre offre à exactement une personne,
 * jamais à lui-même ni à quelqu'un qu'il a refusé.
 * Fonctions pures : le hasard est injecté pour être testable.
 */

/** Renvoie un entier dans [0, max[. */
export type Alea = (max: number) => number;

/** refus.get(pereNoel) = personnes à qui il refuse d'offrir. */
export type Refus = ReadonlyMap<string, ReadonlySet<string>>;

/** Nombre maximal d'essais du retour arrière, pour ne jamais bloquer le serveur. */
export const ESSAIS_MAX = 200_000;

export function peutOffrir(pereNoel: string, destinataire: string, refus: Refus): boolean {
  return pereNoel !== destinataire && !refus.get(pereNoel)?.has(destinataire);
}

export function melanger<T>(liste: readonly T[], alea: Alea): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = alea(i + 1);
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

export type Analyse = {
  /** Personnes que tout le monde refuse (le « cousin que personne n'aime »). */
  sansPereNoel: string[];
  /** Personnes qui refusent tout le monde. */
  sansDestinataire: string[];
};

/** Repère les blocages évidents avant le tirage, pour les expliquer à l'administrateur. */
export function analyser(ids: readonly string[], refus: Refus): Analyse {
  return {
    sansPereNoel: ids.filter((d) => !ids.some((p) => peutOffrir(p, d, refus))),
    sansDestinataire: ids.filter((p) => !ids.some((d) => peutOffrir(p, d, refus))),
  };
}

/**
 * Tire une répartition pereNoel -> destinataire qui respecte tous les refus,
 * ou renvoie null si aucune n'existe (ou si la recherche est trop longue).
 */
export function tirer(ids: readonly string[], refus: Refus, alea: Alea): Map<string, string> | null {
  if (ids.length < 2) return null;
  const options = new Map(ids.map((p) => [p, melanger(ids.filter((d) => peutOffrir(p, d, refus)), alea)]));
  // Les plus contraints d'abord : la recherche échoue vite quand c'est impossible.
  const ordre = melanger(ids, alea).sort((a, b) => options.get(a)!.length - options.get(b)!.length);
  const pris = new Set<string>();
  const resultat = new Map<string, string>();
  let essais = 0;

  const placer = (rang: number): boolean => {
    if (rang === ordre.length) return true;
    if (++essais > ESSAIS_MAX) return false;
    const pereNoel = ordre[rang];
    for (const destinataire of options.get(pereNoel)!) {
      if (pris.has(destinataire)) continue;
      pris.add(destinataire);
      resultat.set(pereNoel, destinataire);
      if (placer(rang + 1)) return true;
      pris.delete(destinataire);
      resultat.delete(pereNoel);
    }
    return false;
  };

  return placer(0) ? resultat : null;
}
