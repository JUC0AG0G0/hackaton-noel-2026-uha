import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, type VueCadeaux } from '../api';
import CompteARebours, { resteJusqua } from '../components/CompteARebours';
import CarteCadeau from './CarteCadeau';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { deposerCadeau: vi.fn(), retirerCadeau: vi.fn() } };
});
const m = vi.mocked(api);
const vide: VueCadeaux = { ouvertureLe: '2999-12-24T23:00:00.000Z', envoye: null, recu: null };

function afficher(cadeaux: VueCadeaux, destinataire: string | null = 'Bob', onChangement = vi.fn()) {
  render(
    <MemoryRouter>
      <CarteCadeau cadeaux={cadeaux} destinataire={destinataire} onChangement={onChangement} />
    </MemoryRouter>,
  );
  return onChangement;
}

describe('compte à rebours', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('découpe le temps restant et s’arrête à zéro', () => {
    const maintenant = new Date('2026-12-17T10:00:00Z');
    expect(resteJusqua(new Date('2026-12-18T11:02:03Z'), maintenant)).toEqual({ jours: 1, heures: 1, minutes: 2, secondes: 3, fini: false });
    expect(resteJusqua(new Date('2020-01-01'), maintenant).fini).toBe(true);
  });

  it('se rafraîchit chaque seconde et annonce l’heure du déballage', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T22:59:58Z'));
    render(<CompteARebours cible="2026-12-24T23:00:00.000Z" />);
    expect(screen.getByRole('heading', { name: /Ouverture des cadeaux dans/ })).toBeTruthy();
    expect(screen.getByText('02')).toBeTruthy();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('status').textContent).toMatch(/C’est l’heure/);
  });
});

describe('<CarteCadeau />', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('garde le cadeau fermé tant que l’énigme n’est pas résolue', () => {
    afficher({ ...vide, recu: { disponible: true, ouvert: false, enigmeResolue: false } }, null);
    expect(screen.getByText(/Résous l’énigme de ton père Noël pour l’ouvrir/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Déballer/ })).toBeNull();
  });

  it('attend le tirage avant de proposer un cadeau', () => {
    afficher(vide, null);
    expect(screen.getByText(/pas encore attribué/)).toBeTruthy();
  });

  it('dépose un lien avec un petit mot, puis signale une erreur', async () => {
    m.deposerCadeau.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Donne un lien qui commence par https://'));
    const onChangement = afficher(vide);
    fireEvent.change(screen.getByLabelText(/Le lien/), { target: { value: 'https://playlist.test' } });
    fireEvent.change(screen.getByLabelText(/Un petit mot/), { target: { value: 'Joyeux Noël' } });
    fireEvent.click(screen.getByRole('button', { name: /Emballer et déposer/ }));
    expect((await screen.findByRole('status')).textContent).toMatch(/déposé sous le sapin/);
    expect(m.deposerCadeau).toHaveBeenCalledWith({ lien: 'https://playlist.test', message: 'Joyeux Noël' });
    expect(onChangement).toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Le lien/), { target: { value: 'https://x.test' } });
    fireEvent.click(screen.getByRole('button', { name: /Emballer et déposer/ }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/https/);
  });

  it('envoie une image ou une vidéo', async () => {
    m.deposerCadeau.mockResolvedValue(undefined);
    afficher(vide);
    fireEvent.click(screen.getByRole('button', { name: /Une image ou vidéo/ }));
    const fichier = new File(['x'], 'chat.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText(/Image ou vidéo/), { target: { files: [fichier] } });
    // jsdom ne voit pas le fichier simulé pour la validation « required » : on soumet le formulaire directement
    fireEvent.submit(screen.getByRole('button', { name: /Emballer et déposer/ }).closest('form')!);
    await waitFor(() => expect(m.deposerCadeau).toHaveBeenCalledWith({ fichier, message: '' }));
    fireEvent.change(screen.getByLabelText(/Image ou vidéo/), { target: { files: [] } });
    fireEvent.submit(screen.getByRole('button', { name: /Emballer et déposer/ }).closest('form')!);
    await waitFor(() => expect(m.deposerCadeau).toHaveBeenLastCalledWith({ fichier: undefined, message: '' }));
  });

  it('montre le cadeau envoyé, permet de le reprendre, et rien à changer une fois déballé', async () => {
    m.retirerCadeau.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Aucun cadeau déposé'));
    afficher({ ...vide, envoye: { type: 'image', message: 'Bisous', nom: 'chat.png', ouvert: false } });
    expect(screen.getByText(/une image/).textContent).toContain('(chat.png)');
    expect(screen.getByText('« Bisous »')).toBeTruthy();
    expect(screen.getByText('Remplacer par')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre le cadeau' }));
    expect((await screen.findByRole('status')).textContent).toBe('Cadeau repris.');
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre le cadeau' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Aucun cadeau déposé');
    cleanup();
    afficher({ ...vide, envoye: { type: 'lien', message: '', nom: 'https://x.fr', ouvert: true } });
    expect(screen.getByText(/Il a été déballé/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Emballer/ })).toBeNull();
  });

  it('annonce le cadeau reçu, fermé puis prêt à déballer', () => {
    afficher({ ...vide, recu: { disponible: false, ouvert: false, enigmeResolue: true } }, null);
    expect(screen.getByText(/Interdit de secouer/)).toBeTruthy();
    cleanup();
    afficher({ ...vide, recu: { disponible: true, ouvert: false, enigmeResolue: true } }, null);
    expect(screen.getByRole('link', { name: 'Déballer mon cadeau' }).getAttribute('href')).toBe('/deballage');
    cleanup();
    afficher({ ...vide, recu: { disponible: true, ouvert: true, enigmeResolue: true } }, null);
    expect(screen.getByRole('link', { name: 'Revoir mon cadeau' })).toBeTruthy();
  });
});
