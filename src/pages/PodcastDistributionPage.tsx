import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessagePlugin, Skeleton } from 'tdesign-react';
import { fetchDistributionBoard } from '../api/mockApi';
import { ApiLogPanel } from '../components/ApiLogPanel';
import { CellDrawer } from '../components/CellDrawer';
import { DistributionMatrix } from '../components/DistributionMatrix';
import { ExportDialog } from '../components/ExportDialog';
import { FeedBar } from '../components/FeedBar';
import { FilterBar } from '../components/FilterBar';
import { getPlatform, PLATFORMS } from '../data/platforms';
import {
  hasPendingTakedown,
  isStaleSubmitted,
  selectRows,
  STATUS_META,
  type MatrixFilters,
  STATUS_ORDER,
} from '../lib/distribution';
import type { CellDraft, DistributionBoard, Episode, PlatformId } from '../types';

const DEFAULT_FILTERS: MatrixFilters = { onlyPendingTakedown: false, onlyStaleSubmitted: false };

interface DrawerTarget {
  episodeId: string;
  platform: PlatformId;
}

export function PodcastDistributionPage() {
  const [board, setBoard] = useState<DistributionBoard | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [filters, setFilters] = useState<MatrixFilters>(DEFAULT_FILTERS);
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget | null>(null);
  const [exportEpisodeId, setExportEpisodeId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchDistributionBoard()
      .then((data) => {
        if (!alive) return;
        setBoard(data);
        setEpisodes(data.episodes);
      })
      .catch(() => {
        if (!alive) return;
        MessagePlugin.error('矩阵数据加载失败，请刷新重试');
      });
    return () => {
      alive = false;
    };
  }, []);

  const serverTime = board === null ? '' : board.serverTime;
  const rows = useMemo(
    () => (board === null ? [] : selectRows(episodes, filters, board.serverTime)),
    [board, episodes, filters],
  );

  const pendingCount = useMemo(() => episodes.filter((episode) => hasPendingTakedown(episode)).length, [episodes]);
  const staleCount = useMemo(
    () => (board === null ? 0 : episodes.filter((episode) => isStaleSubmitted(episode, board.serverTime)).length),
    [board, episodes],
  );

  const handleOpenCell = useCallback((episodeId: string, platform: PlatformId) => {
    setDrawerTarget({ episodeId, platform });
  }, []);

  const handleSave = useCallback(
    (payload: { episodeId: string; platform: PlatformId; draft: CellDraft }) => {
      setEpisodes((previous) =>
        previous.map((episode) => {
          if (episode.id !== payload.episodeId) return episode;
          const cell = episode.distributions[payload.platform];
          const submittedAt =
            payload.draft.status === 'submitted' ? (cell.submittedAt === null ? serverTime : cell.submittedAt) : cell.submittedAt;
          return {
            ...episode,
            distributions: {
              ...episode.distributions,
              [payload.platform]: {
                status: payload.draft.status,
                externalUrl: payload.draft.externalUrl === '' ? null : payload.draft.externalUrl,
                note: payload.draft.note,
                submittedAt,
                updatedAt: serverTime,
              },
            },
          };
        }),
      );
      setDrawerTarget(null);
    },
    [serverTime],
  );

  const drawerEpisode = drawerTarget === null ? null : episodes.find((episode) => episode.id === drawerTarget.episodeId) ?? null;
  const drawerPlatform = drawerTarget === null ? null : getPlatform(drawerTarget.platform);
  const exportEpisode = exportEpisodeId === null ? null : episodes.find((episode) => episode.id === exportEpisodeId) ?? null;

  if (board === null) {
    return (
      <div className="workbench" data-testid="podcast-distribution-page">
        <div className="workbench__loading" data-testid="page-loading">
          <Skeleton animation="gradient" />
          <p className="workbench__loading-text">正在加载分发矩阵…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="workbench" data-testid="podcast-distribution-page">
      <nav className="workbench__crumb" aria-label="面包屑">
        <span>会员空间平台</span>
        <span className="workbench__crumb-sep">/</span>
        <span>创始人播客栏目</span>
        <span className="workbench__crumb-sep">/</span>
        <span className="workbench__crumb-current">外部平台分发矩阵</span>
        <code className="workbench__route">/podcast/distribution</code>
      </nav>

      <header className="page-head" data-testid="page-head">
        <div className="page-head__main">
          <h1 className="page-head__title">外部平台分发矩阵</h1>
          <p className="page-head__desc">
            按节目查看四个外部平台的分发状态；点单元格回填链接与备注，按行生成导出包。
          </p>
        </div>
        <dl className="page-head__stats" data-testid="head-stats">
          <div className="stat">
            <dt className="stat__label">节目</dt>
            <dd className="stat__value" data-testid="stat-episodes">{episodes.length} 期</dd>
          </div>
          <div className="stat">
            <dt className="stat__label">分发单元</dt>
            <dd className="stat__value">{episodes.length * PLATFORMS.length} 个</dd>
          </div>
          <div className="stat">
            <dt className="stat__label">待下架</dt>
            <dd className="stat__value stat__value--danger" data-testid="stat-pending">{pendingCount} 期</dd>
          </div>
          <div className="stat">
            <dt className="stat__label">已提交超 7 天</dt>
            <dd className="stat__value stat__value--warn" data-testid="stat-stale">{staleCount} 期</dd>
          </div>
          <div className="stat">
            <dt className="stat__label">数据时间</dt>
            <dd className="stat__value stat__value--small">{serverTime.slice(0, 10).replace(/-/g, '/')} {serverTime.slice(11, 16)}</dd>
          </div>
        </dl>
      </header>

      <FeedBar feeds={board.feeds} />

      <FilterBar
        filters={filters}
        visibleCount={rows.length}
        totalCount={episodes.length}
        onChange={setFilters}
      />

      <DistributionMatrix
        rows={rows}
        totalEpisodes={episodes.length}
        nowIso={serverTime}
        onOpenCell={handleOpenCell}
        onExport={setExportEpisodeId}
      />

      <section className="legend" data-testid="status-legend" aria-label="分发状态图例">
        <span className="legend__label">状态图例</span>
        {STATUS_ORDER.map((status) => (
          <span
            key={status}
            className={'legend__item cell--' + STATUS_META[status].tone}
            data-testid={'legend-' + status}
          >
            <span className="cell__dot" aria-hidden="true" />
            {STATUS_META[status].label}
          </span>
        ))}
        <span className="legend__hint">颜色仅用于区分状态，文字始终可读；待下架的行置顶并标红。</span>
      </section>

      <ApiLogPanel />

      <CellDrawer
        episode={drawerEpisode}
        platform={drawerPlatform}
        onClose={() => setDrawerTarget(null)}
        onSave={handleSave}
      />

      <ExportDialog episode={exportEpisode} onClose={() => setExportEpisodeId(null)} />

      <footer className="workbench__footer">
        <span>数据来源：本地 mock 接口（10 期虚构节目，全部为演示数据）</span>
        <span>对接点：src/api/mockApi.ts 中三个函数替换为真实后端即可</span>
      </footer>
    </div>
  );
}
