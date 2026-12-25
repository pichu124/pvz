// Nối game với vỏ app Android (app/). Chơi trên trình duyệt thì không có vỏ, mọi thứ ở đây đứng yên.
const native = globalThis.GiuVuonApp;
export const inApp = !!native;

/** Chỗ lưu của app: ghi thẳng xuống máy, vuốt tắt app ngay sau khi thắng cũng không mất. */
export const disk = native && {
  getItem: (k) => native.get(k) ?? null,
  setItem: (k, v) => { if (!native.put(k, v)) throw new Error('máy không cho lưu'); },
  removeItem: (k) => { native.remove(k); },
};

/** web: bản game vừa tải xong, chờ mở lại. app: có vỏ app mới. busy: đang dò. note: kết quả lần dò cuối. */
export const news = { web: 0, app: 0, busy: false, note: '' };
export const info = () => JSON.parse(native.info());
export const setAuto = (on) => native.auto(on);
export const useNew = () => location.reload(); // vỏ app chọn bản mới nhất mỗi lần trang được tải
/** Giữ màn hình sáng khi đang trong trận. */
export const awake = (on) => native?.awake?.(on);
export function installApp() { news.busy = true; news.note = 'Đang tải app mới. Cài xong thì mở lại app nhé.'; native.install(); }
export function check() { news.busy = true; news.note = 'Đang xem có bản mới không…'; native.check(); }

/** Số bản là số phút từ đầu năm 2026 (tools/ban.mjs), hiện ra thành ngày giờ cho dễ hiểu. */
export function when(ban) {
  const d = new Date(Date.UTC(2026, 0, 1) + ban * 60000), two = (n) => String(n).padStart(2, '0');
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} lúc ${two(d.getHours())}:${two(d.getMinutes())}`;
}

const SEEN = 'giu-vuon.ban';
const NOTE = {
  'moi-nhat': () => 'Đang là bản mới nhất.',
  'mat-mang': () => 'Chưa xem được. Kiểm tra mạng rồi thử lại.',
  ban: () => 'Đã tải xong bản mới.',
  app: () => 'Có app mới, bấm Cài app mới.',
  'cai-hong': () => 'Chưa cài được app mới. Thử lại sau.',
  'xin-quyen': () => 'Bật cho phép cài app từ Giữ Vườn, rồi quay lại bấm lần nữa.',
};

export function connect(app) {
  if (!native) return;
  let touched = false;
  addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
  // Vỏ app báo tin. Mới mở app, còn đứng ở trang chủ và chưa chạm gì thì đổi sang bản mới luôn.
  globalThis.giuVuonTin = (kind, n) => {
    news.busy = false;
    news.note = NOTE[kind]?.(n) ?? '';
    if (kind === 'app') news.app = n;
    if (kind === 'ban') {
      news.web = n;
      if (!touched && app.name === 'home' && !document.hidden) { useNew(); return; }
    }
    app.screen?.news?.(kind);
  };
  // Quay lại app sau khi làm việc khác: đổi bản luôn, trừ khi đang dở trận.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && news.web && app.name !== 'battle') useNew(); });
  // Nút lùi của Android làm như phím Esc. Trả false ở trang chủ thì app lui về nền.
  globalThis.giuVuonLui = () => {
    if (app.name === 'home') return false;
    (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return true;
  };
  const { ban } = info(), seen = Number(disk.getItem(SEEN)) || 0;
  if (seen !== ban) { try { disk.setItem(SEEN, String(ban)); } catch { /* máy đầy */ } }
  if (seen && seen < ban) app.toast('Vừa cập nhật bản mới', 2600);
  native.ready();
}
