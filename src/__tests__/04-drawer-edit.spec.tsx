import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderPage } from '../test/renderPage';

function openCell(episodeId: string, platform: string) {
  fireEvent.click(screen.getByTestId('cell-' + episodeId + '-' + platform));
}

function radioInputs(): HTMLInputElement[] {
  return Array.from(document.querySelectorAll('input[type="radio"]')) as HTMLInputElement[];
}

function chooseStatus(label: string) {
  const input = radioInputs().find((node) => (node.closest('label')?.textContent ?? '').includes(label));
  if (!input) throw new Error('抽屉里找不到状态选项：' + label);
  fireEvent.click(input);
}

function typeUrl(value: string) {
  const input = screen.getByTestId('drawer-url-field').querySelector('input') as HTMLInputElement;
  fireEvent.change(input, { target: { value } });
}

function typeNote(value: string) {
  const area = screen.getByTestId('drawer-note-field').querySelector('textarea') as HTMLTextAreaElement;
  fireEvent.change(area, { target: { value } });
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: '保存' }));
}

describe('单元格抽屉：查看与编辑', () => {
  it('点击单元格打开抽屉，回填当前状态、链接与备注', async () => {
    await renderPage();
    openCell('ep-101', 'other');
    expect(screen.getByTestId('cell-drawer-body')).toBeInTheDocument();
    expect(screen.getByTestId('drawer-episode-title')).toHaveTextContent('从场地运营到产业路由');
    expect(radioInputs()).toHaveLength(6);
    const checked = radioInputs().find((node) => node.checked);
    expect(checked?.closest('label')?.textContent).toContain('已提交');
    const urlInput = screen.getByTestId('drawer-url-field').querySelector('input') as HTMLInputElement;
    expect(urlInput.value).toBe('');
    const note = screen.getByTestId('drawer-note-field').querySelector('textarea') as HTMLTextAreaElement;
    expect(note.value).toContain('等待审核回执');
  });

  it('把未提交改成已上线并回填合法链接后，单元格变为上线并有链接图标', async () => {
    await renderPage();
    openCell('ep-106', 'ximalaya');
    chooseStatus('已上线');
    typeUrl('https://www.ximalaya.com/sound/industry-salon-13');
    typeNote('人工回填上线链接，等待平台回执');
    save();
    expect(screen.queryByTestId('cell-drawer-body')).toBeNull();
    const cell = screen.getByTestId('cell-ep-106-ximalaya');
    expect(cell).toHaveTextContent('已上线');
    expect(cell).toHaveClass('cell--success');
    expect(screen.getByTestId('link-ep-106-ximalaya')).toHaveAttribute(
      'href',
      'https://www.ximalaya.com/sound/industry-salon-13',
    );
  });

  it('已上线但链接为空时保存被拦下，单元格保持原状态', async () => {
    await renderPage();
    openCell('ep-110', 'other');
    chooseStatus('已上线');
    save();
    expect(screen.getByTestId('drawer-url-error')).toHaveTextContent('必须填写外部分发链接');
    expect(screen.getByTestId('cell-drawer-body')).toBeInTheDocument();
    expect(screen.getByTestId('cell-ep-110-other')).toHaveTextContent('未提交');
  });

  it('http 链接立即报错，保存被拦下', async () => {
    await renderPage();
    openCell('ep-110', 'other');
    typeUrl('http://www.spotify.com/show/member-voice');
    const error = screen.getByTestId('drawer-url-error');
    expect(error).toHaveTextContent('链接必须以 https 开头');
    save();
    expect(screen.getByTestId('drawer-url-error')).toHaveTextContent('https');
    expect(screen.getByTestId('cell-ep-110-other')).toHaveTextContent('未提交');
  });

  it('域名不在白名单时报错并列出允许的域名', async () => {
    await renderPage();
    openCell('ep-110', 'other');
    typeUrl('https://example.org/show/member-voice');
    const error = screen.getByTestId('drawer-url-error');
    expect(error).toHaveTextContent('不在白名单内');
    expect(error).toHaveTextContent('spotify.com');
    save();
    expect(screen.getByTestId('drawer-note-field')).toBeInTheDocument();
    expect(screen.getByTestId('cell-ep-110-other')).toHaveTextContent('未提交');
  });

  it('备注输入被限制在 200 字，计数器同步到上限', async () => {
    await renderPage();
    openCell('ep-108', 'ximalaya');
    typeNote('备'.repeat(260));
    const area = screen.getByTestId('drawer-note-field').querySelector('textarea') as HTMLTextAreaElement;
    expect(area.value.length).toBe(200);
    expect(screen.getByTestId('drawer-note-field')).toHaveTextContent('200 / 200 字');
    save();
    expect(screen.queryByTestId('cell-drawer-body')).toBeNull();
  });

  it('改成已提交后单元格变为已提交并写入提交时间', async () => {
    await renderPage();
    openCell('ep-106', 'ximalaya');
    chooseStatus('已提交');
    typeNote('已提交喜马拉雅审核队列');
    save();
    const cell = screen.getByTestId('cell-ep-106-ximalaya');
    expect(cell).toHaveTextContent('已提交');
    expect(cell).toHaveClass('cell--info');
    openCell('ep-106', 'ximalaya');
    expect(screen.getByTestId('cell-drawer-body')).toHaveTextContent('提交时间：2026/12/13');
  });
});
