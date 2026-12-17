import { useState, type FormEvent } from 'react';
import { api, type EnigmePublique, type SaisieEnigme, type TypeEnigme } from '../api';
import { MODELES, TYPES } from '../modeles-enigmes';
import ApercuEnigme from './ApercuEnigme';
import Message, { texteErreur, type Retour } from './Message';

type Props = Readonly<{ enigme: EnigmePublique | null; onEnregistre: () => void }>;

const VIDE: SaisieEnigme = { type: 'devinette', scenario: '', question: '', solution: '', choix: ['', ''], indice: '', decalage: 3 };

/** Libellé du champ réponse selon la forme d'énigme. */
export const LIBELLES_SOLUTION: Record<TypeEnigme, string> = {
  devinette: 'La réponse',
  qcm: 'La réponse',
  anagramme: 'Le mot à retrouver',
  cadenas: 'Le code (3 à 6 chiffres)',
  cesar: 'Le message en clair (il sera chiffré automatiquement)',
  rebus: 'La réponse au rébus',
  'mot-mystere': 'Le mot mystère (un seul mot)',
};

function depuisExistante(enigme: EnigmePublique | null): SaisieEnigme {
  if (!enigme) return VIDE;
  // La solution n'est jamais renvoyée par le serveur : il faut la ressaisir pour modifier.
  return { ...VIDE, type: enigme.type, scenario: enigme.scenario, question: enigme.question, choix: enigme.choix ?? ['', ''], indice: enigme.indice ?? '' };
}

/** Le père Noël rédige l'énigme que son destinataire devra résoudre. */
export default function FormulaireEnigme({ enigme, onEnregistre }: Props) {
  const [saisie, setSaisie] = useState<SaisieEnigme>(() => depuisExistante(enigme));
  const [retour, setRetour] = useState<Retour>(null);
  const [rangModele, setRangModele] = useState(0);
  // Une énigme déjà enregistrée s'affiche en résumé : le formulaire ne s'ouvre que pour la modifier
  const [edition, setEdition] = useState(!enigme);
  const choix = saisie.choix ?? [];
  const exemples = MODELES[saisie.type].exemples;
  const maj = (modif: Partial<SaisieEnigme>) => setSaisie((s) => ({ ...s, ...modif }));

  const changerType = (type: TypeEnigme) => {
    setRangModele(0);
    maj({ type, solution: '', choix: choix.length >= 2 ? choix : ['', ''] });
  };

  /** Remplit le formulaire avec le modèle suivant de cette forme (on peut les faire défiler). */
  const proposerModele = () => {
    setSaisie({ ...VIDE, ...exemples[rangModele % exemples.length] });
    setRangModele((r) => r + 1);
  };
  const majChoix = (rang: number, texte: string) => maj({ choix: choix.map((c, i) => (i === rang ? texte : c)) });

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.majEnigme({
        ...saisie,
        choix: saisie.type === 'qcm' ? choix : undefined,
        decalage: saisie.type === 'cesar' ? saisie.decalage : undefined,
        indice: saisie.indice || undefined,
      });
      setRetour({ type: 'ok', texte: 'Énigme enregistrée : elle restera secrète jusqu’à l’ouverture des cadeaux 🔐' });
      setEdition(false);
      onEnregistre();
    } catch (erreur) {
      setRetour({ type: 'erreur', texte: texteErreur(erreur) });
    }
  };

  if (enigme && !edition) {
    return (
      <section className="carte flex flex-col gap-3" aria-labelledby="titre-enigme">
        <h2 id="titre-enigme" className="m-0 text-2xl text-[var(--houx)]">Mon énigme de père Noël</h2>
        <p className="m-0 font-bold">✅ Ton énigme est enregistrée ({MODELES[enigme.type].nom}).</p>
        <p className="m-0 rounded-xl bg-white/70 p-3 italic">{enigme.question}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="bouton bouton-discret" onClick={() => setEdition(true)}>✏️ Modifier mon énigme</button>
          <Message retour={retour} />
        </div>
      </section>
    );
  }

  return (
    <form className="carte flex flex-col gap-4" onSubmit={enregistrer} aria-labelledby="titre-enigme">
      <h2 id="titre-enigme" className="m-0 text-2xl text-[var(--houx)]">Mon énigme de père Noël</h2>
      <p className="m-0">
        {enigme
          ? 'Pour la modifier, ressaisis la solution.'
          : 'Ton destinataire devra la résoudre pour ouvrir le cadeau que tu lui offriras. Choisis une forme, puis pioche un modèle ou écris la tienne.'}
      </p>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 font-bold">Forme de l’énigme</legend>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={saisie.type === type}
              onClick={() => changerType(type)}
              className={`cursor-pointer rounded-full border-2 border-[var(--sapin)] px-3 py-1 font-bold ${saisie.type === type ? 'bg-[var(--sapin)] text-white' : 'bg-white'}`}
            >
              {MODELES[type].nom}
            </button>
          ))}
        </div>
        <p className="m-0 mt-2 text-sm">{MODELES[saisie.type].description}</p>
      </fieldset>

      <button type="button" className="bouton bouton-or self-start" onClick={proposerModele}>
        ✨ {rangModele === 0 ? 'Proposer un modèle' : 'Un autre modèle'} « {MODELES[saisie.type].nom} » ({(rangModele % exemples.length) + 1}/{exemples.length})
      </button>

      <label className="flex flex-col gap-1 font-bold">
        Le scénario
        <textarea required maxLength={1000} rows={3} className="champ font-normal" value={saisie.scenario} onChange={(e) => maj({ scenario: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1 font-bold">
        {saisie.type === 'rebus' ? 'Le rébus (une suite d’emojis)' : 'La question'}
        <input
          required
          maxLength={300}
          className={`champ font-normal ${saisie.type === 'rebus' ? 'text-2xl' : ''}`}
          value={saisie.question}
          onChange={(e) => maj({ question: e.target.value })}
        />
      </label>

      {saisie.type === 'qcm' ? (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 font-bold">Les propositions (coche la bonne)</legend>
          {choix.map((texte, rang) => (
            <div key={rang} className="flex items-center gap-2">
              <input
                type="radio"
                name="bonne-reponse"
                aria-label={`Bonne réponse : proposition ${rang + 1}`}
                checked={saisie.solution === String(rang)}
                onChange={() => maj({ solution: String(rang) })}
              />
              <input
                required
                maxLength={100}
                aria-label={`Proposition ${rang + 1}`}
                className="champ"
                value={texte}
                onChange={(e) => majChoix(rang, e.target.value)}
              />
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" className="bouton bouton-discret" disabled={choix.length >= 6} onClick={() => maj({ choix: [...choix, ''] })}>
              + Proposition
            </button>
            <button
              type="button"
              className="bouton bouton-discret"
              disabled={choix.length <= 2}
              onClick={() => maj({ choix: choix.slice(0, -1), solution: saisie.solution === String(choix.length - 1) ? '' : saisie.solution })}
            >
              − Proposition
            </button>
          </div>
        </fieldset>
      ) : (
        <label className="flex flex-col gap-1 font-bold">
          {LIBELLES_SOLUTION[saisie.type]}
          <input
            required
            maxLength={100}
            inputMode={saisie.type === 'cadenas' ? 'numeric' : undefined}
            className="champ font-normal"
            value={saisie.solution}
            onChange={(e) => maj({ solution: e.target.value })}
          />
          <span className="text-sm font-normal">Les majuscules, accents et la ponctuation ne comptent pas.</span>
        </label>
      )}

      {saisie.type === 'cesar' && (
        <label className="flex flex-col gap-1 font-bold">
          Décalage dans l’alphabet (1 à 25)
          <input
            required
            type="number"
            min={1}
            max={25}
            className="champ font-normal"
            value={saisie.decalage ?? 3}
            onChange={(e) => maj({ decalage: Number(e.target.value) })}
          />
        </label>
      )}

      <label className="flex flex-col gap-1 font-bold">
        Un indice (affiché après 3 essais ratés, facultatif)
        <input maxLength={200} className="champ font-normal" value={saisie.indice ?? ''} onChange={(e) => maj({ indice: e.target.value })} />
      </label>

      <ApercuEnigme saisie={saisie} />

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="bouton">Enregistrer mon énigme</button>
        {enigme && (
          <button type="button" className="bouton bouton-discret" onClick={() => setEdition(false)}>
            Annuler
          </button>
        )}
        <Message retour={retour} />
      </div>
    </form>
  );
}
