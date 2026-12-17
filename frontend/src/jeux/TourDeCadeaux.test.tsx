import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TourDeCadeaux from './TourDeCadeaux';

const dessiner = vi.fn();
const liberer = vi.fn();
const creerScene = vi.fn(() => ({ dessiner, liberer }));
vi.mock('./tourScene', () => ({ creerScene: (...args: unknown[]) => creerScene(...(args as [])) }));

describe('<TourDeCadeaux />', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('pose des paquets jusqu’à la chute, puis rejoue', async () => {
    const images: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => images.push(f));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const onFermer = vi.fn();
    const { unmount } = render(<TourDeCadeaux onFermer={onFermer} />);
    await waitFor(() => expect(creerScene).toHaveBeenCalled());
    act(() => images.shift()?.(performance.now() + 16));
    expect(dessiner).toHaveBeenCalled();
    // Le paquet part du bord : le poser tout de suite le fait tomber à côté
    fireEvent.click(screen.getByRole('button', { name: 'Poser le paquet' }));
    expect(screen.getByText(/0 étage !/)).toBeTruthy();
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.getByText('🎁 Étages : 0')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Poser le paquet' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'a' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onFermer).toHaveBeenCalled();
    unmount();
    expect(liberer).toHaveBeenCalled();
  });

  it('prévient si la 3D ne se charge pas', async () => {
    creerScene.mockImplementationOnce(() => {
      throw new Error('pas de WebGL');
    });
    render(<TourDeCadeaux onFermer={vi.fn()} />);
    expect(await screen.findByText(/3D n’est pas disponible/)).toBeTruthy();
  });
});
