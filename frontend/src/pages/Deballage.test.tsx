import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { lireJeton } from '../session';
import Deballage from './Deballage';
import Rejoindre from './Rejoindre';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { cadeaux: vi.fn(), ouvrirCadeau: vi.fn(), fichierCadeau: vi.fn(), moi: vi.fn(), repondre: vi.fn() } };
});
const m = vi.mocked(api);
const pret = { ouvertureLe: '2000-01-01T00:00:00.000Z', envoye: null, recu: { disponible: true, ouvert: false, enigmeResolue: true } };

function afficher() {
  render(
    <MemoryRouter>
      <Deballage />
    </MemoryRouter>,
  );
}

describe('<Deballage />', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:cadeau');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(cleanup);

  it('fait résoudre l’énigme du père Noël avant de laisser déballer', async () => {
    const enigme = { type: 'devinette' as const, scenario: 'Il fait froid', question: 'Qui vit au pôle ?', choix: null, lettres: null, code: null, indice: null, tentatives: 0, resolue: false };
    m.cadeaux.mockResolvedValueOnce({ ...pret, recu: { ...pret.recu, enigmeResolue: false } }).mockResolvedValue(pret);
    m.moi.mockResolvedValueOnce({ enigmeAResoudre: enigme } as never);
    m.repondre.mockResolvedValue({ correct: true, tentatives: 0, indice: null });
    afficher();
    expect(await screen.findByText('Qui vit au pôle ?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /déballer le cadeau/ })).toBeNull();
    fireEvent.change(screen.getByLabelText('Ta réponse'), { target: { value: 'Le père Noël' } });
    fireEvent.click(screen.getByRole('button', { name: 'Proposer' }));
    expect(await screen.findByRole('button', { name: /déballer le cadeau/ })).toBeTruthy();
    expect(m.repondre).toHaveBeenCalledWith('Le père Noël');
  });

  it('reste sur le paquet fermé si l’énigme ne se charge pas', async () => {
    m.cadeaux.mockResolvedValue({ ...pret, recu: { ...pret.recu, enigmeResolue: false } });
    m.moi.mockRejectedValueOnce(new Error('réseau'));
    afficher();
    await waitFor(() => expect(m.moi).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /déballer le cadeau/ })).toBeNull();
  });

  it('déballe une image, sans dire qui l’a offerte', async () => {
    m.cadeaux.mockResolvedValue(pret);
    m.ouvrirCadeau.mockResolvedValue({ type: 'image', message: 'Pour toi', lien: null, typeMime: 'image/png' });
    m.fichierCadeau.mockResolvedValue(new Blob(['x']));
    afficher();
    fireEvent.click(await screen.findByRole('button', { name: /déballer le cadeau/ }));
    expect(((await screen.findByAltText(/père Noël secret/)) as HTMLImageElement).src).toBe('blob:cadeau');
    expect(screen.getByText('« Pour toi »')).toBeTruthy();
    cleanup();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:cadeau');
  });

  it('déballe une vidéo et un lien', async () => {
    m.cadeaux.mockResolvedValue(pret);
    m.fichierCadeau.mockResolvedValue(new Blob(['x']));
    m.ouvrirCadeau.mockResolvedValueOnce({ type: 'video', message: '', lien: null, typeMime: 'video/mp4' });
    afficher();
    fireEvent.click(await screen.findByRole('button', { name: /déballer le cadeau/ }));
    await waitFor(() => expect(document.querySelector('video')?.getAttribute('src')).toBe('blob:cadeau'));
    cleanup();
    m.ouvrirCadeau.mockResolvedValueOnce({ type: 'lien', message: '', lien: 'https://cadeau.test', typeMime: null });
    afficher();
    fireEvent.click(await screen.findByRole('button', { name: /déballer le cadeau/ }));
    const lien = await screen.findByRole('link', { name: /Ouvrir mon cadeau/ });
    expect(lien.getAttribute('href')).toBe('https://cadeau.test');
    expect(lien.getAttribute('rel')).toContain('noopener');
    expect(m.fichierCadeau).toHaveBeenCalledTimes(1);
  });

  it('montre le compte à rebours, l’absence de cadeau et les erreurs', async () => {
    m.cadeaux.mockResolvedValueOnce({ ...pret, ouvertureLe: '2999-12-24T23:00:00.000Z', recu: { disponible: false, ouvert: false, enigmeResolue: true } });
    afficher();
    expect(await screen.findByRole('heading', { name: /Ton cadeau s’ouvre dans/ })).toBeTruthy();
    cleanup();
    m.cadeaux.mockResolvedValueOnce({ ...pret, recu: null });
    afficher();
    expect(await screen.findByText(/Pas encore de cadeau/)).toBeTruthy();
    cleanup();
    m.cadeaux.mockRejectedValueOnce(new Error('Lien personnel invalide'));
    afficher();
    expect((await screen.findByRole('alert')).textContent).toBe('Lien personnel invalide');
    cleanup();
    m.cadeaux.mockResolvedValueOnce(pret);
    m.ouvrirCadeau.mockRejectedValueOnce(new Error('Patience !'));
    afficher();
    fireEvent.click(await screen.findByRole('button', { name: /déballer le cadeau/ }));
    expect((await screen.findByRole('alert')).textContent).toBe('Patience !');
    expect(screen.getByText('Tire sur le ruban !')).toBeTruthy();
  });

  it('le lien des notifications de déballage mène directement au paquet', async () => {
    const memoire = createMemoryRouter(
      [
        { path: '/rejoindre/:jeton', element: <Rejoindre /> },
        { path: '/deballage', element: <p>paquet</p> },
      ],
      { initialEntries: ['/rejoindre/jt?vers=deballage'] },
    );
    render(<RouterProvider router={memoire} />);
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/deballage'));
    expect(lireJeton()).toBe('jt');
  });
});
