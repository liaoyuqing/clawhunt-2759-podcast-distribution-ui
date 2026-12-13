/**
 * 本地 mock 接口层：页面只通过这里取数，后续换成真实后端时逐个函数替换即可。
 * 所有时间都以 mock 数据基准时间为准，保证演示、截图与测试可复现。
 */
import { MOCK_EPISODES, MOCK_FEEDS, MOCK_SERVER_TIME } from '../data/mockEpisodes';
import { buildExportCsv, formatDateTime } from '../lib/distribution';
import type {
  DistributionBoard,
  Episode,
  ExportJob,
  ExportRequest,
  MockApiRequest,
  PlatformId,
} from '../types';

interface StoredJob {
  request: ExportRequest;
  createdAt: number;
  fileName: string;
  csv: string;
  rowCount: number;
}

const jobs = new Map<string, StoredJob>();
let jobSeq = 0;
let requestSeq = 0;
let processingMs = 900;
let logSnapshot: MockApiRequest[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function pushLog(method: string, path: string, status: number, summary: string, at: string): void {
  requestSeq += 1;
  logSnapshot = [...logSnapshot, { id: requestSeq, method, path, status, at, summary }];
  notify();
}

export function subscribeMockApi(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRequestLogSnapshot(): MockApiRequest[] {
  return logSnapshot;
}

export function resetMockApi(): void {
  jobs.clear();
  jobSeq = 0;
  requestSeq = 0;
  processingMs = 900;
  logSnapshot = [];
  notify();
}

/** 测试里把导出处理耗时调成 0，避免依赖真实等待 */
export function setExportProcessingMs(value: number): void {
  processingMs = value;
}

function cloneEpisodes(): Episode[] {
  return MOCK_EPISODES.map((episode) => ({
    ...episode,
    distributions: {
      xiaoyuzhou: { ...episode.distributions.xiaoyuzhou },
      ximalaya: { ...episode.distributions.ximalaya },
      apple: { ...episode.distributions.apple },
      other: { ...episode.distributions.other },
    },
  }));
}

/** GET /mock-api/podcast/distribution：矩阵页首屏数据 */
export async function fetchDistributionBoard(): Promise<DistributionBoard> {
  pushLog(
    'GET',
    '/mock-api/podcast/distribution',
    200,
    MOCK_EPISODES.length + ' 期节目 · ' + MOCK_EPISODES.length * 4 + ' 个分发单元',
    MOCK_SERVER_TIME,
  );
  return {
    serverTime: MOCK_SERVER_TIME,
    episodes: cloneEpisodes(),
    feeds: MOCK_FEEDS.map((feed) => ({ ...feed })),
  };
}

/** POST /mock-api/exports：创建导出任务，返回任务号 */
export async function createExportJob(request: ExportRequest): Promise<ExportJob> {
  const episode = MOCK_EPISODES.find((item) => item.id === request.episodeId);
  if (!episode) {
    pushLog('POST', '/mock-api/exports', 404, '节目不存在：' + request.episodeId, MOCK_SERVER_TIME);
    throw new Error('节目不存在：' + request.episodeId);
  }
  if (request.platforms.length === 0) {
    pushLog('POST', '/mock-api/exports', 422, '未选择平台', MOCK_SERVER_TIME);
    throw new Error('至少选择一个平台');
  }
  jobSeq += 1;
  const exportId = 'exp-' + String(jobSeq).padStart(4, '0');
  const stamp = MOCK_SERVER_TIME.slice(0, 10).replace(/-/g, '') + '-' + MOCK_SERVER_TIME.slice(11, 13) + MOCK_SERVER_TIME.slice(14, 16);
  const fileName = 'podcast-export-' + episode.id + '-' + stamp + '.csv';
  const csv = buildExportCsv(episode, request.platforms, MOCK_SERVER_TIME);
  const stored: StoredJob = {
    request: { episodeId: request.episodeId, platforms: [...request.platforms] },
    createdAt: Date.now(),
    fileName,
    csv,
    rowCount: request.platforms.length,
  };
  jobs.set(exportId, stored);
  pushLog(
    'POST',
    '/mock-api/exports',
    201,
    '任务 ' + exportId + ' 已受理 · ' + request.platforms.join('/') + ' · ' + stored.rowCount + ' 行',
    MOCK_SERVER_TIME,
  );
  return {
    exportId,
    status: 'processing',
    fileName,
    rowCount: stored.rowCount,
    requestedAt: MOCK_SERVER_TIME,
  };
}

/** GET /mock-api/exports/{id}：轮询导出结果，处理完成后返回下载信息 */
export async function fetchExportJob(exportId: string): Promise<ExportJob> {
  const stored = jobs.get(exportId);
  if (!stored) {
    pushLog('GET', '/mock-api/exports/' + exportId, 404, '任务不存在', MOCK_SERVER_TIME);
    throw new Error('导出任务不存在：' + exportId);
  }
  const elapsed = Date.now() - stored.createdAt;
  if (elapsed < processingMs) {
    pushLog('GET', '/mock-api/exports/' + exportId, 200, '处理中 · 已等待 ' + elapsed + ' 毫秒', MOCK_SERVER_TIME);
    return {
      exportId,
      status: 'processing',
      fileName: stored.fileName,
      rowCount: stored.rowCount,
      requestedAt: MOCK_SERVER_TIME,
    };
  }
  pushLog(
    'GET',
    '/mock-api/exports/' + exportId,
    200,
    '已完成 · ' + stored.rowCount + ' 行 · ' + stored.csv.length + ' 字符',
    MOCK_SERVER_TIME,
  );
  return {
    exportId,
    status: 'done',
    fileName: stored.fileName,
    csv: stored.csv,
    rowCount: stored.rowCount,
    requestedAt: MOCK_SERVER_TIME,
    completedAt: formatDateTime(MOCK_SERVER_TIME),
  };
}

/** 供页面展示的「接口调用记录」摘要 */
export function describeLogEntry(entry: MockApiRequest): string {
  return entry.method + ' ' + entry.path + ' → ' + entry.status + ' · ' + entry.summary;
}

export const MOCK_API_PLATFORM_SCOPE: PlatformId[] = ['xiaoyuzhou', 'ximalaya', 'apple', 'other'];
