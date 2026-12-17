import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { lireJeton } from '../session';
import Deballage from './Deballage';
import Rejoindre from './Rejoindre';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { cadeaux: vi.fn(), ouvrirCadeau: vi.fn(), fichierCadeau: vi.fn() } };
});
const m = vi.mocked(api);
const pret = { ouvertureLe: '2000-01-01T00:00:00.000Z', envoye: null, recu: { disponible: true, ouvert: false } };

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
    m.cadeaux.mockResolvedValueOnce({ ...pret, ouvertureLe: '2999-12-24T23:00:00.000Z', recu: { disponible: false, ouvert: false } });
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
