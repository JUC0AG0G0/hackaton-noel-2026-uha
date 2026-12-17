import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lireJeton } from '../session';
import Accueil, { aujourdhuiLocal, VersAccueil } from './Accueil';
import Rejoindre from './Rejoindre';

function afficher(chemin = '/') {
  const memoire = createMemoryRouter(
    [
      { path: '/', element: <Accueil /> },
      { path: '/espace', element: <p>espace</p> },
      { path: '/rejoindre/:jeton', element: <Rejoindre /> },
      { path: '*', element: <VersAccueil /> },
    ],
    { initialEntries: [chemin] },
  );
  render(<RouterProvider router={memoire} />);
  return memoire;
}

function remplir() {
  fireEvent.change(screen.getByLabelText('Nom du groupe'), { target: { value: 'Famille Test' } });
  fireEvent.change(screen.getByLabelText(/Date de la fête/), { target: { value: '2999-12-24' } });
  fireEvent.change(screen.getByLabelText(/Ton prénom/), { target: { value: 'Jules' } });
  fireEvent.click(screen.getByRole('button', { name: /Créer le groupe/ }));
}

describe('<Accueil />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('crée une famille, mémorise le jeton et ouvre l’espace', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201, json: () => Promise.resolve({ jeton: 'jt', familleId: 'f' }) });
    vi.stubGlobal('fetch', fetchMock);
    const memoire = afficher();
    expect(screen.getByRole('heading', { level: 1, name: 'Super Secret Santa' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Retourner dans mon espace' })).toBeNull();
    remplir();
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/espace'));
    expect(lireJeton()).toBe('jt');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      nom: 'Famille Test',
      categorie: 'famille',
      evenement: 'Réveillon de Noël',
      dateEvenement: '2999-12-24',
      prenom: 'Jules',
    });
  });

  it('crée un groupe de collègues sans date', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201, json: () => Promise.resolve({ jeton: 'jt', familleId: 'f' }) });
    vi.stubGlobal('fetch', fetchMock);
    const memoire = afficher();
    fireEvent.click(screen.getByRole('button', { name: /Travail/ }));
    fireEvent.change(screen.getByLabelText('Nom du groupe'), { target: { value: 'Les collègues' } });
    fireEvent.change(screen.getByLabelText(/Ton prénom/), { target: { value: 'Zoé' } });
    fireEvent.click(screen.getByRole('button', { name: /Créer le groupe/ }));
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/espace'));
    const corps = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(corps).toMatchObject({ categorie: 'travail', nom: 'Les collègues' });
    expect(corps.dateEvenement).toBeUndefined();
  });

  it('affiche l’erreur du serveur', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 400, json: () => Promise.resolve({ message: "La date de l'événement est déjà passée" }) }));
    afficher();
    remplir();
    expect((await screen.findByRole('alert')).textContent).toBe("La date de l'événement est déjà passée");
  });

  it('propose de revenir à son espace quand un jeton est connu, via le lien d’invitation', async () => {
    const memoire = afficher('/rejoindre/invit');
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/espace'));
    cleanup();
    afficher('/');
    expect(screen.getByRole('link', { name: 'Retourner dans mon espace' }).getAttribute('href')).toBe('/espace');
  });

  it('renvoie une page inconnue vers l’accueil et calcule la date du jour locale', async () => {
    const memoire = afficher('/nulle-part');
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/'));
    expect(aujourdhuiLocal(new Date(2026, 11, 24, 23, 30))).toBe('2026-12-24');
  });
});
