import { Button, Tag } from 'tdesign-react';
import { PLATFORMS } from '../data/platforms';
import {
  countCells,
  episodeStatusLabel,
  formatDateTime,
  hasPendingTakedown,
  staleSubmittedDays,
} from '../lib/distribution';
import type { Episode, PlatformId } from '../types';
import { DistributionCell } from './DistributionCell';

interface DistributionMatrixProps {
  rows: Episode[];
  totalEpisodes: number;
  nowIso: string;
  onOpenCell: (episodeId: string, platform: PlatformId) => void;
  onExport: (episodeId: string) => void;
}

export function DistributionMatrix({ rows, totalEpisodes, nowIso, onOpenCell, onExport }: DistributionMatrixProps) {
  return (
    <div className="matrix-shell">
      <div className="matrix-shell__head">
        <h2 className="matrix-shell__title">分发矩阵</h2>
        <span className="matrix-shell__hint" data-testid="matrix-stats">
          {totalEpisodes} 期 · {countCells(rows)} 个分发单元 · 单元格可点开抽屉修改
        </span>
      </div>
      <div className="matrix-wrap">
        <table className="matrix" data-testid="distribution-matrix">
          <caption className="visually-hidden">节目与外部平台的分布状态矩阵</caption>
          <thead>
            <tr>
              <th scope="col" className="matrix__col-episode">节目</th>
              {PLATFORMS.map((platform) => (
                <th key={platform.id} scope="col" style={{ width: platform.columnWidth }}>
                  <span className="matrix__platform" data-testid={'head-' + platform.id}>{platform.name}</span>
                </th>
              ))}
              <th scope="col" className="matrix__col-action">导出</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="matrix__empty" colSpan={PLATFORMS.length + 2} data-testid="matrix-empty">
                  当前筛选条件下没有节目，点「重置筛选」可回到全部 {totalEpisodes} 期。
                </td>
              </tr>
            ) : (
              rows.map((episode) => {
                const pending = hasPendingTakedown(episode);
                const staleDays = staleSubmittedDays(episode, nowIso);
                return (
                  <tr
                    key={episode.id}
                    className={'matrix__row' + (pending ? ' matrix__row--pending' : '')}
                    data-testid={'row-' + episode.id}
                    data-pending={pending ? 'true' : 'false'}
                  >
                    <th scope="row" className="episode-cell">
                      <span className="episode-cell__title" data-testid={'title-' + episode.id}>
                        {episode.title}
                      </span>
                      <span className="episode-cell__meta">
                        <span className="episode-cell__time" data-testid={'published-' + episode.id}>
                          发布 {formatDateTime(episode.publishedAt)}
                        </span>
                        <span className="episode-cell__tag" data-testid={'episode-status-' + episode.id}>
                          <Tag size="small" variant="light" className={'episode-tag episode-tag--' + episode.status}>
                            {episodeStatusLabel(episode.status)}
                          </Tag>
                        </span>
                        {pending ? (
                          <span className="episode-cell__flag" data-testid={'flag-' + episode.id}>待下架</span>
                        ) : null}
                        {staleDays !== null ? (
                          <span className="episode-cell__stale" data-testid={'stale-' + episode.id}>
                            已提交 {staleDays} 天
                          </span>
                        ) : null}
                      </span>
                      <span className="episode-cell__guest">嘉宾：{episode.guest} · {episode.durationMinutes} 分钟</span>
                    </th>
                    {PLATFORMS.map((platform) => (
                      <td key={platform.id} className="matrix__cell">
                        <DistributionCell episode={episode} platform={platform} onOpen={onOpenCell} />
                      </td>
                    ))}
                    <td className="matrix__action">
                      <span data-testid={'export-wrap-' + episode.id}>
                        <Button
                          size="small"
                          variant="outline"
                          theme="primary"
                          onClick={() => onExport(episode.id)}
                        >
                          生成导出包
                        </Button>
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
