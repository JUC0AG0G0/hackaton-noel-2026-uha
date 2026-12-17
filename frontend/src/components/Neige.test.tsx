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

describe('<Neige /> éparpillée', () => {
  afterEach(cleanup);

  it('éparpille les flocons sans alignement et multiplie la tempête selon l’intensité', () => {
    render(<Neige tempete intensite={2} />);
    const flocons = [...screen.getByTestId('neige').children] as HTMLElement[];
    expect(flocons).toHaveLength(NOMBRE_FLOCONS * 6);
    const positions = new Set(flocons.map((f) => Math.round(Number.parseFloat(f.style.left))));
    expect(positions.size).toBeGreaterThan(90); // presque chaque pourcent de largeur est occupé
    expect(flocons.some((f) => f.style.getPropertyValue('--derive') !== '')).toBe(true);
  });
});
