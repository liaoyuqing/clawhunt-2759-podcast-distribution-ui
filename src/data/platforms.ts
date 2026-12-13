import type { PlatformId, PlatformMeta } from '../types';

/** 四个分发平台；whitelist 是外部链接回填时允许的域名（含其子域名） */
export const PLATFORMS: PlatformMeta[] = [
  { id: 'xiaoyuzhou', name: '小宇宙', whitelist: ['xiaoyuzhoufm.com'], columnWidth: 168 },
  { id: 'ximalaya', name: '喜马拉雅', whitelist: ['ximalaya.com'], columnWidth: 168 },
  { id: 'apple', name: 'Apple Podcasts', whitelist: ['podcasts.apple.com'], columnWidth: 188 },
  { id: 'other', name: '其他', whitelist: ['spotify.com'], columnWidth: 168 },
];

export const PLATFORM_IDS: PlatformId[] = PLATFORMS.map((item) => item.id);

export function getPlatform(id: PlatformId): PlatformMeta {
  const found = PLATFORMS.find((item) => item.id === id);
  if (!found) throw new Error(`未知平台：${id}`);
  return found;
}
