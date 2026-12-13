import { useState } from 'react';
import { Button, MessagePlugin } from 'tdesign-react';
import { copyText } from '../lib/clipboard';
import type { FeedLink } from '../types';

interface FeedBarProps {
  feeds: FeedLink[];
}

/** 页头栏目 Feed：每行一个栏目，链接可一键复制 */
export function FeedBar({ feeds }: FeedBarProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (feed: FeedLink) => {
    const ok = await copyText(feed.url);
    if (ok) {
      setCopiedId(feed.id);
      MessagePlugin.success('已复制「' + feed.show + '」Feed 链接');
    } else {
      MessagePlugin.error('复制失败：浏览器未授权剪贴板，请手动选中链接复制');
    }
  };

  return (
    <section className="feed-bar" data-testid="feed-bar" aria-label="栏目 Feed 链接">
      <div className="feed-bar__label">
        <span className="feed-bar__title">栏目 Feed</span>
        <span className="feed-bar__hint">复制后可粘贴到播客客户端的「通过 URL 订阅」</span>
      </div>
      <ul className="feed-bar__list">
        {feeds.map((feed) => (
          <li className="feed-bar__item" key={feed.id} data-testid={'feed-' + feed.id}>
            <span className="feed-bar__show">{feed.show}</span>
            <code className="feed-bar__url">{feed.url}</code>
            <span data-testid={'copy-wrap-' + feed.id}>
              <Button
                size="small"
                variant="outline"
                theme="primary"
                onClick={() => {
                  void handleCopy(feed);
                }}
              >
                {copiedId === feed.id ? '已复制' : '复制'}
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
