import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import * as push from '../push';
import Prevenir from './Prevenir';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { majContact: vi.fn() } };
});
vi.mock('../push', () => ({ etatPush: vi.fn(), activerPush: vi.fn(), desactiverPush: vi.fn() }));
const m = vi.mocked(api);
const p = vi.mocked(push);

describe('<Prevenir />', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('enregistre l’e-mail, puis permet de l’effacer', async () => {
    p.etatPush.mockResolvedValue('indisponible');
    m.majContact.mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Adresse e-mail invalide'));
    const onEnregistre = vi.fn();
    render(<Prevenir email={null} onEnregistre={onEnregistre} />);
    expect(await screen.findByText(/Sur iPhone/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Mon e-mail/), { target: { value: ' bob@x.fr ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon e-mail' }));
    expect((await screen.findByRole('status')).textContent).toMatch(/lien personnel/);
    expect(m.majContact).toHaveBeenCalledWith('bob@x.fr');
    fireEvent.change(screen.getByLabelText(/Mon e-mail/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon e-mail' }));
    await waitFor(() => expect(m.majContact).toHaveBeenLastCalledWith(null));
    expect((await screen.findByRole('status')).textContent).toMatch(/Plus d’e-mails/);
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mon e-mail' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Adresse e-mail invalide');
    expect(onEnregistre).toHaveBeenCalledTimes(2);
  });

  it('active puis coupe les notifications de cet appareil', async () => {
    p.etatPush.mockResolvedValue('desactive');
    p.activerPush.mockResolvedValue('active');
    p.desactiverPush.mockResolvedValue('desactive');
    render(<Prevenir email="bob@x.fr" onEnregistre={vi.fn()} />);
    expect((screen.getByLabelText(/Mon e-mail/) as HTMLInputElement).value).toBe('bob@x.fr');
    fireEvent.click(await screen.findByRole('button', { name: /Activer les notifications/ }));
    expect(await screen.findByText(/Cet appareil reçoit/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Couper les notifications/ }));
    expect(await screen.findByRole('button', { name: /Activer les notifications/ })).toBeTruthy();
  });

  it('explique un refus et une erreur d’abonnement', async () => {
    p.etatPush.mockResolvedValueOnce('desactive');
    p.activerPush.mockRejectedValueOnce(new Error('Service de notification inconnu'));
    render(<Prevenir email={null} onEnregistre={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: /Activer les notifications/ }));
    expect((await screen.findByRole('alert')).textContent).toBe('Service de notification inconnu');
    cleanup();
    p.etatPush.mockResolvedValueOnce('refuse');
    render(<Prevenir email={null} onEnregistre={vi.fn()} />);
    expect(await screen.findByText(/bloquées/)).toBeTruthy();
    cleanup();
    p.etatPush.mockRejectedValueOnce(new Error('x'));
    render(<Prevenir email={null} onEnregistre={vi.fn()} />);
    expect(await screen.findByText(/Sur iPhone/)).toBeTruthy();
  });
});
