import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_EPISODES } from '../data/mockEpisodes';
import { renderedRowIds, renderPage } from '../test/renderPage';

describe('分发矩阵渲染', () => {
  it('渲染 10 期节目行与 4 个平台列头', async () => {
    await renderPage();
    expect(renderedRowIds()).toHaveLength(10);
    expect(screen.getByTestId('head-xiaoyuzhou')).toHaveTextContent('小宇宙');
    expect(screen.getByTestId('head-ximalaya')).toHaveTextContent('喜马拉雅');
    expect(screen.getByTestId('head-apple')).toHaveTextContent('Apple Podcasts');
    expect(screen.getByTestId('head-other')).toHaveTextContent('其他');
    expect(screen.getByTestId('stat-episodes')).toHaveTextContent('10 期');
  });

  it('每行展示节目标题、发布时间与节目状态', async () => {
    await renderPage();
    const first = MOCK_EPISODES.find((episode) => episode.id === 'ep-102');
    expect(first).toBeDefined();
    expect(screen.getByTestId('title-ep-102')).toHaveTextContent('商机流转表怎么用');
    expect(screen.getByTestId('published-ep-102')).toHaveTextContent('2026/12/02 08:30');
    expect(screen.getByTestId('episode-status-ep-102')).toHaveTextContent('已发布');
    expect(screen.getByTestId('episode-status-ep-108')).toHaveTextContent('已排期');
    expect(screen.getByTestId('episode-status-ep-110')).toHaveTextContent('草稿');
  });

  it('矩阵共 40 个可点击分发单元，每行 4 个', async () => {
    await renderPage();
    expect(document.querySelectorAll('[data-testid^="cell-ep-"]')).toHaveLength(40);
    const row = screen.getByTestId('row-ep-101');
    expect(row.querySelectorAll('[data-testid^="cell-ep-101-"]')).toHaveLength(4);
    expect(screen.getByTestId('matrix-stats')).toHaveTextContent('40 个分发单元');
  });

  it('默认排序：待下架行置顶，其余按发布时间倒序', async () => {
    await renderPage();
    expect(renderedRowIds()).toEqual([
      'ep-102',
      'ep-105',
      'ep-110',
      'ep-108',
      'ep-101',
      'ep-103',
      'ep-104',
      'ep-106',
      'ep-107',
      'ep-109',
    ]);
  });

  it('每个单元格有可读的无障碍名称，键盘回车也能打开抽屉', async () => {
    await renderPage();
    const cell = screen.getByTestId('cell-ep-101-xiaoyuzhou');
    expect(cell).toHaveAttribute('aria-label', expect.stringContaining('小宇宙'));
    expect(cell).toHaveAttribute('aria-label', expect.stringContaining('已上线'));
    fireEvent.keyDown(cell, { key: 'Enter' });
    expect(await screen.findByTestId('cell-drawer-body')).toBeInTheDocument();
  });
});
