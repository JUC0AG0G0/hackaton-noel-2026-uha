import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiAdmin, ErreurApi, type FamilleAdmin } from '../api';
import Admin, { anSuivant } from './Admin';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, apiAdmin: { familles: vi.fn(), supprimer: vi.fn(), reconduire: vi.fn() } };
});
const m = vi.mocked(apiAdmin);

const famille = (modif: Partial<FamilleAdmin> = {}): FamilleAdmin => ({
  id: 'f1',
  nom: 'Famille Test',
  evenement: 'Réveillon',
  dateEvenement: null,
  ouvertureLe: '2999-12-24T23:00:00.000Z',
  statut: 'inscriptions',
  creeLe: '2026-12-17T08:00:00Z',
  membres: [
    { id: 'a', prenom: 'Ana', estAdmin: true, pret: true, aDecouvert: false },
    { id: 'b', prenom: 'Bob', estAdmin: false, pret: false, aDecouvert: true },
  ],
  ...modif,
});

function afficher() {
  render(
    <MemoryRouter>
      <Admin />
    </MemoryRouter>,
  );
}

function seConnecter(jeton = 'secret') {
  fireEvent.change(screen.getByLabelText('Jeton d’administration'), { target: { value: jeton } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrer' }));
}

describe('<Admin />', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('propose la même date l’an prochain', () => {
    expect(anSuivant('2026-12-20T17:00:00.000Z')).toBe('2027-12-20');
    expect(anSuivant('2026-12-24T23:00:00.000Z')).toBe('');
  });

  it('se connecte, affiche les familles et les statistiques, puis se déconnecte', async () => {
    m.familles.mockResolvedValue([famille(), famille({ id: 'f2', nom: 'Les Cousins', statut: 'tiree', ouvertureLe: '2000-01-01T00:00:00.000Z' })]);
    afficher();
    seConnecter();
    expect(await screen.findByRole('heading', { name: 'Famille Test' })).toBeTruthy();
    expect(m.familles).toHaveBeenCalledWith('secret');
    expect(screen.getByText('Tirages effectués').nextSibling?.textContent).toBe('1');
    expect(screen.getByText(/1 énigme résolue/)).toBeTruthy();
    expect(screen.getByText(/passé/)).toBeTruthy();
    expect(screen.getAllByText(/ouverture le/).length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }));
    fireEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(screen.getByLabelText('Jeton d’administration')).toBeTruthy();
  });

  it('reconduit une famille et affiche les nouveaux liens', async () => {
    m.familles.mockResolvedValue([famille()]);
    m.reconduire.mockResolvedValue({ familleId: 'f9', liens: [{ prenom: 'Ana', estAdmin: true, jeton: 'ja' }] });
    sessionStorage.setItem('super-secret-santa:admin', 'secret');
    afficher();
    const carte = (await screen.findByRole('heading', { name: 'Famille Test' })).closest('li')!;
    fireEvent.change(within(carte).getByLabelText(/Ouverture l’an prochain/), { target: { value: '3000-12-24' } });
    fireEvent.click(within(carte).getByRole('button', { name: /Reconduire/ }));
    const lien = (await screen.findByLabelText('Nouveau lien de Ana')) as HTMLInputElement;
    expect(lien.value).toBe(`${window.location.origin}/rejoindre/ja`);
    fireEvent.focus(lien);
    expect(m.reconduire).toHaveBeenCalledWith('secret', 'f1', '3000-12-24');
    fireEvent.change(within(carte).getByLabelText(/Ouverture l’an prochain/), { target: { value: '' } });
    fireEvent.click(within(carte).getByRole('button', { name: /Reconduire/ }));
    await vi.waitFor(() => expect(m.reconduire).toHaveBeenLastCalledWith('secret', 'f1', undefined));
    expect(screen.getByRole('status').textContent).toMatch(/reconduite/);
    fireEvent.click(screen.getByRole('button', { name: 'J’ai envoyé les liens' }));
    expect(screen.queryByLabelText('Nouveau lien de Ana')).toBeNull();
  });

  it('supprime après confirmation et affiche les erreurs', async () => {
    m.familles.mockResolvedValue([famille({ membres: [famille().membres[0]] })]);
    m.supprimer.mockRejectedValueOnce(new Error('Famille introuvable')).mockResolvedValueOnce(undefined);
    sessionStorage.setItem('super-secret-santa:admin', 'secret');
    afficher();
    await screen.findByRole('heading', { name: 'Famille Test' });
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(screen.getByRole('alertdialog', { name: 'Supprimer Famille Test' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(m.supprimer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, supprimer' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Famille introuvable');
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, supprimer' }));
    expect((await screen.findByRole('status')).textContent).toMatch(/supprimée/);
  });

  it('oublie un jeton refusé et signale l’absence de familles', async () => {
    m.familles.mockRejectedValueOnce(new ErreurApi('Jeton d’administration invalide', 401));
    afficher();
    seConnecter('faux');
    expect((await screen.findByRole('alert')).textContent).toBe('Jeton d’administration invalide');
    expect(sessionStorage.getItem('super-secret-santa:admin')).toBeNull();
    m.familles.mockRejectedValueOnce(new Error('Administration désactivée'));
    seConnecter();
    expect((await screen.findByRole('alert')).textContent).toBe('Administration désactivée');
    cleanup();
    m.familles.mockResolvedValue([]);
    afficher();
    expect(await screen.findByText('Aucun groupe pour le moment.')).toBeTruthy();
  });

  it('survit à un stockage de session indisponible', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    m.familles.mockResolvedValue([]);
    afficher();
    seConnecter();
    expect(await screen.findByText('Aucun groupe pour le moment.')).toBeTruthy();
  });
});
