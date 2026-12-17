import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { retenirSecret } from '../secrets';
import MesSecrets from './Secrets';

function afficher() {
  render(
    <MemoryRouter>
      <MesSecrets />
    </MemoryRouter>,
  );
}

describe('<MesSecrets />', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('montre les secrets trouvés, des indices pour les autres, et permet de tout oublier', () => {
    retenirSecret('traineau');
    afficher();
    expect(screen.getByText(/1 secret sur 12/)).toBeTruthy();
    expect(screen.getByText('✅ Le traîneau pressé')).toBeTruthy();
    expect(screen.getByText('Taper « hohoho ».')).toBeTruthy();
    expect(screen.getAllByText('🔒 Secret pas encore trouvé')).toHaveLength(11);
    expect(screen.queryByText('Taper « neige » (encore et encore, ça empire).')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Tout oublier/ }));
    expect(screen.getByText(/0 secret sur 12/)).toBeTruthy();
    expect(localStorage.getItem('lutin-code:secrets')).toBeNull();
  });

  it('félicite quand tout est trouvé', () => {
    for (const s of ['papillote', 'gobe-cadeaux', 'traineau', 'tempete', 'cadeaux', 'disco', 'lutin', 'ampoules', 'onglet', 'musique', 'livraison', 'tour'] as const) retenirSecret(s);
    afficher();
    expect(screen.getByText(/12 secrets sur 12/)).toBeTruthy();
    expect(screen.getByText(/Bravo/)).toBeTruthy();
  });
});
