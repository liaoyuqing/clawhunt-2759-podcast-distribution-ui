import { LinkIcon } from 'tdesign-icons-react';
import { STATUS_META } from '../lib/distribution';
import type { Episode, PlatformId, PlatformMeta } from '../types';

interface DistributionCellProps {
  episode: Episode;
  platform: PlatformMeta;
  onOpen: (episodeId: string, platform: PlatformId) => void;
}

/** 矩阵单元格：颜色 + 文字表达分发状态，已上线时额外给链接图标 */
export function DistributionCell({ episode, platform, onOpen }: DistributionCellProps) {
  const cell = episode.distributions[platform.id];
  const meta = STATUS_META[cell.status];
  const open = () => onOpen(episode.id, platform.id);
  return (
    <div
      className={'cell cell--' + meta.tone}
      data-testid={'cell-' + episode.id + '-' + platform.id}
      data-status={cell.status}
      role="button"
      tabIndex={0}
      aria-label={episode.title + ' · ' + platform.name + ' · ' + meta.label}
      title={meta.hint}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      }}
    >
      <span className="cell__status">
        <span className="cell__dot" aria-hidden="true" />
        {meta.label}
      </span>
      {cell.status === 'live' && cell.externalUrl !== null ? (
        <a
          className="cell__link"
          data-testid={'link-' + episode.id + '-' + platform.id}
          href={cell.externalUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={'打开 ' + platform.name + ' 上的节目链接'}
          title="打开外部分发链接"
          onClick={(event) => event.stopPropagation()}
        >
          <LinkIcon size="16px" />
        </a>
      ) : null}
      {cell.note !== '' ? (
        <span className="cell__note" title={cell.note}>
          {cell.note}
        </span>
      ) : null}
    </div>
  );
}
