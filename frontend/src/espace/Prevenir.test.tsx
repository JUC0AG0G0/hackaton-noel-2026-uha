import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import Prevenir from './Prevenir';

vi.mock('../api', async (original) => {
  const reel = await original<typeof import('../api')>();
  return { ...reel, api: { majContact: vi.fn() } };
});
const m = vi.mocked(api);

describe('<Prevenir />', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('enregistre l’e-mail, puis permet de l’effacer', async () => {
    m.majContact.mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Adresse e-mail invalide'));
    const onEnregistre = vi.fn();
    render(<Prevenir email={null} onEnregistre={onEnregistre} />);
    expect(screen.getByText(/facultatif/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Mon e-mail/), { target: { value: ' bob@x.fr ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect((await screen.findByRole('status')).textContent).toMatch(/lien personnel/);
    expect(m.majContact).toHaveBeenCalledWith('bob@x.fr');
    fireEvent.change(screen.getByLabelText(/Mon e-mail/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(m.majContact).toHaveBeenLastCalledWith(null));
    expect((await screen.findByRole('status')).textContent).toMatch(/Plus d’e-mails/);
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Adresse e-mail invalide');
    expect(onEnregistre).toHaveBeenCalledTimes(2);
  });

  it('montre l’e-mail déjà enregistré', () => {
    render(<Prevenir email="bob@x.fr" onEnregistre={vi.fn()} />);
    expect((screen.getByLabelText(/Mon e-mail/) as HTMLInputElement).value).toBe('bob@x.fr');
    expect(screen.getByText(/✅/)).toBeTruthy();
  });
});
