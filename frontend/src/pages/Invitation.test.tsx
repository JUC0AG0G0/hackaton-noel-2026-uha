import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { lireJeton } from '../session';
import Invitation from './Invitation';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { infosInvitation: vi.fn(), rejoindre: vi.fn() } };
});
const m = vi.mocked(api);
const infos = { nom: 'Famille Test', categorie: 'famille' as const, evenement: 'Réveillon', dateEvenement: '2999-12-24', ouverte: true };

function afficher() {
  const memoire = createMemoryRouter(
    [
      { path: '/invitation/:code', element: <Invitation /> },
      { path: '/espace', element: <p>espace</p> },
    ],
    { initialEntries: ['/invitation/abc'] },
  );
  render(<RouterProvider router={memoire} />);
  return memoire;
}

describe('<Invitation />', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it('inscrit la personne avec son prénom puis ouvre son espace', async () => {
    m.infosInvitation.mockResolvedValue(infos);
    m.rejoindre.mockResolvedValueOnce({ jeton: 'jd' });
    const memoire = afficher();
    expect(await screen.findByText('Famille Test')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Ton prénom'), { target: { value: 'Dan' } });
    fireEvent.click(screen.getByRole('button', { name: /Rejoindre le groupe/ }));
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/espace'));
    expect(m.infosInvitation).toHaveBeenCalledWith('abc');
    expect(m.rejoindre).toHaveBeenCalledWith('abc', 'Dan');
    expect(lireJeton()).toBe('jd');
  });

  it('affiche le refus du serveur (prénom déjà pris)', async () => {
    m.infosInvitation.mockResolvedValue(infos);
    m.rejoindre.mockRejectedValue(new Error('Quelqu’un s’appelle déjà « Dan »'));
    afficher();
    fireEvent.change(await screen.findByLabelText('Ton prénom'), { target: { value: 'Dan' } });
    fireEvent.click(screen.getByRole('button', { name: /Rejoindre le groupe/ }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/déjà/);
  });

  it('prévient quand les inscriptions sont fermées ou le lien inconnu', async () => {
    m.infosInvitation.mockResolvedValueOnce({ ...infos, dateEvenement: null, ouverte: false });
    afficher();
    expect((await screen.findByRole('alert')).textContent).toMatch(/inscriptions sont fermées/);
    expect(screen.queryByLabelText('Ton prénom')).toBeNull();
    cleanup();
    m.infosInvitation.mockRejectedValueOnce(new Error('Ce lien d’invitation n’existe pas'));
    afficher();
    expect((await screen.findByRole('alert')).textContent).toMatch(/n’existe pas/);
  });
});
