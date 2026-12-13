import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_EPISODES } from '../data/mockEpisodes';
import { renderPage } from '../test/renderPage';

describe('已上线单元格的链接图标', () => {
  it('已上线单元格渲染外链图标，地址与 mock 数据一致', async () => {
    await renderPage();
    const link = screen.getByTestId('link-ep-101-xiaoyuzhou');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', 'https://www.xiaoyuzhoufm.com/episode/industry-salon-18');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link.getAttribute('rel')).toContain('noreferrer');
  });

  it('非已上线状态不渲染链接图标', async () => {
    await renderPage();
    expect(screen.queryByTestId('link-ep-102-ximalaya')).toBeNull();
    expect(screen.queryByTestId('link-ep-101-other')).toBeNull();
    expect(screen.queryByTestId('link-ep-106-ximalaya')).toBeNull();
  });

  it('链接图标数量等于 mock 数据里的已上线单元数量', async () => {
    await renderPage();
    const liveCount = MOCK_EPISODES.flatMap((episode) => Object.values(episode.distributions)).filter(
      (cell) => cell.status === 'live',
    ).length;
    expect(document.querySelectorAll('[data-testid^="link-ep-"]')).toHaveLength(liveCount);
  });

  it('点击链接图标不会误开抽屉', async () => {
    await renderPage();
    fireEvent.click(screen.getByTestId('link-ep-101-xiaoyuzhou'));
    expect(screen.queryByTestId('cell-drawer-body')).toBeNull();
  });
});
