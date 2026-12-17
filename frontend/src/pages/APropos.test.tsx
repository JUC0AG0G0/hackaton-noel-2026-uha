import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import APropos from './APropos';

describe('<APropos />', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(
      <MemoryRouter>
        <APropos />
      </MemoryRouter>,
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('présente le projet et le code source', () => {
    expect(screen.getByRole('heading', { level: 1, name: 'À propos' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Le projet' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Code source sur GitHub' })).toBeTruthy();
  });

  it('mène à l’accueil et aux pages légales', () => {
    const cible = (nom: RegExp | string) => screen.getByRole('link', { name: nom }).getAttribute('href');

    expect(cible('accueil')).toBe('/');
    expect(cible(/mentions\s+légales/)).toBe('/mentions-legales');
    expect(cible('politique de confidentialité')).toBe('/confidentialite');
  });
});
