import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Toasts, { DUREE_TOAST_MS } from './Toasts';

describe('<Toasts />', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('affiche les notifications, se ferme au clic ou tout seul', () => {
    vi.useFakeTimers();
    const onFermer = vi.fn();
    render(<Toasts toasts={[{ id: 1, texte: 'Tirage effectué' }]} onFermer={onFermer} />);
    expect(screen.getByRole('status').textContent).toContain('Tirage effectué');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la notification' }));
    expect(onFermer).toHaveBeenCalledWith(1);
    act(() => vi.advanceTimersByTime(DUREE_TOAST_MS));
    expect(onFermer).toHaveBeenCalledTimes(2);
    cleanup();
    render(<Toasts toasts={[]} onFermer={onFermer} />);
    act(() => vi.advanceTimersByTime(DUREE_TOAST_MS));
    expect(onFermer).toHaveBeenCalledTimes(2);
  });
});
