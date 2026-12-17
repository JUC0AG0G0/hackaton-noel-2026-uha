import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Paysage from './Paysage';

describe('<Paysage />', () => {
  afterEach(cleanup);

  it('dessine les collines, des sapins qui peuvent danser et les chalets', () => {
    render(<Paysage />);
    const paysage = screen.getByTestId('paysage');
    expect(paysage.getAttribute('aria-hidden')).toBe('true');
    expect(paysage.querySelectorAll('.sapin-decor')).toHaveLength(19);
    expect(paysage.querySelectorAll('.sapin-boule').length).toBe(38);
  });
});
