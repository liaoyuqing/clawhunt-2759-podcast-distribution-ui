import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_EPISODES } from '../data/mockEpisodes';
import { STATUS_META } from '../lib/distribution';
import type { DistributionStatus } from '../types';
import { renderPage } from '../test/renderPage';

const TONE: Record<DistributionStatus, string> = {
  not_submitted: 'idle',
  submitted: 'info',
  live: 'success',
  rejected: 'danger',
  pending_takedown: 'warning',
  taken_down: 'archived',
};

function allCells(): HTMLElement[] {
  return Array.from(document.querySelectorAll('[data-testid^="cell-ep-"]')) as HTMLElement[];
}

describe('分发状态的颜色与文字', () => {
  it('六种分发状态在矩阵里全部出现', async () => {
    await renderPage();
    const statuses = new Set(allCells().map((cell) => cell.dataset.status));
    expect(statuses.size).toBe(6);
    for (const status of Object.keys(TONE)) {
      expect(statuses.has(status)).toBe(true);
    }
  });

  it('每个单元格的文字与配色类名都和状态一致', async () => {
    await renderPage();
    for (const cell of allCells()) {
      const status = cell.dataset.status as DistributionStatus;
      expect(cell).toHaveClass('cell--' + TONE[status]);
      expect(cell.querySelector('.cell__status')?.textContent).toBe(STATUS_META[status].label);
    }
  });

  it('待下架单元格用警示色并写「待下架」', async () => {
    await renderPage();
    const cell = screen.getByTestId('cell-ep-102-ximalaya');
    expect(cell.dataset.status).toBe('pending_takedown');
    expect(cell).toHaveClass('cell--warning');
    expect(cell).toHaveTextContent('待下架');
  });

  it('被驳回、已下架、已提交也各有独立文案', async () => {
    await renderPage();
    expect(screen.getByTestId('cell-ep-102-other')).toHaveTextContent('被驳回');
    expect(screen.getByTestId('cell-ep-104-other')).toHaveTextContent('已下架');
    expect(screen.getByTestId('cell-ep-101-other')).toHaveTextContent('已提交');
    expect(screen.getByTestId('cell-ep-106-ximalaya')).toHaveTextContent('未提交');
  });

  it('图例列出全部六种状态，且矩阵单元格不依赖颜色传达信息', async () => {
    await renderPage();
    const legend = screen.getByTestId('status-legend');
    for (const status of Object.keys(TONE)) {
      expect(legend.querySelector('[data-testid="legend-' + status + '"]')).toHaveTextContent(
        STATUS_META[status as DistributionStatus].label,
      );
    }
    for (const cell of allCells()) {
      expect((cell.querySelector('.cell__status')?.textContent ?? '').length).toBeGreaterThan(1);
    }
  });

  it('mock 数据里每种状态都至少有一个分发单元', () => {
    const counts = new Map<string, number>();
    for (const episode of MOCK_EPISODES) {
      for (const cell of Object.values(episode.distributions)) {
        counts.set(cell.status, (counts.get(cell.status) ?? 0) + 1);
      }
    }
    expect(counts.size).toBe(6);
    for (const status of Object.keys(TONE)) {
      expect(counts.get(status) ?? 0).toBeGreaterThan(0);
    }
  });
});
