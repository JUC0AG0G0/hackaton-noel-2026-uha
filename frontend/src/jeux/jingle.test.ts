import { afterEach, describe, expect, it, vi } from 'vitest';
import { DUREE_JINGLE_S, jouerJingle } from './jingle';

function fauxContexte() {
  const noeud = () => ({ connect: vi.fn(), gain: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() } });
  const oscillateurs: unknown[] = [];
  class Faux {
    currentTime = 0;
    destination = {};
    resume = vi.fn().mockResolvedValue(undefined);
    close = vi.fn().mockResolvedValue(undefined);
    createGain = noeud;
    createAnalyser = () => ({ connect: vi.fn(), fftSize: 0 });
    createOscillator = () => {
      const o = { type: '', frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
      oscillateurs.push(o);
      return o;
    };
  }
  return { Faux: Faux as unknown as typeof AudioContext, oscillateurs };
}

describe('le jingle', () => {
  afterEach(() => vi.useRealTimers());

  it('ne fait rien sans Web Audio', () => {
    expect(jouerJingle(undefined)).toBeNull();
  });

  it('joue la mélodie, la basse et les grelots, puis s’arrête tout seul', () => {
    vi.useFakeTimers();
    const { Faux, oscillateurs } = fauxContexte();
    const fin = vi.fn();
    const jingle = jouerJingle(Faux, fin);
    expect(jingle).not.toBeNull();
    expect(oscillateurs.length).toBeGreaterThan(100);
    vi.advanceTimersByTime((DUREE_JINGLE_S + 1) * 1000);
    expect(fin).toHaveBeenCalledTimes(1);
    jingle!.arreter();
    expect(fin).toHaveBeenCalledTimes(1);
  });
});
