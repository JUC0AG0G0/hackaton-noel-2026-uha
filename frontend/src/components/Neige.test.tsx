import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Neige, { NOMBRE_FLOCONS } from './Neige';

describe('<Neige />', () => {
  afterEach(cleanup);

  it('fait tomber des flocons décoratifs, trois fois plus en tempête', () => {
    render(<Neige />);
    expect(screen.getByTestId('neige').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByTestId('neige').children).toHaveLength(NOMBRE_FLOCONS);
    cleanup();
    render(<Neige tempete />);
    expect(screen.getByTestId('neige').children).toHaveLength(NOMBRE_FLOCONS * 3);
  });
});
