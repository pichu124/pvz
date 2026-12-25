import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, current, listing, webFiles } from '../tools/ban.mjs';

test('app/ban.txt khớp với game hiện tại (chạy `npm run ban` nếu hỏng)', () => {
  const { number, body } = current();
  assert.ok(number >= 1);
  assert.equal(body, listing());
});

test('danh sách bản có đủ mọi file game tự nạp', () => {
  const have = new Set(webFiles());
  for (const p of have) {
    if (!/\.(js|html|css)$/.test(p)) continue;
    const text = readFileSync(join(ROOT, p), 'utf8');
    const refs = p.endsWith('.js') ? [...text.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)] : p.endsWith('.css') ? [...text.matchAll(/url\(["']?(?!data:|#)([^"')]+)/g)] : [...text.matchAll(/(?:src|href)="(?!data:|#|https?:)([^"]+)"/g)];
    for (const [, r] of refs) assert.ok(have.has(join(p, '..', r).replaceAll('\\', '/')), `${p} cần ${r}`);
    assert.match(p, /^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/, 'app chỉ nhận đường dẫn thường');
  }
});

test('app/apk.txt khớp với file APK', () => {
  const [code, hash, size, path] = readFileSync(join(ROOT, 'app/apk.txt'), 'utf8').trim().split(' ');
  const apk = readFileSync(join(ROOT, path)), manifest = readFileSync(join(ROOT, 'app/AndroidManifest.xml'), 'utf8');
  assert.equal(createHash('sha256').update(apk).digest('hex'), hash);
  assert.equal(String(apk.length), size);
  assert.ok(manifest.includes(`versionCode="${code}"`));
});
