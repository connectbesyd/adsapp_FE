import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CorrectedSearch } from './corrected-search';

describe('CorrectedSearch', () => {
  afterEach(cleanup);

  it('names the spelling the results are for', () => {
    render(<CorrectedSearch to="biryani" />);
    expect(screen.getByRole('status').textContent).toBe(
      'No exact match. Showing results for “biryani”',
    );
  });

  it('shows nothing when the search was not corrected', () => {
    render(<CorrectedSearch to={undefined} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
