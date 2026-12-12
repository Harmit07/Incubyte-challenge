import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { EventFilters } from '../components/EventFilters';

describe('EventFilters', () => {
  it('submits search criteria and resets filters cleanly', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onReset = vi.fn();

    render(<EventFilters onSearch={onSearch} onReset={onReset} />);

    await user.type(screen.getByLabelText(/event name/i), 'Synth');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Synth',
        category: 'concert',
      })
    );

    await user.click(
      screen.getByRole('button', { name: /toggle date and price filters/i })
    );
    await user.click(screen.getByRole('button', { name: /reset filters/i }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/event name/i)).toHaveValue('');
  });
});
