import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUREE_LIVRAISON_S } from './livraison';
import LivraisonExpress, { PAS_MS } from './LivraisonExpress';

describe('<LivraisonExpress />', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('se joue à la souris et au clavier, puis propose de repartir', () => {
    const onFermer = vi.fn();
    render(<LivraisonExpress onFermer={onFermer} alea={() => 0.5} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la tournée' }));
    expect(screen.getByText(/⏱ 30 s/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lâcher un cadeau' }));
    fireEvent.keyDown(window, { key: ' ' });
    act(() => vi.advanceTimersByTime(PAS_MS * 20));
    expect(screen.getByText(/Raté… ❄️|Livré ! 🎉/)).toBeTruthy();
    act(() => vi.advanceTimersByTime(DUREE_LIVRAISON_S * 1000));
    expect(screen.getByText(/livré/)).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByText(/⏱ 30 s/)).toBeTruthy();
    fireEvent.keyDown(window, { key: 'x' });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onFermer).toHaveBeenCalledTimes(2);
  });
});
