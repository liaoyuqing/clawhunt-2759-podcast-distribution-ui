import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MOCK_FEEDS } from '../data/mockEpisodes';
import { renderPage } from '../test/renderPage';

function copyButton(feedId: string): HTMLElement {
  return within(screen.getByTestId('copy-wrap-' + feedId)).getByRole('button');
}

describe('栏目 Feed 链接与一键复制', () => {
  it('页头展示全部三条栏目 Feed，链接与 mock 数据一致', async () => {
    await renderPage();
    const bar = screen.getByTestId('feed-bar');
    expect(bar).toHaveAttribute('aria-label', '栏目 Feed 链接');
    expect(within(bar).getAllByRole('listitem')).toHaveLength(3);
    for (const feed of MOCK_FEEDS) {
      const item = screen.getByTestId('feed-' + feed.id);
      expect(item).toHaveTextContent(feed.show);
      expect(item).toHaveTextContent(feed.url);
    }
    expect(screen.getByTestId('feed-industry-salon')).toHaveTextContent('产业会客厅');
    expect(screen.getByTestId('feed-member-stories')).toHaveTextContent('会员故事');
    expect(screen.getByTestId('feed-monthly-roundtable')).toHaveTextContent('月度圆桌');
  });

  it('点击复制会把该栏目的 Feed 地址写入剪贴板', async () => {
    await renderPage();
    fireEvent.click(copyButton('industry-salon'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://feed.spaceshow.fm/shows/industry-salon.xml');
    expect(await screen.findByRole('button', { name: '已复制' })).toBeInTheDocument();
  });

  it('复制另一个栏目后，上一个按钮回到「复制」', async () => {
    await renderPage();
    fireEvent.click(copyButton('industry-salon'));
    await screen.findByRole('button', { name: '已复制' });
    fireEvent.click(copyButton('member-stories'));
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith(
      'https://feed.spaceshow.fm/shows/member-stories.xml',
    );
    await waitFor(async () => {
      const text = within(screen.getByTestId('copy-wrap-member-stories')).getByRole('button').textContent ?? '';
      expect(text).toContain('已复制');
    });
    expect(within(screen.getByTestId('copy-wrap-industry-salon')).getByRole('button')).toHaveTextContent('复制');
  });

  it('每条 Feed 都是 https、互不重复，且都提供复制按钮', async () => {
    await renderPage();
    const urls = MOCK_FEEDS.map((feed) => feed.url);
    expect(new Set(urls).size).toBe(3);
    for (const url of urls) {
      expect(url.startsWith('https://')).toBe(true);
    }
    expect(vi.isMockFunction(navigator.clipboard.writeText)).toBe(true);
    for (const feed of MOCK_FEEDS) {
      expect(copyButton(feed.id)).toBeEnabled();
    }
  });
});
