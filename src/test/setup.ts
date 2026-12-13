import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetMockApi } from '../api/mockApi';

// jsdom 没有实现 createObjectURL，这里用内存地址替代，测试只校验 download 文件名与 CSV 内容
const objectUrls = new Map<string, Blob>();
let objectUrlSeq = 0;

Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  value: (blob: Blob) => {
    objectUrlSeq += 1;
    const href = 'blob:podcast-export-' + objectUrlSeq;
    objectUrls.set(href, blob);
    return href;
  },
});

Object.defineProperty(URL, 'revokeObjectURL', {
  writable: true,
  value: (href: string) => {
    objectUrls.delete(href);
  },
});

export function getObjectUrlBlob(href: string): Blob | undefined {
  return objectUrls.get(href);
}

beforeEach(() => {
  resetMockApi();
  objectUrls.clear();
  objectUrlSeq = 0;
  Object.assign(navigator, {
    clipboard: {
      writeText: vi.fn().mockResolvedValue(undefined),
    },
  });
});

afterEach(() => {
  cleanup();
});
