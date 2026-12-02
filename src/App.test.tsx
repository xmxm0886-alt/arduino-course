import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

// jsdom has no WebGL; the 3D scene is covered by the Playwright tests.
vi.mock('./three/workbench/Workbench', () => ({ Workbench: () => null }));
import App from './App';
import { CREDITS } from './legal/credits';

test('shows the app name', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: '开源硬件与创意编程 · 3D 实验台' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '设置' })).not.toBeInTheDocument();
});

test('credits the Uno design files and their licence', () => {
  expect(CREDITS).toContain('主板布局基于 Arduino UNO Rev3 设计文件（CC BY-SA 4.0）');
});
