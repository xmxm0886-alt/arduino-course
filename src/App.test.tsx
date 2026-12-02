import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

// jsdom has no WebGL; the 3D scene is covered by the Playwright tests.
vi.mock('./three/workbench/Workbench', () => ({ Workbench: () => null }));
import App from './App';
import { CREDITS } from './legal/credits';

test('shows the app name', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: '开源硬件与创意编程 · 3D 实验台' })).toBeInTheDocument();
});

test('credits the Uno design files exactly as the licence requires', () => {
  expect(CREDITS).toContain('Board layout based on Arduino UNO Rev3 design files (CC BY-SA 4.0)');
});
