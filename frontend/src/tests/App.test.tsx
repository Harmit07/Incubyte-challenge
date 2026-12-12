import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '../App';

describe('App Routing & Auth Shell', () => {
  it('redirects unauthenticated visitors to the Sign in page', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /sign in to stagepass/i })
    ).toBeInTheDocument();
  });
});
