import { render, screen } from '@testing-library/react';
import App from '../App';

export async function renderPage(): Promise<HTMLElement> {
  render(<App />);
  return screen.findByTestId('distribution-matrix');
}

/** 当前 DOM 里矩阵行的顺序（按渲染顺序） */
export function renderedRowIds(): string[] {
  return Array.from(document.querySelectorAll('[data-testid^="row-ep-"]')).map((node) =>
    (node.getAttribute('data-testid') ?? '').replace('row-', ''),
  );
}

export function cellOf(episodeId: string, platform: string): HTMLElement {
  return screen.getByTestId('cell-' + episodeId + '-' + platform);
}
