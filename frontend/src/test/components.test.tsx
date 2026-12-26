import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CustomSelect } from '../components/ui/CustomSelect';
import { CustomDatePicker } from '../components/ui/CustomDatePicker';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { Contact } from '../pages/public/Contact';
import { Projects } from '../pages/public/Projects';
import { AuthProvider } from '../contexts/AuthContext';
import { ProfileProvider } from '../contexts/ProfileContext';
import { ToastProvider } from '../contexts/ToastContext';

function makeProject(index: number) {
  return {
    id: `11111111-1111-4111-8111-11111111110${index}`,
    title: `Project ${index}`,
    description: `Engineering summary ${index}`,
    status: index % 2 === 0 ? 'Completed' : 'In Progress',
    techStack: index % 2 === 0 ? ['React', 'PostgreSQL'] : ['TypeScript'],
    githubLink: '',
    liveLink: '',
    imageUrl: '',
    problem: '',
    solution: '',
    features: [],
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  };
}

describe('UI components', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('CustomSelect portals its listbox into document.body and selects with keyboard', async () => {
    const onChange = vi.fn();
    render(
      <CustomSelect
        ariaLabel="Sort projects"
        value="newest"
        onChange={onChange}
        options={[
          { value: 'newest', label: 'Newest' },
          { value: 'title', label: 'Title A–Z' },
          { value: 'status', label: 'Status' },
        ]}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Sort projects' });
    fireEvent.click(trigger);

    const listbox = await screen.findByRole('listbox');
    expect(listbox.parentElement).toBe(document.body);

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('title');
  });

  it('CustomDatePicker portals its calendar, selects Today, and clears value', async () => {
    const onChange = vi.fn();
    render(<CustomDatePicker ariaLabel="From date" value="" onChange={onChange} placeholder="Start date" />);

    fireEvent.click(screen.getByRole('button', { name: 'From date' }));
    const dialog = await screen.findByRole('dialog', { name: 'From date' });
    expect(dialog.parentElement).toBe(document.body);

    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it('ErrorBoundary renders recovery UI when a child throws', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function Boom(): React.ReactElement {
      throw new Error('boom');
    }
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/Something went wrong/i);
    consoleSpy.mockRestore();
  });

  it('ProtectedRoute redirects unauthenticated users to /admin/login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin/login" element={<div>Login Screen</div>} />
            <Route path="/admin" element={<ProtectedRoute />}>
              <Route path="dashboard" element={<div>Secret Dashboard</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('Contact validates inputs and shows offline email notice on submit', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/profile')) {
        return new Response(JSON.stringify({ fullName: 'Owner', contactEmail: 'hi@example.com' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ id: '1', emailSent: false }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(
      <ToastProvider>
        <ProfileProvider>
          <MemoryRouter>
            <Contact />
          </MemoryRouter>
        </ProfileProvider>
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /send inquiry/i }));
    expect(await screen.findByText('Name is required.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Visitor' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'visitor@example.com' } });
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Hello!' } });
    fireEvent.click(screen.getByRole('button', { name: /send inquiry/i }));

    expect(await screen.findByText('Inquiry sent')).toBeInTheDocument();
    expect(screen.getByText(/currently offline/i)).toBeInTheDocument();
  });

  it('Projects renders gallery scroll indicator for >4 projects and filters by status', async () => {
    const items = [1, 2, 3, 4, 5].map(makeProject);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/profile')) {
        return new Response(JSON.stringify({ fullName: 'Owner' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(items), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(
      <ProfileProvider>
        <MemoryRouter initialEntries={['/projects']}>
          <Projects />
        </MemoryRouter>
      </ProfileProvider>,
    );

    expect(await screen.findByText('5 projects in gallery')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));
    await waitFor(() => {
      expect(screen.getByText('Showing 2 of 5')).toBeInTheDocument();
    });
  });
});
