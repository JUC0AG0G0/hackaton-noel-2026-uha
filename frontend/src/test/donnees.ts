import type { EtatFamille, Moi } from '../api';

export function unMoi(modif: Partial<Moi> = {}): Moi {
  return {
    membre: { id: 'm1', prenom: 'Jules', estAdmin: true, interets: ['Lecture'], refus: [], enigme: null },
    famille: { id: 'f1', nom: 'Famille Test', categorie: 'famille', evenement: 'Réveillon', dateEvenement: '2999-12-24', statut: 'inscriptions' },
    autres: [
      { id: 'm2', prenom: 'Bob' },
      { id: 'm3', prenom: 'Cléa' },
    ],
    interetsPossibles: ['Lecture', 'Voyage'],
    enigmeAResoudre: null,
    destinataire: null,
    ...modif,
  };
}

export function unEtat(modif: Partial<EtatFamille> = {}): EtatFamille {
  return {
    codeInvitation: 'code-famille',
    membres: [
      { id: 'm1', prenom: 'Jules', estAdmin: true, pret: true, aDecouvert: false },
      { id: 'm2', prenom: 'Bob', estAdmin: false, pret: false, aDecouvert: false },
    ],
    sansPereNoel: [],
    sansDestinataire: [],
    peutTirer: false,
    raison: 'Énigme manquante : Bob',
    ...modif,
  };
}
