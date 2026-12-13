import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PLATFORMS } from '../data/platforms';
import { getObjectUrlBlob } from '../test/setup';
import { renderPage } from '../test/renderPage';

function openExport(episodeId: string) {
  const wrap = screen.getByTestId('export-wrap-' + episodeId);
  fireEvent.click(wrap.querySelector('button') as HTMLButtonElement);
}

function checkedPlatforms(): string[] {
  return Array.from(document.querySelectorAll('.export-platforms input[type="checkbox"]')).flatMap((node) => {
    const input = node as HTMLInputElement;
    return input.checked ? [input.value] : [];
  });
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function startExport() {
  fireEvent.click(screen.getByRole('button', { name: '开始导出' }));
}

describe('生成导出包', () => {
  it('点行内按钮打开导出对话框，默认勾选该期已上线的平台', async () => {
    await renderPage();
    openExport('ep-101');
    expect(screen.getByTestId('export-dialog-body')).toBeInTheDocument();
    expect(screen.getByTestId('export-episode-title')).toHaveTextContent('从场地运营到产业路由');
    expect(checkedPlatforms().sort()).toEqual(['apple', 'xiaoyuzhou', 'ximalaya']);
    expect(screen.getByRole('button', { name: '开始导出' })).toBeEnabled();
  });

  it('导出完成后给出下载链接与文件名、行数', async () => {
    await renderPage();
    openExport('ep-101');
    startExport();
    const result = await screen.findByTestId('export-result', undefined, { timeout: 8000 });
    expect(result).toHaveTextContent('下载链接');
    const link = screen.getByTestId('export-download');
    expect(link).toHaveAttribute('download', 'podcast-export-ep-101-20261213-1000.csv');
    expect(link.getAttribute('href')).toMatch(/^blob:/);
    expect(screen.getByTestId('export-result-meta')).toHaveTextContent('3 行');
    expect(screen.getByTestId('export-state')).toHaveTextContent('已完成');
  });

  it('下载到的 CSV 含表头与所选平台的三行数据', async () => {
    await renderPage();
    openExport('ep-101');
    startExport();
    const link = await screen.findByTestId('export-download', undefined, { timeout: 8000 });
    const href = link.getAttribute('href') as string;
    const blob = getObjectUrlBlob(href);
    expect(blob).toBeDefined();
    const text = await readBlob(blob as Blob);
    const lines = text.trimEnd().split('\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('节目ID,节目名称,发布时间,节目状态,平台,分发状态,外部链接,最近更新,备注,导出时间');
    expect(text).toContain('ep-101');
    expect(text).toContain('小宇宙');
    expect(text).toContain('已上线');
    expect(text).toContain('https://www.xiaoyuzhoufm.com/episode/industry-salon-18');
    expect(text).toContain('2026/12/13 10:00');
    expect(lines[1].split(',')).toHaveLength(10);
  });

  it('全部未提交的节目默认勾选全部 4 个平台，导出 4 行', async () => {
    await renderPage();
    openExport('ep-110');
    expect(checkedPlatforms().sort()).toEqual(PLATFORMS.map((platform) => platform.id).sort());
    startExport();
    const meta = await screen.findByTestId('export-result-meta', undefined, { timeout: 8000 });
    expect(meta).toHaveTextContent('4 行');
  });

  it('取消全部平台后点导出会被拦下并提示至少选一个平台', async () => {
    await renderPage();
    openExport('ep-101');
    for (const node of Array.from(document.querySelectorAll('.export-platforms input[type="checkbox"]'))) {
      if ((node as HTMLInputElement).checked) {
        fireEvent.click(node);
      }
    }
    expect(checkedPlatforms()).toHaveLength(0);
    expect(screen.getByRole('button', { name: '开始导出' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: '开始导出' }));
    expect(screen.getByTestId('export-error')).toHaveTextContent('请至少选择一个平台');
    expect(screen.queryByTestId('export-result')).toBeNull();
  });

  it('导出对话框内能看到导出接口的调用记录', async () => {
    await renderPage();
    openExport('ep-101');
    startExport();
    await screen.findByTestId('export-result', undefined, { timeout: 8000 });
    const rows = Array.from(document.querySelectorAll('[data-testid="api-log-row"]'));
    const calls = rows.map((row) => (row.getAttribute('data-method') ?? '') + ' ' + (row.getAttribute('data-path') ?? ''));
    expect(calls).toContain('POST /mock-api/exports');
    expect(calls.filter((call) => call.startsWith('GET /mock-api/exports/exp-')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('export-dialog-body')).toBeInTheDocument();
  });
});
