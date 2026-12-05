import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CountUp } from './Motion';

describe('CountUp (dashboard stat numbers)', () => {
  it('always gives screen readers the real final value', () => {
    render(<p data-testid="n"><CountUp value={42} /></p>);
    expect(screen.getByText('42', { selector: '.sr-only' })).toBeInTheDocument();
  });

  it('keeps prefixes and suffixes like % and thousands separators', () => {
    render(<><CountUp value="85%" /><CountUp value="1,250 guests" /></>);
    expect(screen.getByText('85%', { selector: '.sr-only' })).toBeInTheDocument();
    expect(screen.getByText('1,250 guests', { selector: '.sr-only' })).toBeInTheDocument();
  });

  it('shows non-numeric values unchanged', () => {
    render(<CountUp value="—" />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
