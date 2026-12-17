import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from './router';

function afficher(chemin: string) {
  const memoire = createMemoryRouter(router.routes, { initialEntries: [chemin] });
  render(<RouterProvider router={memoire} />);
  return memoire;
}

describe('routes du site', () => {
  beforeEach(() => {
    // L'accueil interroge l'API, « À propos » l'API GitHub : on les neutralise.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    // jsdom ne sait pas défiler : on remplace scrollTo, appelé à chaque changement de page.
    vi.stubGlobal('scrollTo', vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ['/', /super secret santa/i],
    ['/espace', /mon espace/i],
    ['/a-propos', /à propos/i],
    ['/mentions-legales', /mentions légales/i],
    ['/confidentialite', /politique de confidentialité/i],
  ])('%s affiche son titre', async (chemin, titre) => {
    afficher(chemin);
    expect(await screen.findByRole('heading', { level: 1, name: titre })).toBeTruthy();
  });

  it('renvoie une page inconnue vers l’accueil', async () => {
    const memoire = afficher('/page-qui-nexiste-pas');
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/'));
  });

  it('ouvre chaque nouvelle page en haut, même si on avait défilé', async () => {
    const defiler = vi.mocked(window.scrollTo);
    const memoire = afficher('/a-propos');
    await screen.findByRole('heading', { level: 1, name: /à propos/i });
    defiler.mockClear();
    await act(() => memoire.navigate('/mentions-legales'));
    await screen.findByRole('heading', { level: 1, name: /mentions légales/i });
    expect(defiler).toHaveBeenCalledWith(0, 0);
  });
});
