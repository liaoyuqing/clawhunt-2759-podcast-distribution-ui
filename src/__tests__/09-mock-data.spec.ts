import { describe, expect, it } from 'vitest';
import { MOCK_EPISODES, MOCK_FEEDS, MOCK_SERVER_TIME } from '../data/mockEpisodes';
import { PLATFORMS } from '../data/platforms';
import { validateExternalUrl } from '../lib/linkValidation';
import type { DistributionStatus } from '../types';

const ALL_STATUS: DistributionStatus[] = [
  'not_submitted',
  'submitted',
  'live',
  'rejected',
  'pending_takedown',
  'taken_down',
];

function allCells() {
  return MOCK_EPISODES.flatMap((episode) =>
    PLATFORMS.map((platform) => ({ episode, platform, cell: episode.distributions[platform.id] })),
  );
}

describe('mock 数据：10 期虚构节目覆盖 6 种状态', () => {
  it('恰好 10 期节目，id 唯一且为 ep-数字 形式', () => {
    expect(MOCK_EPISODES).toHaveLength(10);
    const ids = MOCK_EPISODES.map((episode) => episode.id);
    expect(new Set(ids).size).toBe(10);
    for (const id of ids) {
      expect(id).toMatch(/^ep-\d{3}$/);
    }
  });

  it('每期都有 4 个平台的分发单元，共 40 个', () => {
    for (const episode of MOCK_EPISODES) {
      expect(Object.keys(episode.distributions).sort()).toEqual(PLATFORMS.map((platform) => platform.id).sort());
    }
    expect(allCells()).toHaveLength(40);
  });

  it('6 种分发状态全部出现，且每种都有样例', () => {
    const seen = new Set(allCells().map((item) => item.cell.status));
    expect(seen.size).toBe(6);
    for (const status of ALL_STATUS) {
      expect(seen.has(status)).toBe(true);
    }
  });

  it('已上线的单元都填了外链且能过 https + 白名单校验', () => {
    const liveCells = allCells().filter((item) => item.cell.status === 'live');
    expect(liveCells.length).toBeGreaterThan(0);
    for (const item of liveCells) {
      expect(item.cell.externalUrl).not.toBeNull();
      const url = item.cell.externalUrl as string;
      expect(url.startsWith('https://')).toBe(true);
      const result = validateExternalUrl(url, item.platform.id);
      expect(result.ok).toBe(true);
      expect(result.code).toBeUndefined();
    }
  });

  it('待下架与被驳回的单元都写了可执行的备注', () => {
    const needNote = allCells().filter(
      (item) => item.cell.status === 'pending_takedown' || item.cell.status === 'rejected',
    );
    expect(needNote.length).toBeGreaterThanOrEqual(5);
    for (const item of needNote) {
      expect(item.cell.note.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('不含真实企业名与个人信息：嘉宾均标注虚构，文案无手机号、邮箱、公司全称', () => {
    for (const episode of MOCK_EPISODES) {
      expect(episode.guest).toContain('虚构访客');
      const text = episode.title + episode.guest;
      expect(text).not.toMatch(/1[3-9]\d{9}/);
      expect(text).not.toMatch(/[\w.-]+@[\w-]+\.[a-z]{2,}/);
      expect(text.includes('有限公司')).toBe(false);
      expect(text.includes('有限责任公司')).toBe(false);
      expect(text.includes('股份有限公司')).toBe(false);
    }
    for (const item of allCells()) {
      expect(item.cell.note).not.toMatch(/1[3-9]\d{9}/);
      expect(item.cell.note.includes('有限公司')).toBe(false);
    }
  });

  it('时间字段统一 +08:00，已发布节目不晚于数据时间，排期与草稿晚于数据时间', () => {
    const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/;
    const now = Date.parse(MOCK_SERVER_TIME);
    for (const episode of MOCK_EPISODES) {
      expect(episode.publishedAt).toMatch(isoPattern);
      const published = Date.parse(episode.publishedAt);
      if (episode.status === 'published') {
        expect(published).toBeLessThanOrEqual(now);
      } else {
        expect(published).toBeGreaterThan(now);
      }
      for (const platform of PLATFORMS) {
        const cell = episode.distributions[platform.id];
        expect(cell.updatedAt).toMatch(isoPattern);
        if (cell.submittedAt !== null) {
          expect(cell.submittedAt).toMatch(isoPattern);
        }
        if (cell.externalUrl !== null) {
          expect(cell.externalUrl.startsWith('https://')).toBe(true);
        }
      }
    }
  });

  it('栏目 Feed 与节目数量符合需求：3 条 Feed，10 期节目', () => {
    expect(MOCK_FEEDS).toHaveLength(3);
    expect(MOCK_EPISODES).toHaveLength(10);
    for (const feed of MOCK_FEEDS) {
      expect(feed.url).toMatch(/^https:\/\/feed\.spaceshow\.fm\/shows\/[a-z-]+\.xml$/);
      expect(feed.show.length).toBeGreaterThan(1);
    }
  });
});
