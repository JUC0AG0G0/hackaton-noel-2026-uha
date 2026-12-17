import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Chapardeur, { DUREE_PASSAGE_MS, INTERVALLE_APPARITION_MS, PREMIERE_APPARITION_MS } from './Chapardeur';
import SauveCadeaux from './SauveCadeaux';
import { aleaCrypto, DUREE_CADEAU_MS, DUREE_PARTIE_S, nouveauCadeau, verdict } from './sauveCadeauxLogique';
import Neige, { PERE_NOEL_TOUS_LES } from './Neige';

const avancer = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const creature = () => screen.queryByRole('button', { name: /créature verte/ });

describe('Gobe-Cadeaux et mini-jeu', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('fait tomber quelques pères Noël et cadeaux parmi les flocons', () => {
    render(<Neige />);
    const motifs = [...screen.getByTestId('neige').querySelectorAll('.flocon-pere-noel')].map((e) => e.textContent);
    expect(motifs).toContain('🎅');
    expect(motifs).toContain('🎁');
    expect(PERE_NOEL_TOUS_LES).toBe(7);
  });

  it('passe de temps en temps, disparaît, puis ouvre le jeu au clic', () => {
    render(<Chapardeur />);
    expect(creature()).toBeNull();
    avancer(PREMIERE_APPARITION_MS);
    const premiere = creature()!.style.left;
    avancer(DUREE_PASSAGE_MS);
    expect(creature()).toBeNull();
    avancer(INTERVALLE_APPARITION_MS - PREMIERE_APPARITION_MS - DUREE_PASSAGE_MS);
    // Il ne tombe pas deux fois au même endroit
    expect(creature()!.style.left).not.toBe(premiere);
    fireEvent.click(creature()!);
    expect(screen.getByRole('dialog', { name: 'Sauve les cadeaux !' })).toBeTruthy();
    expect(screen.getByText(/Idée originale : Leila/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('se joue : cadeaux sauvés, cadeaux volés, verdict et rejouer', () => {
    let n = 0;
    const alea = () => ((n++ * 0.37) % 1);
    const onFermer = vi.fn();
    render(<SauveCadeaux onFermer={onFermer} alea={alea} />);
    fireEvent.click(screen.getByRole('button', { name: 'C’est parti !' }));
    fireEvent.click(screen.getByRole('button', { name: 'Attraper le cadeau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Attraper le cadeau' }));
    expect(screen.getByText('🎁 Sauvés : 2')).toBeTruthy();
    avancer(DUREE_CADEAU_MS);
    expect(screen.getByText('👜 Volés : 1')).toBeTruthy();
    for (let s = 0; s < DUREE_PARTIE_S; s++) avancer(1000);
    expect(screen.getByText(/cadeaux sauvés/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    expect(screen.getByText('🎁 Sauvés : 0')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'a' });
    expect(onFermer).toHaveBeenCalledTimes(1);
  });

  it('accorde le bilan au singulier', () => {
    render(<SauveCadeaux onFermer={vi.fn()} alea={() => 0.5} />);
    fireEvent.click(screen.getByRole('button', { name: 'C’est parti !' }));
    fireEvent.click(screen.getByRole('button', { name: 'Attraper le cadeau' }));
    for (let s = 0; s < DUREE_PARTIE_S; s++) avancer(1000);
    expect(screen.getByText(/1 cadeau sauvé, \d+ volés?/)).toBeTruthy();
  });

  it('place les cadeaux dans le cadre et juge la partie', () => {
    expect(nouveauCadeau(1, () => 0)).toEqual({ id: 1, x: 8, y: 10, emoji: '🎁' });
    expect(nouveauCadeau(2, () => 0.999).x).toBeLessThanOrEqual(88);
    const a = aleaCrypto();
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
    expect(verdict(0, 0)).toMatch(/endormi/);
    expect(verdict(8, 2)).toMatch(/Héros/);
    expect(verdict(5, 5)).toMatch(/Pas mal/);
    expect(verdict(1, 9)).toMatch(/Revanche/);
  });
});
