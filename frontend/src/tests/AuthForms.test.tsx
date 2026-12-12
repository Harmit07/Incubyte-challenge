import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authApi } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>(
    '../api/client'
  );
  return {
    ...actual,
    authApi: {
      login: vi.fn(),
      register: vi.fn(),
    },
  };
});

describe('Auth Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows toggling password visibility and submitting LoginPage', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue({
      user: {
        id: 'u-1',
        name: 'Demo User',
        email: 'user@stagepass.dev',
        role: 'USER',
      },
      token: 'fake-jwt',
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /demo user/i }));
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(authApi.login).toHaveBeenCalledWith({
      email: 'user@stagepass.dev',
      password: 'User123!',
    });
  });

  it('validates short password client-side on RegisterPage', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Alex Mercer');
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password$/i), '123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      screen.getByText(/password must be at least 6 characters/i)
    ).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });
});
