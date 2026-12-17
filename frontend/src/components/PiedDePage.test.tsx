import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import PiedDePage from './PiedDePage';

describe('<PiedDePage />', () => {
  afterEach(cleanup);

  it('mène aux pages d’information', () => {
    render(
      <MemoryRouter>
        <PiedDePage />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Informations sur le site' });
    const liens = Array.from(nav.querySelectorAll('a')).map((lien) => lien.getAttribute('href'));
    expect(liens).toEqual(['/a-propos', '/mentions-legales', '/confidentialite', '/secrets', '/admin']);
  });
});
