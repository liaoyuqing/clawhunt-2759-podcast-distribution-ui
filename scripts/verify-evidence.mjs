import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const docs = join(root, 'docs');
const evidence = join(docs, 'evidence');
const checks = join(docs, 'checks');

const problems = [];
const rows = [];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.vite', '.cache', 'evidence']);

function fail(message) {
  problems.push(message);
  console.log('FAIL ' + message);
}

function ok(message) {
  console.log('OK   ' + message);
}

function mustExist(path, label) {
  if (!existsSync(path)) {
    fail(label + ' 不存在：' + relative(root, path));
    return false;
  }
  const size = statSync(path).size;
  if (size === 0) {
    fail(label + ' 为空文件：' + relative(root, path));
    return false;
  }
  rows.push([label, relative(root, path).replace(/\\/g, '/'), String(size)]);
  return true;
}

function countMatches(text, pattern) {
  const found = text.match(pattern);
  return found === null ? 0 : found.length;
}

// 1. 实跑日志
const testLog = join(docs, 'test.log');
if (mustExist(testLog, '单元测试日志')) {
  const text = readFileSync(testLog, 'utf8');
  const passed = /Tests\s+(\d+) passed/.exec(text);
  if (passed === null) fail('测试日志里没有 "Tests N passed" 汇总行');
  const filesPassed = /Test Files\s+(\d+) passed/.exec(text);
  if (filesPassed === null) fail('测试日志里没有 "Test Files N passed" 汇总行');
  if (/failed/.test(text.split('Tests')[1]?.split('\n')[0] ?? '')) fail('测试汇总行里出现 failed');
  if (countMatches(text, /EXIT=0/g) < 1) fail('测试日志里没有 EXIT=0');
  if (passed !== null) ok('测试：' + passed[1] + ' 条通过，测试文件 ' + (filesPassed === null ? '未知' : filesPassed[1]) + ' 个');
}

for (const [name, label] of [
  ['typecheck.log', '类型检查日志'],
  ['build.log', '生产构建日志'],
]) {
  const file = join(docs, name);
  if (mustExist(file, label)) {
    const text = readFileSync(file, 'utf8');
    if (!text.includes('EXIT=0')) fail(label + ' 缺少 EXIT=0 标记');
    else ok(label + '：EXIT=0');
  }
}

// 2. 截图
const shotFiles = existsSync(evidence) ? readdirSync(evidence).filter((name) => name.endsWith('.png')).sort() : [];
if (shotFiles.length < 8) fail('截图数量不足 8 张，实际 ' + shotFiles.length);
else ok('截图数量：' + shotFiles.length);

const shotSizes = new Map();
for (const name of shotFiles) {
  const full = join(evidence, name);
  const buf = readFileSync(full);
  const magic = buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (!magic) {
    fail(name + ' 不是合法 PNG（魔数不符）');
    continue;
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width < 1000 || height < 600) fail(name + ' 尺寸异常 ' + width + 'x' + height);
  if (statSync(full).size < 12000) fail(name + ' 体积过小，疑似空白 ' + statSync(full).size + ' 字节');
  shotSizes.set(name, width + 'x' + height + ' ' + statSync(full).size + ' 字节');
  rows.push(['截图', 'docs/evidence/' + name, width + 'x' + height + ' / ' + statSync(full).size + ' 字节']);
}

const indexLog = join(checks, 'screenshot-index.log');
if (mustExist(indexLog, '截图索引日志')) {
  const lines = readFileSync(indexLog, 'utf8').trimEnd().split('\n').filter((line) => !line.startsWith('#') && line.trim() !== '');
  if (lines.length !== shotFiles.length) fail('截图索引 ' + lines.length + ' 行与 PNG ' + shotFiles.length + ' 张不一致');
  for (const line of lines) {
    const parts = line.split(' | ');
    if (parts.length !== 5) {
      fail('截图索引行字段数不是 5：' + line.slice(0, 80));
      continue;
    }
    const [file, , detail, size] = parts;
    if (!shotFiles.includes(file)) fail('截图索引引用了不存在的图片：' + file);
    if (detail.trim().length < 10) fail('截图索引缺少同值文本：' + file);
    if ((shotSizes.get(file) ?? '').split(' ')[0] !== size) fail('截图索引记录的尺寸与图片实际不符：' + file);
  }
  ok('截图索引：' + lines.length + ' 行，逐行与图片文件、尺寸对齐');
}

// 3. 需求条目 × 实测值对照表
const acLog = join(checks, 'ac-states.log');
if (mustExist(acLog, '需求对照表 ac-states.log')) {
  const lines = readFileSync(acLog, 'utf8').split('\n').filter((line) => !line.startsWith('#') && line.trim() !== '');
  let bad = 0;
  for (const line of lines) {
    const parts = line.split(' | ');
    if (parts.length !== 5) {
      bad += 1;
      fail('ac-states.log 字段数不是 5：' + line.slice(0, 80));
      continue;
    }
    const target = join(root, parts[4].trim());
    if (!existsSync(target)) {
      bad += 1;
      fail('ac-states.log 指向的证据文件不存在：' + parts[4]);
    }
  }
  if (bad === 0) ok('需求对照表：' + lines.length + ' 条，全部 5 字段且证据路径存在');
}

// 4. 卫生扫描（关键词用片段拼接，避免扫描脚本自己命中）
const BANNED = [
  ['c' + 'ph_', '开放平台临时凭据前缀'],
  ['g' + 'ho_', '自动化令牌前缀'],
  ['g' + 'hp_', '自动化令牌前缀'],
  ['Authoriz' + 'ation: Bearer', '明文鉴权头'],
  ['local' + 'host', '本机主机名'],
  ['127.0.' + '0.1', '回环地址'],
  ['place' + 'holder', '填空式文案'],
  ['TO' + 'DO', '待办标记'],
  ['x' + 'xx', '三连字母省略词'],
];
const IPV4 = new RegExp('\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', 'g');
const SHA40 = new RegExp('\\b[0-9a-f]{40}\\b', 'g');
const TEXT_EXT = new Set(['.md', '.json', '.ts', '.tsx', '.js', '.mjs', '.css', '.html', '.log', '.txt', '.yml', '.yaml', '.cjs']);

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const info = statSync(full);
    if (info.isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(full, out);
    } else if (TEXT_EXT.has(extname(name).toLowerCase())) {
      out.push(full);
    }
  }
}

const files = [];
walk(root, files);
const hits = [];
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const rel = relative(root, file).replace(/\\/g, '/');
  for (const [needle, label] of BANNED) {
    const index = text.indexOf(needle);
    if (index >= 0) hits.push(rel + ' 命中' + label + '（' + needle + '）');
  }
  const ip = text.match(IPV4);
  if (ip !== null) hits.push(rel + ' 命中裸 IP：' + ip.join(','));
  const sha = text.match(SHA40);
  if (sha !== null) hits.push(rel + ' 命中 40 位提交号：' + sha.join(','));
}
if (hits.length > 0) {
  for (const hit of hits) fail('卫生扫描 ' + hit);
} else {
  ok('卫生扫描：' + files.length + ' 个文本文件，关键词与裸 IP、40 位提交号命中 0 条');
}

// 5. 汇总
const report = [
  '# 证据自检报告（scripts/verify-evidence.mjs 生成）',
  '# 检查项：实跑日志、截图魔数与尺寸、截图索引对齐、需求对照表、卫生扫描',
  '',
  ...rows.map((row) => row.join(' | ')),
  '',
  problems.length === 0 ? 'RESULT=PASS' : 'RESULT=FAIL ' + problems.length + ' 项',
  'EXIT=' + (problems.length === 0 ? '0' : '1'),
].join('\n');
writeFileSync(join(checks, 'verify-report.log'), report + '\n', 'utf8');
console.log('');
console.log(problems.length === 0 ? '自检通过：RESULT=PASS' : '自检未通过：' + problems.length + ' 项问题');
console.log('报告：docs/checks/verify-report.log');
console.log('EXIT=' + (problems.length === 0 ? 0 : 1));
process.exit(problems.length === 0 ? 0 : 1);
