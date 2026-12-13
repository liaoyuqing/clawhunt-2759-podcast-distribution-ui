import { PLATFORMS } from '../data/platforms';
import type { DistributionStatus, Episode, PlatformId } from '../types';

export interface StatusMeta {
  label: string;
  /** 矩阵单元格配色档位，对应 styles.css 里的 cell-- 系列类名 */
  tone: string;
  hint: string;
}

export const STATUS_META: Record<DistributionStatus, StatusMeta> = {
  not_submitted: { label: '未提交', tone: 'idle', hint: '本期还没有提交到该平台' },
  submitted: { label: '已提交', tone: 'info', hint: '已提交平台审核，等待上线' },
  live: { label: '已上线', tone: 'success', hint: '平台已上线，可点击链接图标打开' },
  rejected: { label: '被驳回', tone: 'danger', hint: '平台审核未通过，需要处理后再提交' },
  pending_takedown: { label: '待下架', tone: 'warning', hint: '收到下架要求，等待执行' },
  taken_down: { label: '已下架', tone: 'archived', hint: '已从该平台下架' },
};

export const STATUS_ORDER: DistributionStatus[] = [
  'not_submitted',
  'submitted',
  'live',
  'rejected',
  'pending_takedown',
  'taken_down',
];

export const STALE_SUBMITTED_DAYS = 7;

export function statusLabel(status: DistributionStatus): string {
  return STATUS_META[status].label;
}

export function statusTone(status: DistributionStatus): string {
  return STATUS_META[status].tone;
}

/** 两个时间点之间的天数（保留一位小数，仅用于展示） */
export function ageInDays(fromIso: string, nowIso: string): number {
  return Math.round(rawAgeInDays(fromIso, nowIso) * 10) / 10;
}

/** 精确天数：判定「超过 N 天」必须用它，避免先取整把 7.0 天当成超期或把 7.4 天当成未超期 */
export function rawAgeInDays(fromIso: string, nowIso: string): number {
  return (Date.parse(nowIso) - Date.parse(fromIso)) / 86400000;
}

export function hasPendingTakedown(episode: Episode): boolean {
  return PLATFORMS.some((platform) => episode.distributions[platform.id].status === 'pending_takedown');
}

export function pendingTakedownPlatforms(episode: Episode): PlatformId[] {
  return PLATFORMS.filter((platform) => episode.distributions[platform.id].status === 'pending_takedown').map(
    (platform) => platform.id,
  );
}

/** 返回该期里「已提交且已超过 thresholdDays 天」的最大天数；没有则返回 null */
export function staleSubmittedDays(
  episode: Episode,
  nowIso: string,
  thresholdDays = STALE_SUBMITTED_DAYS,
): number | null {
  const ages = PLATFORMS.filter((platform) => {
    const cell = episode.distributions[platform.id];
    return cell.status === 'submitted' && cell.submittedAt !== null;
  }).map((platform) => rawAgeInDays(episode.distributions[platform.id].submittedAt as string, nowIso));
  const stale = ages.filter((age) => age > thresholdDays);
  if (stale.length === 0) return null;
  return Math.round(Math.max(...stale) * 10) / 10;
}

export function isStaleSubmitted(episode: Episode, nowIso: string, thresholdDays = STALE_SUBMITTED_DAYS): boolean {
  return staleSubmittedDays(episode, nowIso, thresholdDays) !== null;
}

export interface MatrixFilters {
  onlyPendingTakedown: boolean;
  onlyStaleSubmitted: boolean;
}

/** 排序：待下架的行永远置顶，其余按发布时间倒序 */
export function sortRows(episodes: Episode[]): Episode[] {
  return [...episodes].sort((a, b) => {
    const pendingA = hasPendingTakedown(a) ? 0 : 1;
    const pendingB = hasPendingTakedown(b) ? 0 : 1;
    if (pendingA !== pendingB) return pendingA - pendingB;
    const byTime = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    if (byTime !== 0) return byTime;
    return a.id.localeCompare(b.id);
  });
}

export function selectRows(episodes: Episode[], filters: MatrixFilters, nowIso: string): Episode[] {
  const filtered = episodes.filter((episode) => {
    if (filters.onlyPendingTakedown && !hasPendingTakedown(episode)) return false;
    if (filters.onlyStaleSubmitted && !isStaleSubmitted(episode, nowIso)) return false;
    return true;
  });
  return sortRows(filtered);
}

export function countCells(episodes: Episode[]): number {
  return episodes.length * PLATFORMS.length;
}

/** 单元格时间展示：按 +08:00 存储，直接取日期与时分，避免运行时区影响 */
export function formatDateTime(iso: string): string {
  if (iso.length < 16) return iso;
  return iso.slice(0, 10).replace(/-/g, '/') + ' ' + iso.slice(11, 16);
}

export function formatDate(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, '/');
}

const EPISODE_STATUS_LABEL: Record<Episode['status'], string> = {
  published: '已发布',
  scheduled: '已排期',
  draft: '草稿',
};

export function episodeStatusLabel(status: Episode['status']): string {
  return EPISODE_STATUS_LABEL[status];
}

function csvEscape(value: string): string {
  const needsQuote = value.includes(',') || value.includes(String.fromCharCode(34)) || value.includes(String.fromCharCode(10));
  if (!needsQuote) return value;
  const doubled = value.split(String.fromCharCode(34)).join(String.fromCharCode(34, 34));
  return String.fromCharCode(34) + doubled + String.fromCharCode(34);
}

export const EXPORT_HEADER = [
  '节目ID',
  '节目名称',
  '发布时间',
  '节目状态',
  '平台',
  '分发状态',
  '外部链接',
  '最近更新',
  '备注',
  '导出时间',
];

/** 导出包 CSV：一期节目的每个选中平台一行 */
export function buildExportCsv(episode: Episode, platforms: PlatformId[], nowIso: string): string {
  const lines: string[] = [EXPORT_HEADER.join(',')];
  for (const platformId of platforms) {
    const platform = PLATFORMS.find((item) => item.id === platformId);
    if (!platform) continue;
    const cell = episode.distributions[platformId];
    const row = [
      episode.id,
      episode.title,
      formatDateTime(episode.publishedAt),
      episodeStatusLabel(episode.status),
      platform.name,
      statusLabel(cell.status),
      cell.externalUrl === null ? '' : cell.externalUrl,
      formatDateTime(cell.updatedAt),
      cell.note,
      formatDateTime(nowIso),
    ];
    lines.push(row.map((value) => csvEscape(value)).join(','));
  }
  return lines.join(String.fromCharCode(10)) + String.fromCharCode(10);
}
