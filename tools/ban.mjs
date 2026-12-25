// Ghi app/ban.txt: danh sách file của game kèm mã băm, để app Android biết có bản mới và tải đúng file đã đổi.
// Chạy `npm run ban` sau khi sửa game và trước khi gộp vào main.
// Số bản là số phút từ đầu năm 2026 nên không bao giờ trùng: gỡ một bản hỏng (git revert) rồi chạy lại cũng ra số mới,
// hai nhánh cùng sửa thì git báo xung đột ở dòng đầu thay vì gộp êm với một số giống nhau.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const FILE = join(ROOT, 'app/ban.txt');

/** Mọi file trình duyệt cần để chạy game. */
export function webFiles(root = ROOT) {
  const inside = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? inside(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  return ['index.html', ...inside('css'), ...inside('js')].filter((p) => !/(^|\/)\./.test(p)).sort();
}
export const listing = (root = ROOT) => webFiles(root).map((p) => { const b = readFileSync(join(root, p)); return `${createHash('sha256').update(b).digest('hex')} ${b.length} ${p}\n`; }).join('');

/** Bản đang ghi trong app/ban.txt: { number, body }. */
export function current(file = FILE) {
  try { const t = readFileSync(file, 'utf8'), i = t.indexOf('\n'); return { number: Number(/^giu-vuon (\d+)$/.exec(t.slice(0, i))[1]), body: t.slice(i + 1) }; } catch { return { number: 0, body: '' }; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const old = current(), body = listing();
  if (old.body === body && process.argv.includes('--neu-doi')) console.log(`Bản ${old.number}, không có gì đổi.`);
  else {
    const a = new Set(old.body.split('\n')), n = body.split('\n').filter((l) => l && !a.has(l)).length;
    const number = Math.max(old.number + 1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 60000));
    writeFileSync(FILE, `giu-vuon ${number}\n${body}`);
    console.log(`Bản ${number}: ${n} file mới hoặc đã đổi.`);
  }
}
