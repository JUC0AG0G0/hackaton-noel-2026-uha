import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Confidentialite from './Confidentialite';

function section(titre: string): HTMLElement {
  return screen.getByRole('heading', { level: 2, name: titre }).closest('section') as HTMLElement;
}

describe('<Confidentialite />', () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <Confidentialite />
      </MemoryRouter>,
    );
  });

  afterEach(cleanup);

  it('explique les contributeurs GitHub et les droits RGPD', () => {
    expect(section('Contributeurs affichés depuis GitHub').textContent).toContain('API publique de GitHub');
    expect(section('Tes droits').textContent).toContain('CNIL');
  });

  it('tutoie le visiteur', () => {
    expect(document.body.textContent).not.toMatch(/\bvous\b/i);
  });
});
