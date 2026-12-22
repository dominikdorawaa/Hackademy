import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('./application', () => ({ routes: [{ path: '*', element: null }], Application: ({ router }: { router: { basename?: string } }) => <h1>{`App at ${router.basename}`}</h1> }));

let root: HTMLElement;
beforeEach(() => {
  root = document.createElement('div');
  document.body.replaceChildren(root);
});

it('renders into an empty shell', async () => {
  const { start } = await import('./start');
  act(() => start(root));
  expect(await screen.findByRole('heading', { name: 'App at /' })).toBeInTheDocument();
});

it('takes over the prerendered page without replacing it', async () => {
  root.innerHTML = '<h1>App at /</h1>';
  const heading = root.firstChild;
  const { start } = await import('./start');
  act(() => start(root));
  await waitFor(() => expect(Object.keys(heading!).some(key => key.startsWith('__react'))).toBe(true));
  expect(root.firstChild).toBe(heading);
});
