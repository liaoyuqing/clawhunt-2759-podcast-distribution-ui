import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..');
const evidenceDir = join(repoRoot, 'docs', 'evidence');
const checksDir = join(repoRoot, 'docs', 'checks');
const indexLog = join(checksDir, 'screenshot-index.log');

const origin = process.env.PREVIEW_ORIGIN;
if (!origin) {
  console.error('缺少环境变量 PREVIEW_ORIGIN：请传入已启动的预览服务地址（含协议与端口）。');
  process.exit(2);
}
const edgePath = process.env.EDGE_PATH;
const exe = edgePath && existsSync(edgePath) ? edgePath : undefined;

mkdirSync(evidenceDir, { recursive: true });
mkdirSync(checksDir, { recursive: true });

const VAULT = '会员空间平台 · 工作台';
const shots = [];

function pngSize(path) {
  const buf = readFileSync(path);
  const magicOk = buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
    && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
  if (!magicOk) throw new Error('PNG 魔数校验失败：' + path);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height, bytes: buf.length };
}

function record(file, scene, detail) {
  const full = join(evidenceDir, file);
  const size = pngSize(full);
  const stat = statSync(full);
  if (stat.size < 12000) throw new Error('截图体积异常（可能空白页）：' + file + ' ' + stat.size + ' 字节');
  if (size.width < 1000 || size.height < 600) throw new Error('截图尺寸异常：' + file + ' ' + size.width + 'x' + size.height);
  shots.push({ file, scene, detail: detail.replace(/\s*\|\s*/g, ' · ').replace(/\s+/g, ' ').trim(), width: size.width, height: size.height, bytes: size.bytes });
  console.log('已保存 ' + file + ' ' + size.width + 'x' + size.height + ' ' + size.bytes + ' 字节');
}

const browser = await chromium.launch({ executablePath: exe, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
try {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
} catch {
  console.log('未授予剪贴板权限，复制按钮可能走降级路径');
}
const page = await context.newPage();
await page.goto(origin + '/podcast/distribution', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-testid="distribution-matrix"]', { timeout: 30000 });
await page.waitForSelector('[data-testid="api-log-row"]', { timeout: 15000 });

async function text(selector) {
  const node = page.locator(selector).first();
  return ((await node.textContent()) ?? '').replace(/\s+/g, ' ').trim();
}

async function rowIds() {
  return page.$$eval('[data-testid^="row-ep-"]', (nodes) =>
    nodes.map((node) => (node.getAttribute('data-testid') ?? '').replace('row-', '')),
  );
}

// 1 矩阵全景
const rowCount = await text('[data-testid="row-count"]');
const stats = [await text('[data-testid="stat-episodes"]'), await text('[data-testid="stat-pending"]'), await text('[data-testid="stat-stale"]')].join(' / ');
const overviewIds = await rowIds();
await page.screenshot({ path: join(evidenceDir, '01-matrix-overview.png'), fullPage: true });
record('01-matrix-overview.png', '分发矩阵全景（10 期 × 4 平台 + 状态图例 + 接口记录）', rowCount + ' | 统计 ' + stats + ' | 行顺序 ' + overviewIds.join(','));

// 2 抽屉打开（待下架单元格）
await page.click('[data-testid="cell-ep-102-ximalaya"]');
await page.waitForSelector('[data-testid="cell-drawer-body"]', { timeout: 10000 });
const drawerTitle = await text('[data-testid="drawer-episode-title"]');
const drawerBody = await text('[data-testid="cell-drawer-body"]');
await page.screenshot({ path: join(evidenceDir, '02-drawer-open.png') });
record('02-drawer-open.png', '点待下架单元格打开抽屉，回填状态/链接/备注', drawerTitle + ' | 抽屉含「' + (drawerBody.includes('待下架') ? '待下架' : '未知状态') + '」| 备注片段 ' + drawerBody.slice(0, 60));

// 3 http 链接报错
await page.fill('[data-testid="drawer-url-field"] input', 'http://www.ximalaya.com/sound/industry-salon-17');
await page.waitForSelector('[data-testid="drawer-url-error"]', { timeout: 5000 });
const httpError = await text('[data-testid="drawer-url-error"]');
await page.screenshot({ path: join(evidenceDir, '03-drawer-http-error.png') });
record('03-drawer-http-error.png', '抽屉里填 http 链接，前端即时校验报错', httpError);

// 4 域名不在白名单报错
await page.fill('[data-testid="drawer-url-field"] input', 'https://example.org/sound/industry-salon-17');
await page.waitForFunction(
  () => (document.querySelector('[data-testid="drawer-url-error"]')?.textContent ?? '').includes('白名单'),
  undefined,
  { timeout: 5000 },
);
const hostError = await text('[data-testid="drawer-url-error"]');
await page.screenshot({ path: join(evidenceDir, '04-drawer-domain-error.png') });
record('04-drawer-domain-error.png', '抽屉里填非白名单域名，报错并列出允许域名', hostError);
await page.getByRole('button', { name: '取消' }).click();
await page.waitForTimeout(500);

// 5 只看待下架（置顶 + 标红）
await page.click('[data-testid="filter-pending-wrap"] .t-checkbox');
await page.waitForFunction(
  () => (document.querySelector('[data-testid="row-count"]')?.textContent ?? '').includes('2 / 10'),
  undefined,
  { timeout: 5000 },
);
const pendingIds = await rowIds();
const pendingFlag = await text('[data-testid="row-ep-102"]');
await page.screenshot({ path: join(evidenceDir, '05-filter-pending.png'), fullPage: true });
record('05-filter-pending.png', '勾选「只看待下架」：2 行全部置顶标红', (await text('[data-testid="row-count"]')) + ' | 行顺序 ' + pendingIds.join(',') + ' | 首行含 ' + (pendingFlag.includes('待下架') ? '待下架标记' : '缺标记'));

// 6 只看已提交超过 7 天
await page.click('[data-testid="filter-pending-wrap"] .t-checkbox');
await page.click('[data-testid="filter-stale-wrap"] .t-checkbox');
await page.waitForFunction(
  () => (document.querySelector('[data-testid="row-count"]')?.textContent ?? '').includes('4 / 10'),
  undefined,
  { timeout: 5000 },
);
const staleIds = await rowIds();
const staleMarks = await page.$$eval('[data-testid^="stale-ep-"]', (nodes) => nodes.map((node) => ((node.textContent ?? '').replace(/\s+/g, ' ').trim())));
await page.screenshot({ path: join(evidenceDir, '06-filter-stale.png'), fullPage: true });
record('06-filter-stale.png', '勾选「只看已提交超过 7 天」：4 行并标超期天数', (await text('[data-testid="row-count"]')) + ' | 行顺序 ' + staleIds.join(',') + ' | ' + staleMarks.join(' / '));

// 7 导出包下载
await page.getByRole('button', { name: '重置筛选' }).click();
await page.click('[data-testid="export-wrap-ep-101"] button');
await page.waitForSelector('[data-testid="export-dialog-body"]', { timeout: 10000 });
await page.getByRole('button', { name: '开始导出' }).click();
await page.waitForSelector('[data-testid="export-download"]', { timeout: 20000 });
const downloadName = await text('[data-testid="export-download"]');
const downloadMeta = await text('[data-testid="export-result-meta"]');
await page.screenshot({ path: join(evidenceDir, '07-export-download.png') });
record('07-export-download.png', '选平台生成导出包，完成后给出 CSV 下载链接', downloadName + ' | ' + downloadMeta);

// 8 Feed 复制
await page.getByRole('button', { name: '关闭' }).click();
await page.click('[data-testid="copy-wrap-industry-salon"] button');
await page.waitForFunction(
  () => (document.querySelector('[data-testid="copy-wrap-industry-salon"]')?.textContent ?? '').includes('已复制'),
  undefined,
  { timeout: 5000 },
);
const feedBar = await text('[data-testid="feed-bar"]');
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await page.screenshot({ path: join(evidenceDir, '08-feed-copied.png') });
record('08-feed-copied.png', '页头三条栏目 Feed，点复制后按钮显示「已复制」', feedBar.slice(0, 200));

const header = [
  '# 截图证据索引（由 scripts/capture-screenshots.mjs 生成）',
  '# 采集口径：Edge 无头浏览器 1440x900 视口，页面 /podcast/distribution，mock 数据时间 ' + VAULT,
  '# file | 场景 | 关键文本（与截图同屏同值） | 像素尺寸 | 字节数',
];
const rows = shots.map((shot) => [shot.file, shot.scene, shot.detail, shot.width + 'x' + shot.height, String(shot.bytes)].join(' | '));
writeFileSync(indexLog, header.concat(rows).join('\n') + '\n', 'utf8');
console.log('截图索引已写入 docs/checks/screenshot-index.log，共 ' + shots.length + ' 张');
const files = readdirSync(evidenceDir).filter((name) => name.endsWith('.png'));
console.log('docs/evidence 下 PNG 数量：' + files.length);
await browser.close();
