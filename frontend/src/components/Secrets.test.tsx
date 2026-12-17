import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signalerSecret } from '../secrets';
import Secrets, { CADEAUX_PAR_NIVEAU, DUREE_SURPRISE_MS, messageConsole, NIVEAU_MAX, TITRE_ABSENT } from './Secrets';

const arreter = vi.fn();
let finMorceau: (() => void) | undefined;
let lecture: () => Promise<void> = () => Promise.resolve();
class FauxAudio {
  volume = 0;
  currentTime = 12;
  constructor(public src: string) {}
  play = () => lecture();
  pause = arreter;
  addEventListener = (_: string, f: () => void) => {
    finMorceau = f;
  };
}
vi.stubGlobal('Audio', FauxAudio);
vi.mock('../jeux/TourDeCadeaux', () => ({ default: ({ onFermer }: { onFermer: () => void }) => <button onClick={onFermer}>Tour 3D</button> }));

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
    arreter.mockClear();
  });

  it('rend neige, cadeaux et disco infinis, et de pire en pire', () => {
    render(<Secrets />);
    taperMot('neige');
    expect(screen.getByRole('status').textContent).toMatch(/La tempête de neige \(1\/12\)/);
    const flocons = screen.getByTestId('neige').children.length;
    taperMot('neige');
    expect(screen.getByTestId('neige').children.length).toBe(flocons * 2);
    taperMot('cadeau');
    taperMot('cadeau');
    expect(screen.getByTestId('pluie-cadeaux').children).toHaveLength(CADEAUX_PAR_NIVEAU * 2);
    taperMot('disco');
    expect(document.body.classList.contains('mode-disco')).toBe(true);
    expect(document.body.classList.contains('mode-disco-fou')).toBe(false);
    for (let i = 0; i < NIVEAU_MAX + 2; i++) taperMot('disco');
    expect(document.body.classList.contains('mode-disco-fou')).toBe(true);
    expect(document.body.style.getPropertyValue('--disco-duree')).toBe(`${1.2 / NIVEAU_MAX}s`);
    act(() => vi.advanceTimersByTime(DUREE_SURPRISE_MS * 10));
    // Toujours là : c'est infini
    expect(screen.getByTestId('neige')).toBeTruthy();
    expect(screen.getByTestId('pluie-cadeaux')).toBeTruthy();
    expect(document.body.classList.contains('mode-disco')).toBe(true);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ouvre le jeu du traîneau en attrapant le père Noël, et le jeu 3D en attrapant le lutin', async () => {
    vi.useRealTimers(); // le chargement différé du jeu 3D a besoin des vrais minuteurs
    render(<Secrets />);
    taperMot('hohoho');
    fireEvent.click(screen.getByRole('button', { name: 'Attraper le père Noël' }));
    expect(screen.getByRole('dialog', { name: 'Livraison express' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    taperMot('lutin');
    fireEvent.click(screen.getByRole('button', { name: 'Attraper le lutin' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Tour 3D' }));
    expect(screen.queryByRole('button', { name: 'Tour 3D' })).toBeNull();
  });

  it('lance le mode fête avec « musique », puis coupe le son', () => {
    render(<Secrets />);
    taperMot('musique');
    expect(screen.getByTestId('fete')).toBeTruthy();
    expect(document.body.classList.contains('mode-fete')).toBe(true);
    taperMot('musique'); // pas de deuxième musique par-dessus
    fireEvent.click(screen.getByRole('button', { name: /Couper la musique/ }));
    expect(arreter).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('fete')).toBeNull();
    expect(document.body.classList.contains('mode-fete')).toBe(false);
    // Le morceau se termine tout seul
    taperMot('musique');
    act(() => finMorceau?.());
    expect(screen.queryByTestId('fete')).toBeNull();
  });

  it('sort du mode fête si le fichier ne se lit pas', async () => {
    lecture = () => Promise.reject(new Error('introuvable'));
    render(<Secrets />);
    taperMot('musique');
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByTestId('fete')).toBeNull();
    lecture = () => Promise.resolve();
  });

  it('ignore ce qu’on tape dans un champ', () => {
    render(
      <>
        <Secrets />
        <input aria-label="Champ" />
      </>,
    );
    taperMot('neige', screen.getByLabelText('Champ'));
    expect(screen.queryByTestId('neige')).toBeNull();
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
    act(() => vi.advanceTimersByTime(DUREE_SURPRISE_MS));
    expect(document.body.classList.contains('mode-panne')).toBe(false);
  });

  it('réclame le visiteur quand il change d’onglet, et compte les secrets trouvés ailleurs', () => {
    const { unmount } = render(<Secrets />);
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
    expect(screen.getByRole('status').textContent).toMatch(/papillote du père Noël \(2\/12\)/);
    taperMot('musique');
    unmount();
    expect(arreter).toHaveBeenCalled();
  });

  it('laisse un mot aux curieux dans la console', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    messageConsole();
    expect(info.mock.calls[0][0]).toContain('Un lutin t’observe');
  });
});
