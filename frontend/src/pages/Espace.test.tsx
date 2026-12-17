import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ErreurApi } from '../api';
import { enregistrerJeton, lireJeton } from '../session';
import { unEtat, unMoi } from '../test/donnees';
import Espace, { prochaineEtape } from './Espace';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { moi: vi.fn(), etat: vi.fn(), cadeaux: vi.fn() } };
});
const m = vi.mocked(api);

function afficher() {
  render(
    <MemoryRouter>
      <Espace />
    </MemoryRouter>,
  );
}

describe('<Espace />', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    m.etat.mockResolvedValue(unEtat());
    m.cadeaux.mockResolvedValue({ ouvertureLe: '2999-12-24T23:00:00.000Z', envoye: null, recu: null });
  });
  afterEach(cleanup);

  it('demande le lien personnel quand aucun jeton n’est connu', () => {
    afficher();
    expect(screen.getByRole('alert').textContent).toMatch(/lien personnel/);
    expect(m.moi).not.toHaveBeenCalled();
  });

  it('oublie un lien expiré', async () => {
    enregistrerJeton('vieux');
    m.moi.mockRejectedValue(new ErreurApi('Lien invalide', 401));
    afficher();
    expect(screen.getByRole('status').textContent).toMatch(/lutins/);
    expect((await screen.findByRole('alert')).textContent).toMatch(/plus valide/);
    expect(lireJeton()).toBeNull();
  });

  it('affiche une panne du serveur', async () => {
    enregistrerJeton('j');
    m.moi.mockRejectedValueOnce(new Error('Le serveur ne répond pas'));
    afficher();
    expect((await screen.findByRole('alert')).textContent).toBe('Le serveur ne répond pas');
    cleanup();
    m.moi.mockRejectedValueOnce('bizarre');
    afficher();
    expect((await screen.findByRole('alert')).textContent).toBe('Erreur inconnue');
  });

  it('montre la préparation et le panneau admin avant le tirage, puis permet de quitter', async () => {
    enregistrerJeton('j');
    m.moi.mockResolvedValue(unMoi());
    afficher();
    expect(await screen.findByRole('heading', { level: 1, name: 'Bonjour Jules !' })).toBeTruthy();
    expect(screen.getByText(/Plus que \d+ jours/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Espace administrateur/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Mon énigme de père Noël' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Mes préférences/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Quitter mon espace' }));
    expect(screen.getByRole('alert').textContent).toMatch(/quitté/);
    expect(lireJeton()).toBeNull();
  });

  it('montre l’énigme à résoudre à l’ouverture, et le destinataire', async () => {
    enregistrerJeton('j');
    const aujourdhui = new Date();
    const jour = `${aujourdhui.getFullYear()}-${String(aujourdhui.getMonth() + 1).padStart(2, '0')}-${String(aujourdhui.getDate()).padStart(2, '0')}`;
    m.moi.mockResolvedValue(
      unMoi({
        membre: { ...unMoi().membre, estAdmin: false },
        famille: { ...unMoi().famille, statut: 'tiree', ouvertureLe: `${jour}T12:00:00` },
        enigmeAResoudre: { type: 'devinette', scenario: 'S', question: 'Qui ?', choix: null, lettres: null, code: null, indice: null, tentatives: 0, resolue: false },
        destinataire: { prenom: 'Bob', interets: [] },
      }),
    );
    afficher();
    expect(await screen.findByRole('heading', { name: /L’énigme de ton père Noël/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Mon destinataire/ })).toBeTruthy();
    expect(screen.getByText(/C'est aujourd'hui/)).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Espace administrateur/ })).toBeNull();
    expect(screen.getByText(/Résous l’énigme de ton père Noël pour ouvrir ton cadeau/, { selector: '.etape' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Cadeau dématérialisé/ })).toBeTruthy();
  });

  it('se met à jour tout seul et notifie le tirage', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      enregistrerJeton('j');
      const avant = unMoi({ membre: { ...unMoi().membre, estAdmin: false } });
      m.moi
        .mockResolvedValueOnce(avant)
        .mockResolvedValue({ ...avant, famille: { ...avant.famille, statut: 'tiree' }, destinataire: { prenom: 'Bob', interets: [] } });
      afficher();
      expect(await screen.findByRole('heading', { name: 'Mon énigme de père Noël' })).toBeTruthy();
      await vi.advanceTimersByTimeAsync(8000);
      expect(await screen.findByText(/Le tirage a eu lieu : tu es le père Noël de Bob/)).toBeTruthy();
      expect(screen.getByRole('heading', { name: /Mon destinataire/ })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('dit quoi faire à chaque étape', () => {
    const base = unMoi();
    expect(prochaineEtape({ ...base, membre: { ...base.membre, enigme: null } })).toMatch(/Écris ton énigme/);
    expect(prochaineEtape({ ...base, membre: { ...base.membre, enigme: { type: 'devinette', scenario: 's', question: 'q', choix: null, lettres: null, code: null, indice: null } } })).toMatch(/prête/);
    const tiree = { ...base, famille: { ...base.famille, statut: 'tiree' as const } };
    expect(prochaineEtape({ ...tiree, destinataire: null })).toMatch(/patience/);
    expect(prochaineEtape({ ...tiree, destinataire: { prenom: 'Bob', interets: [] } })).toMatch(/Tu offres à Bob/);
    const enigme = { type: 'devinette' as const, scenario: 's', question: 'q', choix: null, lettres: null, code: null, indice: null, tentatives: 0, resolue: true };
    expect(prochaineEtape({ ...tiree, enigmeAResoudre: enigme })).toMatch(/va déballer/);
  });

  it('propose d’être prévenu par e-mail', async () => {
    enregistrerJeton('j');
    m.moi.mockResolvedValue(unMoi({ membre: { ...unMoi().membre, estAdmin: false, email: 'jules@x.fr' } }));
    afficher();
    expect(await screen.findByRole('heading', { name: /Me prévenir/ })).toBeTruthy();
    expect((screen.getByLabelText(/Mon e-mail/) as HTMLInputElement).value).toBe('jules@x.fr');
  });

  it('affiche l’heure d’ouverture des cadeaux du groupe', async () => {
    enregistrerJeton('j');
    m.moi.mockResolvedValue(unMoi({ membre: { ...unMoi().membre, estAdmin: false }, famille: { ...unMoi().famille, ouvertureLe: '2999-12-25T12:00:00.000Z' } }));
    afficher();
    expect(await screen.findByText(/Famille Test/)).toBeTruthy();
    // Midi UTC : le 25 décembre quel que soit le fuseau du poste (la CI est en UTC)
    expect(screen.getByText(/cadeaux ouverts le 25 décembre/)).toBeTruthy();
  });

  it('passe d’un groupe à l’autre, puis en oublie un', async () => {
    enregistrerJeton('j1');
    enregistrerJeton('j2');
    m.moi.mockImplementation(async () =>
      lireJeton() === 'j1'
        ? unMoi({ membre: { ...unMoi().membre, prenom: 'Jules', estAdmin: false }, famille: { ...unMoi().famille, nom: 'Famille' } })
        : unMoi({ membre: { ...unMoi().membre, prenom: 'Zoé', estAdmin: false }, famille: { ...unMoi().famille, nom: 'Bureau' } }),
    );
    afficher();
    expect(await screen.findByRole('heading', { level: 1, name: 'Bonjour Zoé !' })).toBeTruthy();
    const selecteur = screen.getByLabelText(/Mes groupes/) as HTMLSelectElement;
    expect([...selecteur.options].map((o) => o.text)).toEqual(['Groupe pas encore ouvert', 'Bureau · Zoé']);
    fireEvent.change(selecteur, { target: { value: 'j1' } });
    expect(await screen.findByRole('heading', { level: 1, name: 'Bonjour Jules !' })).toBeTruthy();
    expect(lireJeton()).toBe('j1');
    // Quitter ce groupe ramène au suivant
    fireEvent.click(screen.getByRole('button', { name: 'Quitter mon espace' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Bonjour Zoé !' })).toBeTruthy();
    expect(screen.queryByLabelText(/Mes groupes/)).toBeNull();
    m.moi.mockReset();
  });

  it('accorde « jour » au singulier', async () => {
    enregistrerJeton('j');
    const demain = new Date(Date.now() + 86_400_000);
    const jour = `${demain.getFullYear()}-${String(demain.getMonth() + 1).padStart(2, '0')}-${String(demain.getDate()).padStart(2, '0')}`;
    m.moi.mockResolvedValue(unMoi({ membre: { ...unMoi().membre, estAdmin: false }, famille: { ...unMoi().famille, ouvertureLe: `${jour}T12:00:00` } }));
    afficher();
    expect(await screen.findByText(/Plus que 1 jour !/)).toBeTruthy();
  });
});
