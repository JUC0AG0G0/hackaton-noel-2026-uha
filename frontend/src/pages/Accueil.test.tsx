import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Accueil, { VersAccueil } from './Accueil';

describe('<Accueil />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("affiche l'état de l'API quand elle répond", async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    render(<Accueil />);

    expect(screen.getByRole('heading', { level: 1, name: /hackathon de noël 2026/i })).toBeTruthy();
    expect((await screen.findByRole('status')).textContent).toContain('en ligne');
  });

  it("signale une API qui répond par une erreur", async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(<Accueil />);

    expect((await screen.findByRole('status')).textContent).toContain('ne répond pas');
  });

  it("signale une API injoignable", async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('réseau')));
    render(<Accueil />);

    expect((await screen.findByRole('status')).textContent).toContain('ne répond pas');
  });

  it('ignore la réponse si la page est quittée avant', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => undefined)));
    const { unmount } = render(<Accueil />);
    expect(screen.getByRole('status').textContent).toContain('Vérification');
    unmount();
  });

  it("VersAccueil renvoie vers '/'", () => {
    const memoire = createMemoryRouter(
      [
        { path: '/', element: <p>accueil</p> },
        { path: '*', element: <VersAccueil /> },
      ],
      { initialEntries: ['/inconnue'] },
    );
    render(<RouterProvider router={memoire} />);
    expect(memoire.state.location.pathname).toBe('/');
  });
});

