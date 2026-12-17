import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { unEtat, unMoi } from '../test/donnees';
import CodeADecoder, { decaler } from './CodeADecoder';
import Destinataire from './Destinataire';
import FormulaireEnigme from './FormulaireEnigme';
import Message, { texteErreur } from './Message';
import PanneauAdmin, { versChampDate } from './PanneauAdmin';
import Preferences from './Preferences';
import ResoudreEnigme from './ResoudreEnigme';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return {
    ...reel,
    api: {
      majPreferences: vi.fn(),
      majEnigme: vi.fn(),
      repondre: vi.fn(),
      ajouterMembre: vi.fn(),
      nouveauLien: vi.fn(),
      changerLienFamille: vi.fn(),
      majSlack: vi.fn(),
      majOuverture: vi.fn(),
      relancer: vi.fn(),
      retirerMembre: vi.fn(),
      etat: vi.fn(),
      tirage: vi.fn(),
    },
  };
});

const m = vi.mocked(api);

describe('espace membre', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('affiche les messages et traduit les erreurs', () => {
    expect(texteErreur(new Error('oups'))).toBe('oups');
    expect(texteErreur('x')).toBe('Une erreur inattendue est survenue');
    const { container } = render(<Message retour={null} />);
    expect(container.innerHTML).toBe('');
  });

  it('enregistre les refus et les intérêts', async () => {
    m.majPreferences.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Refus invalide'));
    const onEnregistre = vi.fn();
    render(<Preferences moi={unMoi({ membre: { ...unMoi().membre, refus: ['m3'] } })} onEnregistre={onEnregistre} />);
    // Cléa est refusée : Bob, dernier prénom possible, ne peut pas l'être aussi
    const bob = screen.getByRole('button', { name: /Bob/ }) as HTMLButtonElement;
    expect(bob.disabled).toBe(true);
    expect(screen.getByText(/tu peux encore offrir à 1 personne$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Cléa/ }));
    expect(screen.getByText(/Tu acceptes d’offrir à tout le monde/)).toBeTruthy();
    fireEvent.click(bob);
    expect(bob.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Voyage' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mes préférences' }));
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(m.majPreferences).toHaveBeenCalledWith({ refus: ['m2'], interets: ['Voyage'] });
    expect(onEnregistre).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mes préférences' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Refus invalide');
  });

  it('signale une famille encore vide', () => {
    render(<Preferences moi={unMoi({ autres: [] })} onEnregistre={vi.fn()} />);
    expect(screen.getByText(/Personne d’autre/)).toBeTruthy();
  });

  it('rédige une devinette à partir du modèle', async () => {
    m.majEnigme.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('La solution est vide'));
    const onEnregistre = vi.fn();
    render(<FormulaireEnigme enigme={null} onEnregistre={onEnregistre} />);
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle « Devinette »/ }));
    fireEvent.change(screen.getByLabelText(/Un indice/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon énigme' }));
    await waitFor(() => expect(onEnregistre).toHaveBeenCalled());
    expect(m.majEnigme).toHaveBeenCalledWith(expect.objectContaining({ type: 'devinette', solution: 'Le père Noël', choix: undefined, indice: undefined }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon énigme' }));
    expect((await screen.findByRole('alert')).textContent).toBe('La solution est vide');
  });

  it('fait défiler les modèles et montre un aperçu en direct', () => {
    render(<FormulaireEnigme enigme={null} onEnregistre={vi.fn()} />);
    const apercu = screen.getByLabelText('Aperçu de l’énigme');
    expect(apercu.textContent).toMatch(/Écris un scénario/);
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle « Devinette » \(1\/4\)/ }));
    expect(apercu.textContent).toContain('Je descends sans escalier');
    expect(apercu.textContent).not.toContain('Le père Noël');
    fireEvent.click(screen.getByRole('button', { name: /Un autre modèle « Devinette » \(2\/4\)/ }));
    expect(apercu.textContent).toContain('aiguilles');
    // Après le dernier modèle, on revient au premier
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: /Un autre modèle/ }));
    expect(apercu.textContent).toContain('Je descends sans escalier');
    // Chaque forme a son aperçu
    fireEvent.click(screen.getByRole('button', { name: /^Anagramme/ }));
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle/ }));
    expect(screen.getByLabelText(/Lettres mélangées/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Message codé/ }));
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle/ }));
    expect(apercu.textContent).toContain('MRBHXA UHYHLOORQ');
    fireEvent.click(screen.getByRole('button', { name: /^Mot mystère/ }));
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle/ }));
    expect(screen.getByLabelText(/Mot mystère : G/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^QCM/ }));
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle/ }));
    expect(apercu.textContent).toContain('Huit');
    fireEvent.click(screen.getByRole('button', { name: /^Cadenas/ }));
    expect(apercu.textContent).toContain('🔒');
    fireEvent.click(screen.getByRole('button', { name: /^Rébus/ }));
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle/ }));
    expect(apercu.textContent).toContain('Indice affiché');
  });

  it('rédige un QCM : ajoute, retire et coche les propositions', async () => {
    m.majEnigme.mockResolvedValue(undefined);
    render(<FormulaireEnigme enigme={null} onEnregistre={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /QCM/ }));
    fireEvent.change(screen.getByLabelText('Le scénario'), { target: { value: 'Au pôle' } });
    fireEvent.change(screen.getByLabelText('La question'), { target: { value: 'Couleur ?' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Proposition' }));
    ['Rouge', 'Vert', 'Bleu'].forEach((t, i) => fireEvent.change(screen.getByLabelText(`Proposition ${i + 1}`), { target: { value: t } }));
    fireEvent.click(screen.getByLabelText('Bonne réponse : proposition 3'));
    fireEvent.click(screen.getByRole('button', { name: '− Proposition' }));
    expect(screen.queryByLabelText('Proposition 3')).toBeNull();
    fireEvent.click(screen.getByLabelText('Bonne réponse : proposition 2'));
    fireEvent.click(screen.getByRole('button', { name: '+ Proposition' }));
    fireEvent.change(screen.getByLabelText('Proposition 3'), { target: { value: 'Or' } });
    fireEvent.click(screen.getByRole('button', { name: '− Proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon énigme' }));
    await waitFor(() => expect(m.majEnigme).toHaveBeenCalled());
    expect(m.majEnigme).toHaveBeenCalledWith(expect.objectContaining({ type: 'qcm', choix: ['Rouge', 'Vert'], solution: '1' }));
  });

  it('adapte le champ réponse au cadenas et à l’anagramme, et reprend une énigme existante', () => {
    render(
      <FormulaireEnigme
        enigme={{ type: 'qcm', scenario: 'S', question: 'Q', choix: ['a', 'b'], lettres: null, code: null, indice: null }}
        onEnregistre={vi.fn()}
      />,
    );
    expect(screen.getByText(/Ton énigme est enregistrée/)).toBeTruthy();
    expect((screen.getByLabelText('Proposition 1') as HTMLInputElement).value).toBe('a');
    fireEvent.click(screen.getByRole('button', { name: /Cadenas/ }));
    expect(screen.getByLabelText(/Le code/).getAttribute('inputmode')).toBe('numeric');
    fireEvent.click(screen.getByRole('button', { name: /Anagramme/ }));
    fireEvent.change(screen.getByLabelText(/Le mot à retrouver/), { target: { value: 'sapin' } });
    expect((screen.getByLabelText(/Le mot à retrouver/) as HTMLInputElement).value).toBe('sapin');
    cleanup();
    render(<FormulaireEnigme enigme={{ type: 'devinette', scenario: 'S', question: 'Q', choix: null, lettres: null, code: null, indice: 'i' }} onEnregistre={vi.fn()} />);
    expect((screen.getByLabelText(/Un indice/) as HTMLInputElement).value).toBe('i');
  });

  it('invite un membre, le retire et lance le tirage', async () => {
    m.etat.mockResolvedValueOnce(unEtat()).mockResolvedValue(unEtat({ peutTirer: true, raison: null }));
    m.ajouterMembre.mockResolvedValue({ id: 'm9', prenom: 'Zoé', jeton: 'jz' });
    m.retirerMembre.mockResolvedValue(undefined);
    m.tirage.mockResolvedValue(undefined);
    const ecrire = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('non'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: ecrire }, configurable: true });
    const onChangement = vi.fn();
    render(<PanneauAdmin onChangement={onChangement} />);

    expect(await screen.findByText('Énigme manquante : Bob')).toBeTruthy();
    expect((screen.getByRole('button', { name: /Lancer le tirage/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText(/lien personnel : son prénom/), { target: { value: 'Zoé' } });
    fireEvent.click(screen.getByRole('button', { name: 'Inviter' }));
    const lien = (await screen.findByLabelText('Lien d’invitation de Zoé')) as HTMLInputElement;
    expect(lien.value).toBe(`${window.location.origin}/rejoindre/jz`);
    fireEvent.focus(lien);
    fireEvent.click(screen.getAllByRole('button', { name: 'Copier' }).at(-1)!);
    expect((await screen.findByRole('status')).textContent).toBe('Lien copié 📋');
    fireEvent.click(screen.getAllByRole('button', { name: 'Copier' }).at(-1)!);
    expect((await screen.findByRole('alert')).textContent).toMatch(/Copie impossible/);

    const liste = screen.getByRole('list', { name: 'Membres du groupe' });
    fireEvent.click(within(liste).getByRole('button', { name: /Retirer Bob/ }));
    expect((await screen.findByRole('status')).textContent).toBe('Bob a quitté le groupe');
    expect(m.retirerMembre).toHaveBeenCalledWith('m2');

    await waitFor(() => expect((screen.getByRole('button', { name: /Lancer le tirage/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /Lancer le tirage/ }));
    expect((await screen.findByRole('status')).textContent).toMatch(/Tirage effectué/);
    expect(onChangement).toHaveBeenCalledTimes(3);
  });

  it('partage le lien commun, le change et régénère un lien personnel', async () => {
    m.etat.mockResolvedValue(unEtat());
    m.changerLienFamille.mockResolvedValue({ codeInvitation: 'nouveau' });
    m.nouveauLien.mockResolvedValue({ prenom: 'Bob', jeton: 'jb' });
    render(<PanneauAdmin moiId="m1" onChangement={vi.fn()} />);
    const commun = (await screen.findByLabelText('Lien commun du groupe')) as HTMLInputElement;
    // L'organisateur se reconnaît et ne peut pas remplacer son propre lien
    expect(screen.getByText('c’est toi')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Remplacer son lien pour Jules/ })).toBeNull();
    expect(commun.value).toBe(`${window.location.origin}/invitation/code-famille`);
    fireEvent.focus(commun);
    fireEvent.click(screen.getByRole('button', { name: /Changer le lien commun/ }));
    expect((await screen.findByRole('status')).textContent).toMatch(/Nouveau lien commun/);
    fireEvent.click(screen.getByRole('button', { name: /Remplacer son lien pour Bob/ }));
    expect(((await screen.findByLabelText('Lien d’invitation de Bob')) as HTMLInputElement).value).toMatch(/\/rejoindre\/jb$/);
  });

  it('montre la progression après le tirage et se met à jour tout seul', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      m.etat.mockResolvedValue(
        unEtat({ membres: [
          { id: 'm1', prenom: 'Jules', estAdmin: true, pret: true, aDecouvert: true, joignable: false },
          { id: 'm2', prenom: 'Bob', estAdmin: false, pret: true, aDecouvert: false, joignable: false },
        ] }),
      );
      render(<PanneauAdmin tiree onChangement={vi.fn()} />);
      expect(await screen.findByText(/Progression : 1 \/ 2/)).toBeTruthy();
      expect(screen.getByText(/a découvert son destinataire/)).toBeTruthy();
      expect(screen.getByText(/attend que son énigme soit résolue/)).toBeTruthy();
      expect(screen.queryByRole('button', { name: /Lancer le tirage/ })).toBeNull();
      expect(screen.queryByLabelText('Lien commun du groupe')).toBeNull();
      expect(screen.getByRole('button', { name: /Relancer ceux qui n’ont pas résolu/ })).toBeTruthy();
      await vi.advanceTimersByTimeAsync(8000);
      expect(m.etat).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('branche Slack, le débranche et relance les retardataires', async () => {
    m.etat.mockResolvedValueOnce(unEtat()).mockResolvedValue(unEtat({ slackConnecte: true }));
    m.majSlack.mockResolvedValue(undefined);
    m.relancer.mockResolvedValueOnce({ relances: 1 }).mockResolvedValueOnce({ relances: 2 });
    render(<PanneauAdmin onChangement={vi.fn()} />);
    expect(await screen.findByTitle('Prévenu par e-mail')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Webhook Slack/), { target: { value: ' https://hooks.slack.com/services/T/B/x ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Brancher Slack' }));
    expect((await screen.findByRole('status')).textContent).toMatch(/Canal Slack branché/);
    expect(m.majSlack).toHaveBeenCalledWith('https://hooks.slack.com/services/T/B/x');
    await screen.findByText(/annoncés/);
    fireEvent.click(screen.getByRole('button', { name: 'Débrancher' }));
    await waitFor(() => expect(m.majSlack).toHaveBeenLastCalledWith(null));
    fireEvent.click(screen.getByRole('button', { name: /Relancer ceux qui n’ont pas écrit/ }));
    expect((await screen.findByText('1 relance envoyée 📣'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Relancer ceux qui n’ont pas écrit/ }));
    expect((await screen.findByText('2 relances envoyées 📣'))).toBeTruthy();
  });

  it('laisse l’organisateur changer l’heure d’ouverture des cadeaux, puis revenir à Noël', async () => {
    m.etat.mockResolvedValue(unEtat());
    m.majOuverture.mockResolvedValue(undefined);
    render(<PanneauAdmin tiree ouvertureLe="2026-12-24T23:00:00.000Z" onChangement={vi.fn()} />);
    const champ = (await screen.findByLabelText(/Ouverture des cadeaux/)) as HTMLInputElement;
    expect(champ.value).toBe(versChampDate('2026-12-24T23:00:00.000Z'));
    fireEvent.change(champ, { target: { value: '2026-12-24T20:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Changer l’heure' }));
    await waitFor(() => expect(m.majOuverture).toHaveBeenCalledWith(new Date('2026-12-24T20:00').toISOString()));
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à Noël' }));
    await waitFor(() => expect(m.majOuverture).toHaveBeenLastCalledWith(null));
    cleanup();
    const { rerender } = render(<PanneauAdmin tiree onChangement={vi.fn()} />);
    expect(((await screen.findByLabelText(/Ouverture des cadeaux/)) as HTMLInputElement).value).toBe('');
    rerender(<PanneauAdmin tiree ouvertureLe="2026-12-20T17:00:00.000Z" onChangement={vi.fn()} />);
    expect((screen.getByLabelText(/Ouverture des cadeaux/) as HTMLInputElement).value).toBe(versChampDate('2026-12-20T17:00:00.000Z'));
  });

  it('prévient quand des refus bloquent le tirage ou qu’une action échoue', async () => {
    m.etat.mockResolvedValue(unEtat({ sansPereNoel: ['Cléa'], sansDestinataire: ['Bob'] }));
    m.ajouterMembre.mockRejectedValue(new Error('Le tirage a déjà eu lieu'));
    render(<PanneauAdmin onChangement={vi.fn()} />);
    const alertes = await screen.findAllByRole('alert');
    expect(alertes.map((a) => a.textContent).join(' ')).toMatch(/Cléa.*Bob/);
    fireEvent.change(screen.getByLabelText(/lien personnel : son prénom/), { target: { value: 'Zoé' } });
    fireEvent.click(screen.getByRole('button', { name: 'Inviter' }));
    expect(await screen.findByText('Le tirage a déjà eu lieu')).toBeTruthy();
  });

  it('affiche une erreur si l’état de la famille ne charge pas', async () => {
    m.etat.mockRejectedValue(new Error('Réservé à l’administrateur'));
    render(<PanneauAdmin onChangement={vi.fn()} />);
    expect((await screen.findByRole('alert')).textContent).toBe('Réservé à l’administrateur');
  });

  const enigmeBase = { type: 'devinette' as const, scenario: 'Au pôle', question: 'Qui ?', choix: null, lettres: null, code: null, indice: null, tentatives: 0, resolue: false };

  it('fait résoudre une devinette, avec indice après les échecs', async () => {
    m.repondre
      .mockResolvedValueOnce({ correct: false, tentatives: 3, indice: 'Il a un nez rouge' })
      .mockResolvedValueOnce({ correct: true, tentatives: 3, indice: null })
      .mockRejectedValueOnce(new Error('Le tirage n’a pas encore eu lieu'));
    const onResolue = vi.fn();
    render(<ResoudreEnigme enigme={enigmeBase} onResolue={onResolue} />);
    fireEvent.change(screen.getByLabelText('Ta réponse'), { target: { value: 'Comète' } });
    fireEvent.click(screen.getByRole('button', { name: 'Proposer' }));
    expect(await screen.findByText(/Il a un nez rouge/)).toBeTruthy();
    expect(screen.getByText('Essais ratés : 3')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/Raté/);
    fireEvent.click(screen.getByRole('button', { name: 'Proposer' }));
    await waitFor(() => expect(onResolue).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Proposer' }));
    expect(await screen.findByText('Le tirage n’a pas encore eu lieu')).toBeTruthy();
  });

  it('propose les choix d’un QCM, les lettres d’une anagramme et le cadenas', async () => {
    m.repondre.mockResolvedValue({ correct: true, tentatives: 0, indice: null });
    render(<ResoudreEnigme enigme={{ ...enigmeBase, type: 'qcm', choix: ['Six', 'Huit'] }} onResolue={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Huit' }));
    await waitFor(() => expect(m.repondre).toHaveBeenCalledWith('1'));
    cleanup();
    render(<ResoudreEnigme enigme={{ ...enigmeBase, type: 'anagramme', lettres: 'NAPIS' }} onResolue={vi.fn()} />);
    expect(screen.getByLabelText('Lettres mélangées : NAPIS')).toBeTruthy();
    cleanup();
    render(<ResoudreEnigme enigme={{ ...enigmeBase, type: 'cadenas', indice: 'Noël' }} onResolue={vi.fn()} />);
    expect(screen.getByPlaceholderText('🔒 Code').getAttribute('inputmode')).toBe('numeric');
    expect(screen.getByText(/Indice : Noël/)).toBeTruthy();
    cleanup();
    render(<ResoudreEnigme enigme={{ ...enigmeBase, resolue: true }} onResolue={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toMatch(/Bravo/);
  });

  it('aide à décoder un message de César et un mot mystère', () => {
    expect(decaler('KPZFVY', 1)).toBe('JOYEUX');
    render(<CodeADecoder type="cesar" code="KPZFVY OPFM" />);
    fireEvent.change(screen.getByLabelText(/Roue de décodage/), { target: { value: '1' } });
    expect(screen.getByText('JOYEUX NOEL')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Roue de décodage/), { target: { value: '2' } });
    expect(screen.getByLabelText(/2 rangs/)).toBeTruthy();
    cleanup();
    render(<CodeADecoder type="mot-mystere" code="S _ _ _ N" />);
    expect(screen.getByLabelText('Mot mystère : S blanc blanc blanc N')).toBeTruthy();
  });

  it('rédige un message codé avec son décalage et affiche le rébus en grand', async () => {
    m.majEnigme.mockResolvedValue(undefined);
    render(<FormulaireEnigme enigme={null} onEnregistre={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Message codé/ }));
    fireEvent.click(screen.getByRole('button', { name: /Proposer un modèle/ }));
    fireEvent.change(screen.getByLabelText(/Décalage/), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon énigme' }));
    await waitFor(() => expect(m.majEnigme).toHaveBeenCalledWith(expect.objectContaining({ type: 'cesar', decalage: 5 })));
    fireEvent.click(screen.getByRole('button', { name: /Rébus emoji/ }));
    expect(screen.getByLabelText(/Le rébus/).className).toContain('text-2xl');
    cleanup();
    render(<ResoudreEnigme enigme={{ ...enigmeBase, type: 'rebus', question: '🎅🌙' }} onResolue={vi.fn()} />);
    expect(screen.getByText('🎅🌙').className).toContain('text-4xl');
    cleanup();
    render(<ResoudreEnigme enigme={{ ...enigmeBase, type: 'mot-mystere', code: 'S _ _ _ N' }} onResolue={vi.fn()} />);
    expect(screen.getByLabelText('Mot mystère : S blanc blanc blanc N')).toBeTruthy();
  });

  it('révèle le destinataire seulement une fois l’énigme résolue', () => {
    render(<Destinataire destinataire={{ verrouille: true }} />);
    expect(screen.getByText(/Il se cache encore/)).toBeTruthy();
    cleanup();
    render(<Destinataire destinataire={{ verrouille: false, prenom: 'Bob', interets: ['Lecture', 'Voyage'] }} />);
    expect(screen.getByText('Bob')).toBeTruthy();
    expect(screen.getByText('Ses envies : Lecture, Voyage.')).toBeTruthy();
    cleanup();
    render(<Destinataire destinataire={{ verrouille: false, prenom: 'Bob', interets: [] }} />);
    expect(screen.getByText(/laisse parler ton imagination/)).toBeTruthy();
  });
});
