import { useEffect, useState } from 'react';
import { Button, Drawer, Input, MessagePlugin, Radio, Textarea } from 'tdesign-react';
import { formatDateTime, STATUS_META, STATUS_ORDER } from '../lib/distribution';
import { NOTE_LIMIT, validateDraft, validateExternalUrl } from '../lib/linkValidation';
import type { CellDraft, DistributionStatus, Episode, PlatformId, PlatformMeta } from '../types';

interface CellDrawerProps {
  episode: Episode | null;
  platform: PlatformMeta | null;
  onClose: () => void;
  onSave: (payload: { episodeId: string; platform: PlatformId; draft: CellDraft }) => void;
}

const EMPTY_DRAFT: CellDraft = { status: 'not_submitted', externalUrl: '', note: '' };

/** 单元格抽屉：改状态、回填外链（https + 域名白名单）、写备注 */
export function CellDrawer({ episode, platform, onClose, onSave }: CellDrawerProps) {
  const [draft, setDraft] = useState<CellDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<{ url?: string; note?: string }>({});
  const [touched, setTouched] = useState(false);

  const open = episode !== null && platform !== null;

  useEffect(() => {
    if (!episode || !platform) return;
    const cell = episode.distributions[platform.id];
    setDraft({ status: cell.status, externalUrl: cell.externalUrl === null ? '' : cell.externalUrl, note: cell.note });
    setErrors({});
    setTouched(false);
  }, [episode, platform]);

  if (!open) {
    return null;
  }

  const cell = episode.distributions[platform.id];
  const trimmedUrl = draft.externalUrl.trim();
  const livePreview = trimmedUrl === '' ? null : validateExternalUrl(trimmedUrl, platform.id);
  const urlError = errors.url !== undefined
    ? errors.url
    : touched && livePreview !== null && !livePreview.ok
      ? livePreview.message
      : undefined;

  const handleSave = () => {
    setTouched(true);
    const result = validateDraft(draft, platform.id);
    if (!result.ok) {
      setErrors(result.errors);
      MessagePlugin.warning(result.errors.url !== undefined ? result.errors.url : String(result.errors.note));
      return;
    }
    onSave({
      episodeId: episode.id,
      platform: platform.id,
      draft: {
        status: draft.status,
        externalUrl: result.normalizedUrl === null ? '' : result.normalizedUrl,
        note: draft.note.trim(),
      },
    });
    MessagePlugin.success('已保存：' + episode.title + ' · ' + platform.name);
  };

  const footer = (
    <div className="drawer-footer">
      <span className="drawer-footer__hint">链接保存前会校验 https 与平台域名白名单</span>
      <div className="drawer-footer__actions">
        <Button variant="outline" onClick={onClose}>取消</Button>
        <Button theme="primary" onClick={handleSave} data-testid="drawer-save">保存</Button>
      </div>
    </div>
  );

  return (
    <Drawer
      visible={open}
      placement="right"
      size="520px"
      header={'分发详情 · ' + platform.name}
      footer={footer}
      onClose={onClose}
      destroyOnClose
      className="cell-drawer"
    >
      <div className="drawer-body" data-testid="cell-drawer-body">
        <div className="drawer-episode">
          <span className="drawer-episode__title" data-testid="drawer-episode-title">{episode.title}</span>
          <span className="drawer-episode__meta">
            <span>节目状态：{episode.status === 'published' ? '已发布' : episode.status === 'scheduled' ? '已排期' : '草稿'}</span>
            <span>发布时间：{formatDateTime(episode.publishedAt)}</span>
            <span>最近更新：{formatDateTime(cell.updatedAt)}</span>
            <span>提交时间：{cell.submittedAt === null ? '未提交' : formatDateTime(cell.submittedAt)}</span>
          </span>
        </div>

        <div className="drawer-field">
          <span className="drawer-field__label">分发状态</span>
          <Radio.Group
            value={draft.status}
            onChange={(value) => {
              setDraft({ ...draft, status: value as DistributionStatus });
              setErrors({ ...errors, url: undefined });
            }}
            className="status-radios"
          >
            {STATUS_ORDER.map((status) => (
              <Radio
                key={status}
                value={status}
                className={'status-radio status-radio--' + STATUS_META[status].tone}
                data-testid={'status-option-' + status}
              >
                {STATUS_META[status].label}
              </Radio>
            ))}
          </Radio.Group>
        </div>

        <label className="drawer-field drawer-field--url" data-testid="drawer-url-field">
          <span className="drawer-field__label">外部链接</span>
          <Input
            name="external-url"
            value={draft.externalUrl}
            status={urlError === undefined ? 'default' : 'error'}
            onChange={(value) => {
              setDraft({ ...draft, externalUrl: String(value) });
              setTouched(true);
              setErrors({ ...errors, url: undefined });
            }}
          />
          <p className="drawer-field__help">
            只接受 https；域名需属于 {platform.whitelist.join('、')}（含子域名）。
          </p>
          {urlError !== undefined ? (
            <p className="drawer-field__error" data-testid="drawer-url-error" role="alert">{urlError}</p>
          ) : null}
          {urlError === undefined && trimmedUrl !== '' && livePreview !== null && livePreview.ok ? (
            <p className="drawer-field__ok" data-testid="drawer-url-ok">{'校验通过：' + livePreview.url}</p>
          ) : null}
        </label>

        <label className="drawer-field drawer-field--note" data-testid="drawer-note-field">
          <span className="drawer-field__label">备注</span>
          <Textarea
            name="cell-note"
            value={draft.note}
            maxlength={NOTE_LIMIT}
            autosize={{ minRows: 3, maxRows: 6 }}
            onChange={(value) => setDraft({ ...draft, note: String(value) })}
          />
          <p className="drawer-field__help">
            {draft.note.length} / {NOTE_LIMIT} 字 · 备注会进入导出包 CSV
          </p>
          {errors.note !== undefined ? (
            <p className="drawer-field__error" data-testid="drawer-note-error" role="alert">{errors.note}</p>
          ) : null}
        </label>

        <div className="drawer-history">
          <span className="drawer-history__label">状态说明</span>
          <span className="drawer-history__text">{STATUS_META[draft.status].hint}</span>
        </div>
      </div>
    </Drawer>
  );
}
