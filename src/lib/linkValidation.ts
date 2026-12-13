import { getPlatform } from '../data/platforms';
import type { DistributionStatus, PlatformId } from '../types';

export type LinkErrorCode = 'empty' | 'unparsable' | 'scheme' | 'host' | 'credentials';

export interface LinkValidationResult {
  ok: boolean;
  code?: LinkErrorCode;
  /** 已归一化的链接（trim 后），ok 为 true 时用于回填 */
  url: string;
  message: string;
}

/** 判断主机名是否命中平台白名单（允许其子域名，大小写不敏感） */
export function isWhitelistedHost(hostname: string, platform: PlatformId): boolean {
  const host = hostname.toLowerCase();
  const { whitelist } = getPlatform(platform);
  return whitelist.some((domain) => host === domain || host.endsWith('.' + domain));
}

/** 前端回填校验：必须 https、域名命中白名单、不带账号密码 */
export function validateExternalUrl(raw: string, platform: PlatformId): LinkValidationResult {
  const url = raw.trim();
  if (url === '') {
    return { ok: false, code: 'empty', url, message: '链接为空' };
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, code: 'unparsable', url, message: '链接格式无法解析，请检查是否缺少域名或含空格' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, code: 'scheme', url, message: '链接必须以 https 开头（当前为 ' + parsed.protocol.replace(':', '') + '）' };
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return { ok: false, code: 'credentials', url, message: '链接中不能携带账号或密码' };
  }
  if (!isWhitelistedHost(parsed.hostname, platform)) {
    const allowed = getPlatform(platform).whitelist.join('、');
    return {
      ok: false,
      code: 'host',
      url,
      message: '域名 ' + parsed.hostname + ' 不在白名单内（允许：' + allowed + ' 及其子域名）',
    };
  }
  return { ok: true, url: parsed.toString(), message: '链接通过校验' };
}

export interface DraftErrors {
  url?: string;
  note?: string;
}

export interface CellDraftLike {
  status: DistributionStatus;
  externalUrl: string;
  note: string;
}

export const NOTE_LIMIT = 200;

/** 保存前的整体校验：状态为已上线时外链必填；其余状态允许留空 */
export function validateDraft(
  draft: CellDraftLike,
  platform: PlatformId,
): { ok: boolean; errors: DraftErrors; normalizedUrl: string | null } {
  const errors: DraftErrors = {};
  const raw = draft.externalUrl.trim();
  let normalizedUrl: string | null = null;
  if (raw === '') {
    if (draft.status === 'live') {
      errors.url = '状态为「已上线」时必须填写外部分发链接';
    }
  } else {
    const result = validateExternalUrl(raw, platform);
    if (!result.ok) {
      errors.url = result.message;
    } else {
      normalizedUrl = result.url;
    }
  }
  if (draft.note.length > NOTE_LIMIT) {
    errors.note = '备注最多 ' + NOTE_LIMIT + ' 字，当前 ' + draft.note.length + ' 字';
  }
  return { ok: Object.keys(errors).length === 0, errors, normalizedUrl };
}
