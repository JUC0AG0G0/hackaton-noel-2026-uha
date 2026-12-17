import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import SurpriseDuPereNoel, { CODE_SECRET } from './SurpriseDuPereNoel';

const taper = (touches: string[]) => act(() => touches.forEach((key) => fireEvent.keyDown(window, { key })));

describe('<SurpriseDuPereNoel />', () => {
  afterEach(cleanup);

  it('s’ouvre avec le code secret, même après une fausse note, puis se referme', () => {
    render(<SurpriseDuPereNoel />);
    taper(['ArrowUp', 'x', 'ArrowDown']);
    expect(screen.queryByRole('dialog')).toBeNull();
    taper(['ArrowUp', ...CODE_SECRET.slice(1, -2), 'B', 'A']);
    expect(screen.getByRole('dialog', { name: 'Papillote surprise' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Refermer la papillote' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
