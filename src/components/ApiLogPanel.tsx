import { useSyncExternalStore } from 'react';
import { getRequestLogSnapshot, subscribeMockApi } from '../api/mockApi';
import { formatDateTime } from '../lib/distribution';

interface ApiLogPanelProps {
  /** 只看最近若干条，用于对话框内 */
  limit?: number;
}

/** 页面底部的接口调用记录：让人一眼看到页面确实按 mock 接口取数、导出也确实调了接口 */
export function ApiLogPanel({ limit }: ApiLogPanelProps) {
  const entries = useSyncExternalStore(subscribeMockApi, getRequestLogSnapshot, getRequestLogSnapshot);
  const visible = limit === undefined ? entries : entries.slice(Math.max(entries.length - limit, 0));
  return (
    <section className="api-log" data-testid="api-log" aria-label="本地 mock 接口调用记录">
      <header className="api-log__head">
        <h2 className="api-log__title">接口调用记录（本地 mock）</h2>
        <span className="api-log__count" data-testid="api-log-count">
          {entries.length} 次调用
        </span>
      </header>
      <ol className="api-log__list">
        {visible.map((entry) => (
          <li
            key={entry.id}
            className="api-log__row"
            data-testid="api-log-row"
            data-method={entry.method}
            data-path={entry.path}
            data-status={String(entry.status)}
          >
            <code className="api-log__call">{entry.method} {entry.path}</code>
            <span className="api-log__status">{entry.status}</span>
            <span className="api-log__summary">{entry.summary}</span>
            <time className="api-log__time">{formatDateTime(entry.at)}</time>
          </li>
        ))}
      </ol>
      {entries.length === 0 ? (
        <p className="api-log__empty">还没有接口调用：刷新页面会先请求矩阵数据。</p>
      ) : null}
    </section>
  );
}
