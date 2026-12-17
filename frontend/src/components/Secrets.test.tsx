import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signalerSecret } from '../secrets';
import Secrets, { DUREE_SURPRISE_MS, messageConsole, TITRE_ABSENT } from './Secrets';

function taperMot(mot: string, cible: Window | Element = window) {
  for (const touche of mot) fireEvent.keyDown(cible, { key: touche });
}

describe('<Secrets />', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
    document.body.className = '';
  });

  it('déclenche les surprises des mots secrets, puis les range', () => {
    render(<Secrets />);
    taperMot('hohoho');
    expect(screen.getByText('🦌🦌🦌🛷🎅')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Le traîneau pressé \(1\/9\)/);
    taperMot('neige');
    expect(screen.getAllByTestId('neige')).toHaveLength(1);
    taperMot('cadeau');
    expect(screen.getByTestId('pluie-cadeaux')).toBeTruthy();
    taperMot('lutin');
    expect(screen.getByText('🧝')).toBeTruthy();
    taperMot('disco');
    expect(document.body.classList.contains('mode-disco')).toBe(true);
    act(() => vi.advanceTimersByTime(DUREE_SURPRISE_MS));
    expect(screen.queryByText('🦌🦌🦌🛷🎅')).toBeNull();
    expect(document.body.classList.contains('mode-disco')).toBe(false);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ignore ce qu’on tape dans un champ', () => {
    render(
      <>
        <Secrets />
        <input aria-label="Champ" />
      </>,
    );
    taperMot('hohoho', screen.getByLabelText('Champ'));
    expect(screen.queryByText('🦌🦌🦌🛷🎅')).toBeNull();
  });

  it('fait disjoncter la guirlande après cinq clics rapides', () => {
    render(
      <>
        <Secrets />
        <div className="guirlande" data-testid="guirlande" />
      </>,
    );
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByTestId('guirlande'));
    fireEvent.click(document.body);
    expect(document.body.classList.contains('mode-panne')).toBe(false);
    fireEvent.click(screen.getByTestId('guirlande'));
    expect(document.body.classList.contains('mode-panne')).toBe(true);
  });

  it('réclame le visiteur quand il change d’onglet, et compte les secrets trouvés ailleurs', () => {
    render(<Secrets />);
    document.title = 'Lutin Codé';
    const cache = (valeur: boolean) => {
      Object.defineProperty(document, 'hidden', { value: valeur, configurable: true });
      fireEvent(document, new Event('visibilitychange'));
    };
    cache(true);
    expect(document.title).toBe(TITRE_ABSENT);
    cache(false);
    expect(document.title).toBe('Lutin Codé');
    expect(screen.getByRole('status').textContent).toMatch(/Les lutins qui s’ennuient/);
    cache(false);
    act(() => signalerSecret('papillote'));
    expect(screen.getByRole('status').textContent).toMatch(/papillote du père Noël \(2\/9\)/);
  });

  it('laisse un mot aux curieux dans la console', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    messageConsole();
    expect(info.mock.calls[0][0]).toContain('Un lutin t’observe');
  });
});
