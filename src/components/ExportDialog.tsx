import { useEffect, useRef, useState } from 'react';
import { Button, Checkbox, Dialog, MessagePlugin } from 'tdesign-react';
import { createExportJob, fetchExportJob } from '../api/mockApi';
import { PLATFORMS } from '../data/platforms';
import { statusLabel } from '../lib/distribution';
import type { Episode, ExportJob, PlatformId } from '../types';
import { ApiLogPanel } from './ApiLogPanel';

interface ExportResult {
  href: string;
  fileName: string;
  bytes: number;
  rowCount: number;
}

interface ExportDialogProps {
  episode: Episode | null;
  onClose: () => void;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 生成导出包：选平台 → 调导出接口 → 轮询结果 → 给出 CSV 下载链接 */
export function ExportDialog({ episode, onClose }: ExportDialogProps) {
  const [selected, setSelected] = useState<PlatformId[]>([]);
  const [job, setJob] = useState<ExportJob | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hrefRef = useRef<string | null>(null);

  useEffect(() => {
    if (!episode) {
      setSelected([]);
      setJob(null);
      setResult(null);
      setError(null);
      setBusy(false);
      return;
    }
    const liveOnes = PLATFORMS.filter((platform) => episode.distributions[platform.id].status === 'live').map(
      (platform) => platform.id,
    );
    setSelected(liveOnes.length > 0 ? liveOnes : PLATFORMS.map((platform) => platform.id));
    setJob(null);
    setResult(null);
    setError(null);
    setBusy(false);
  }, [episode]);

  useEffect(() => {
    return () => {
      if (hrefRef.current !== null) {
        URL.revokeObjectURL(hrefRef.current);
      }
    };
  }, []);

  const handleStart = async () => {
    if (!episode || busy) return;
    if (selected.length === 0) {
      setError('请至少选择一个平台后再导出');
      MessagePlugin.warning('请至少选择一个平台后再导出');
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const created = await createExportJob({ episodeId: episode.id, platforms: selected });
      setJob(created);
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const next = await fetchExportJob(created.exportId);
        setJob(next);
        if (next.status === 'done') {
          const csv = next.csv === undefined ? '' : next.csv;
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
          if (hrefRef.current !== null) URL.revokeObjectURL(hrefRef.current);
          const href = URL.createObjectURL(blob);
          hrefRef.current = href;
          setResult({
            href,
            fileName: next.fileName === undefined ? 'podcast-export.csv' : next.fileName,
            bytes: blob.size,
            rowCount: next.rowCount === undefined ? selected.length : next.rowCount,
          });
          MessagePlugin.success('导出包已生成，可点击下载');
          return;
        }
        await sleep(300);
      }
      setError('导出任务超过等待时间仍未完成，请稍后重试');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '导出失败，请重试');
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <div className="export-footer">
      <span className="export-footer__hint">导出为 CSV（UTF-8），每个选中平台一行</span>
      <div className="export-footer__actions">
        <Button variant="outline" onClick={onClose}>关闭</Button>
        <Button
          theme="primary"
          loading={busy}
          onClick={() => {
            void handleStart();
          }}
          data-testid="export-start"
        >
          {result === null ? '开始导出' : '重新导出'}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog
      visible={episode !== null}
      header={'生成导出包'}
      footer={footer}
      width={640}
      onClose={onClose}
      destroyOnClose
      className="export-dialog"
    >
      {episode === null ? null : (
        <div className="export-body" data-testid="export-dialog-body">
          <div className="export-episode">
            <span className="export-episode__title" data-testid="export-episode-title">{episode.title}</span>
            <span className="export-episode__meta">
              {episode.id} · 发布 {episode.publishedAt.slice(0, 10).replace(/-/g, '/')} · {episode.durationMinutes} 分钟
            </span>
          </div>
          <div className="export-field">
            <span className="export-field__label">选择平台</span>
            <Checkbox.Group
              value={selected}
              onChange={(value) => setSelected(value as PlatformId[])}
              className="export-platforms"
            >
              {PLATFORMS.map((platform) => (
                <Checkbox key={platform.id} value={platform.id} data-testid={'export-platform-' + platform.id}>
                  {platform.name}（{statusLabel(episode.distributions[platform.id].status)}）
                </Checkbox>
              ))}
            </Checkbox.Group>
          </div>
          <div className="export-field">
            <span className="export-field__label">导出内容</span>
            <p className="export-field__text">
              节目标题、发布时间、节目状态、平台、分发状态、外部链接、最近更新、备注；文件名为 podcast-export-节目号-数据时间.csv。
            </p>
          </div>
          {job !== null ? (
            <div className="export-progress" data-testid="export-progress">
              <span className="export-progress__job">任务 {job.exportId}</span>
              <span className="export-progress__state" data-testid="export-state">
                {job.status === 'done' ? '已完成' : '处理中…'}
              </span>
              <span className="export-progress__rows">{job.rowCount === undefined ? 0 : job.rowCount} 行</span>
            </div>
          ) : null}
          {error !== null ? (
            <p className="export-error" data-testid="export-error" role="alert">{error}</p>
          ) : null}
          {result !== null ? (
            <div className="export-result" data-testid="export-result">
              <span className="export-result__label">下载链接</span>
              <a
                className="export-result__link"
                data-testid="export-download"
                href={result.href}
                download={result.fileName}
              >
                {result.fileName}
              </a>
              <span className="export-result__meta" data-testid="export-result-meta">
                {result.rowCount} 行 · {result.bytes} 字节
              </span>
            </div>
          ) : null}
          <ApiLogPanel limit={4} />
        </div>
      )}
    </Dialog>
  );
}
