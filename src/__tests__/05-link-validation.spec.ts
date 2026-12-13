import { describe, expect, it } from 'vitest';
import { isWhitelistedHost, NOTE_LIMIT, validateDraft, validateExternalUrl } from '../lib/linkValidation';

describe('外链校验：https 与域名白名单', () => {
  it('命中白名单的裸域名与子域名都放行', () => {
    expect(isWhitelistedHost('xiaoyuzhoufm.com', 'xiaoyuzhou')).toBe(true);
    expect(isWhitelistedHost('www.xiaoyuzhoufm.com', 'xiaoyuzhou')).toBe(true);
    expect(isWhitelistedHost('WWW.Ximalaya.com', 'ximalaya')).toBe(true);
    expect(isWhitelistedHost('podcasts.apple.com', 'apple')).toBe(true);
    expect(isWhitelistedHost('open.spotify.com', 'other')).toBe(true);
  });

  it('相似但不同的域名不放行', () => {
    expect(isWhitelistedHost('evil-ximalaya.com', 'ximalaya')).toBe(false);
    expect(isWhitelistedHost('ximalaya.com.evil.org', 'ximalaya')).toBe(false);
    expect(isWhitelistedHost('xiaoyuzhoufm.cn', 'xiaoyuzhou')).toBe(false);
    expect(isWhitelistedHost('spotify.com.cn', 'other')).toBe(false);
  });

  it('https 且域名合法的链接通过，并给出归一化地址', () => {
    const result = validateExternalUrl('  https://www.xiaoyuzhoufm.com/episode/industry-salon-18  ', 'xiaoyuzhou');
    expect(result.ok).toBe(true);
    expect(result.code).toBeUndefined();
    expect(result.url).toBe('https://www.xiaoyuzhoufm.com/episode/industry-salon-18');
    expect(result.message).toBe('链接通过校验');
  });

  it('http 链接被拒，错误码为 scheme', () => {
    const result = validateExternalUrl('http://www.ximalaya.com/sound/1', 'ximalaya');
    expect(result.ok).toBe(false);
    expect(result.code).toBe('scheme');
    expect(result.message).toContain('https');
  });

  it('空链接被拒，错误码为 empty', () => {
    const result = validateExternalUrl('   ', 'apple');
    expect(result.ok).toBe(false);
    expect(result.code).toBe('empty');
    expect(result.message).toBe('链接为空');
  });

  it('无法解析的字符串被拒，错误码为 unparsable', () => {
    const result = validateExternalUrl('not a url', 'apple');
    expect(result.ok).toBe(false);
    expect(result.code).toBe('unparsable');
    expect(result.message).toContain('无法解析');
  });

  it('域名不在白名单被拒，错误码为 host，并列出允许域名', () => {
    const result = validateExternalUrl('https://www.example.org/show/1', 'apple');
    expect(result.ok).toBe(false);
    expect(result.code).toBe('host');
    expect(result.message).toContain('podcasts.apple.com');
  });

  it('带账号密码的链接被拒，错误码为 credentials', () => {
    const result = validateExternalUrl('https://user:pass@www.ximalaya.com/sound/1', 'ximalaya');
    expect(result.ok).toBe(false);
    expect(result.code).toBe('credentials');
  });
});

describe('保存前整体校验', () => {
  it('已上线且链接为空时报错', () => {
    const result = validateDraft({ status: 'live', externalUrl: '', note: '' }, 'ximalaya');
    expect(result.ok).toBe(false);
    expect(result.errors.url).toBe('状态为「已上线」时必须填写外部分发链接');
    expect(result.normalizedUrl).toBeNull();
  });

  it('非上线状态允许不填链接', () => {
    const result = validateDraft({ status: 'not_submitted', externalUrl: '', note: '' }, 'ximalaya');
    expect(result.ok).toBe(true);
    expect(result.normalizedUrl).toBeNull();
  });

  it('已上线且链接合法时返回归一化地址', () => {
    const result = validateDraft(
      { status: 'live', externalUrl: 'https://www.ximalaya.com/sound/industry-salon-13', note: '回填' },
      'ximalaya',
    );
    expect(result.ok).toBe(true);
    expect(result.normalizedUrl).toBe('https://www.ximalaya.com/sound/industry-salon-13');
  });

  it('备注超过上限时单独报错', () => {
    const result = validateDraft({ status: 'submitted', externalUrl: '', note: '字'.repeat(NOTE_LIMIT + 1) }, 'apple');
    expect(result.ok).toBe(false);
    expect(result.errors.note).toContain('备注最多 200 字');
    expect(result.errors.url).toBeUndefined();
  });
});
