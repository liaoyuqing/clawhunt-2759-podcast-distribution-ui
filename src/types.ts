export type PlatformId = 'xiaoyuzhou' | 'ximalaya' | 'apple' | 'other';

export type DistributionStatus =
  | 'not_submitted'
  | 'submitted'
  | 'live'
  | 'rejected'
  | 'pending_takedown'
  | 'taken_down';

export type EpisodeStatus = 'published' | 'scheduled' | 'draft';

export interface PlatformMeta {
  id: PlatformId;
  /** 矩阵列头展示的平台名 */
  name: string;
  /** 允许回填的外部链接域名白名单 */
  whitelist: string[];
  /** 列宽（像素），矩阵横向滚动时保持稳定 */
  columnWidth: number;
}

export interface DistributionCell {
  status: DistributionStatus;
  /** 已上线时展示链接图标；未填写为 null */
  externalUrl: string | null;
  note: string;
  /** 提交到平台的时间，用于「已提交超过 7 天」筛选 */
  submittedAt: string | null;
  updatedAt: string;
}

export interface Episode {
  id: string;
  title: string;
  /** 节目状态：已发布 / 已排期 / 草稿 */
  status: EpisodeStatus;
  publishedAt: string;
  /** 本期嘉宾描述（仅角色与行业，不含个人姓名） */
  guest: string;
  durationMinutes: number;
  distributions: Record<PlatformId, DistributionCell>;
}

export interface FeedLink {
  id: string;
  /** 栏目名 */
  show: string;
  url: string;
  updatedAt: string;
}

export interface DistributionBoard {
  /** mock 接口返回的数据基准时间，所有「超过 N 天」判断都以它为准 */
  serverTime: string;
  episodes: Episode[];
  feeds: FeedLink[];
}

export interface CellDraft {
  status: DistributionStatus;
  externalUrl: string;
  note: string;
}

export interface ExportJob {
  exportId: string;
  status: 'processing' | 'done' | 'failed';
  fileName?: string;
  csv?: string;
  rowCount?: number;
  requestedAt: string;
  completedAt?: string;
}

export interface ExportRequest {
  episodeId: string;
  platforms: PlatformId[];
}

export interface MockApiRequest {
  id: number;
  method: string;
  path: string;
  status: number;
  at: string;
  summary: string;
}
