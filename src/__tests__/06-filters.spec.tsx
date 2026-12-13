import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { isStaleSubmitted, staleSubmittedDays } from '../lib/distribution';
import { MOCK_EPISODES, MOCK_SERVER_TIME } from '../data/mockEpisodes';
import type { Episode } from '../types';
import { renderedRowIds, renderPage } from '../test/renderPage';

function toggleFilter(which: 'pending' | 'stale') {
  const wrap = screen.getByTestId(which === 'pending' ? 'filter-pending-wrap' : 'filter-stale-wrap');
  const input = wrap.querySelector('input[type="checkbox"]') as HTMLInputElement;
  fireEvent.click(input);
}

describe('顶部筛选与排序', () => {
  it('默认展示全部 10 期，未筛选时行数统计一致', async () => {
    await renderPage();
    expect(renderedRowIds()).toHaveLength(10);
    expect(screen.getByTestId('row-count')).toHaveTextContent('当前显示 10 / 10 期');
    expect(screen.getByTestId('stat-episodes')).toHaveTextContent('10 期');
    expect(screen.getByTestId('stat-pending')).toHaveTextContent('2 期');
    expect(screen.getByTestId('stat-stale')).toHaveTextContent('4 期');
  });

  it('待下架的行默认置顶并标红', async () => {
    await renderPage();
    const ids = renderedRowIds();
    expect(ids.slice(0, 2)).toEqual(['ep-102', 'ep-105']);
    for (const id of ['ep-102', 'ep-105']) {
      const row = screen.getByTestId('row-' + id);
      expect(row).toHaveAttribute('data-pending', 'true');
      expect(row.className).toContain('matrix__row--pending');
      expect(screen.getByTestId('flag-' + id)).toHaveTextContent('待下架');
    }
    expect(screen.getByTestId('row-ep-101')).toHaveAttribute('data-pending', 'false');
  });

  it('只看待下架：只剩 2 行且都带待下架标记', async () => {
    await renderPage();
    toggleFilter('pending');
    expect(renderedRowIds()).toEqual(['ep-102', 'ep-105']);
    expect(screen.getByTestId('row-count')).toHaveTextContent('当前显示 2 / 10 期');
    expect(screen.getAllByTestId(/flag-/)).toHaveLength(2);
  });

  it('只看已提交超过 7 天：列出 4 期并标出超期天数', async () => {
    await renderPage();
    toggleFilter('stale');
    expect(renderedRowIds()).toEqual(['ep-101', 'ep-103', 'ep-104', 'ep-106']);
    expect(screen.getByTestId('row-count')).toHaveTextContent('当前显示 4 / 10 期');
    expect(screen.getByTestId('stale-ep-101')).toHaveTextContent('已提交 23 天');
    expect(screen.getByTestId('stale-ep-103')).toHaveTextContent('已提交 17.8 天');
    expect(screen.getByTestId('stale-ep-104')).toHaveTextContent('已提交 33 天');
    expect(screen.getByTestId('stale-ep-106')).toHaveTextContent('已提交 39 天');
    expect(screen.queryByTestId('stale-ep-108')).toBeNull();
  });

  it('两个条件同时勾选时没有交集，显示空状态并提示重置', async () => {
    await renderPage();
    toggleFilter('pending');
    toggleFilter('stale');
    expect(renderedRowIds()).toHaveLength(0);
    expect(screen.getByTestId('matrix-empty')).toHaveTextContent('当前筛选条件下没有节目');
    expect(screen.getByTestId('matrix-empty')).toHaveTextContent('10 期');
  });

  it('重置筛选后回到全部 10 期，按钮回到无需重置的状态', async () => {
    await renderPage();
    toggleFilter('pending');
    toggleFilter('stale');
    fireEvent.click(screen.getByRole('button', { name: '重置筛选' }));
    expect(renderedRowIds()).toHaveLength(10);
    expect(screen.getByTestId('row-count')).toHaveTextContent('当前显示 10 / 10 期');
    const reset = screen.getByRole('button', { name: '重置筛选' });
    expect(reset).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(reset);
    expect(renderedRowIds()).toHaveLength(10);
  });

  it('7 天边界：刚好 7 天不算超期，超过 7 天才算', () => {
    const base = MOCK_EPISODES.find((episode) => episode.id === 'ep-110') as Episode;
    const make = (submittedAt: string): Episode => ({
      ...base,
      distributions: {
        ...base.distributions,
        ximalaya: {
          status: 'submitted',
          externalUrl: null,
          note: '',
          submittedAt,
          updatedAt: submittedAt,
        },
      },
    });
    const exactlySeven = make('2026-12-06T10:00:00+08:00');
    const overSeven = make('2026-12-06T00:00:00+08:00');
    expect(staleSubmittedDays(exactlySeven, MOCK_SERVER_TIME)).toBeNull();
    expect(isStaleSubmitted(exactlySeven, MOCK_SERVER_TIME)).toBe(false);
    expect(isStaleSubmitted(overSeven, MOCK_SERVER_TIME)).toBe(true);
    expect(staleSubmittedDays(overSeven, MOCK_SERVER_TIME)).toBe(7.4);
    const clearlyOver = make('2026-12-05T09:59:00+08:00');
    expect(isStaleSubmitted(clearlyOver, MOCK_SERVER_TIME)).toBe(true);
    expect(staleSubmittedDays(clearlyOver, MOCK_SERVER_TIME)).toBe(8);
  });
});
