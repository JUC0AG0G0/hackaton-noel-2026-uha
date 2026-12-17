import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Guirlande, { NOMBRE_AMPOULES } from './Guirlande';

describe('<Guirlande />', () => {
  afterEach(cleanup);

  it('accroche des ampoules décoratives, ignorées des lecteurs d’écran', () => {
    render(<Guirlande />);
    const guirlande = screen.getByTestId('guirlande');
    expect(guirlande.getAttribute('aria-hidden')).toBe('true');
    expect(guirlande.children).toHaveLength(NOMBRE_AMPOULES);
  });
});
