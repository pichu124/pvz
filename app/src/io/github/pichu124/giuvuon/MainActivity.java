package io.github.pichu124.giuvuon;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Vỏ app: một WebView toàn màn hình mở game từ file nằm sẵn trong máy, không cần mạng.
 * Trang game không được ra mạng; chỉ {@link Updater} ra mạng để tải bản mới. Phía game nói chuyện qua js/shell.js.
 */
public final class MainActivity extends Activity {
    private static final String TAG = "GiuVuon";
    /** Tên miền Google dành riêng cho nội dung nằm trong app, không bao giờ chạm tới mạng thật. */
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
    private static final long CHECK_GAP = 30 * 60 * 1000L;

    // Dùng chung cho cả tiến trình: Android dựng lại màn hình thì lượt tải đang chạy vẫn là một.
    private static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean busy = new AtomicBoolean();
    private static Updater updater;
    private volatile boolean asked;
    private SharedPreferences saves, prefs;
    private volatile Updater.Version version;
    private volatile long checkedAt = -CHECK_GAP;
    private FrameLayout root;
    private WebView web;
    /** Màn hình đang sống, và hộp hỏi cài đang chờ hiện (Android không cho bật nó khi app ở nền). */
    private static MainActivity shown;
    private static Intent question;
    private boolean front;
    private static int crashes;
    private static long crashedAt;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        shown = this;
        saves = getSharedPreferences("tien-trinh", MODE_PRIVATE);
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        AssetManager assets = getApplicationContext().getAssets();
        if (updater == null) try {
            FileList shipped = FileList.parse(new String(Updater.read(getAssets().open("ban.txt"), 1 << 20), "UTF-8"));
            updater = new Updater(new File(getNoBackupFilesDir(), "game"), (p) -> assets.open("web/" + p), shipped, getString(R.string.nguon));
        } catch (IOException e) { throw new IllegalStateException("APK thiếu file game", e); }

        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.go));
        setContentView(root);
        fullScreen();
        openGame();
    }

    /* ---- Trang game ---- */

    @SuppressLint({ "SetJavaScriptEnabled", "AddJavascriptInterface" })
    private void openGame() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.go));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100); // cỡ chữ to của máy làm vỡ bố cục trận
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.addJavascriptInterface(new Bridge(), "GiuVuonApp");
        web.setWebViewClient(new Client());
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(HOME);
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return reply(403, "text/plain", null);
            String path = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
            // Mỗi lần trang chính được tải (mở app, hay game tự tải lại) mới chọn bản, để mọi file cùng một bản.
            if (r.isForMainFrame() || version == null) version = updater.open();
            try {
                InputStream in = version.open(path);
                return in == null ? reply(404, "text/plain", null) : reply(200, type(path), in);
            } catch (IOException e) { Log.w(TAG, path, e); return reply(404, "text/plain", null); }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
        /** Máy thiếu bộ nhớ giết mất trang: dựng lại, trận dở đã được lưu. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeView(v);
            v.destroy();
            if (v != web) return true;
            long now = SystemClock.elapsedRealtime();
            if (now - crashedAt > 5 * 60 * 1000L) crashes = 0;
            crashedAt = now;
            if (++crashes > 3) { web = null; finish(); } // sập liên tục thì thôi, đừng quay vòng mãi
            else openGame();
            return true;
        }
    }

    private static WebResourceResponse reply(int code, String type, InputStream body) {
        Map<String, String> head = Collections.singletonMap("Cache-Control", "no-store");
        return new WebResourceResponse(type, "utf-8", code, code == 200 ? "OK" : "Not available", head, body != null ? body : new ByteArrayInputStream(new byte[0]));
    }

    private static String type(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "json": return "application/json";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }

    /** Báo tin cho js/shell.js. kind chỉ là các từ cố định trong file này. */
    private void tell(String kind, int n) {
        runOnUiThread(() -> { if (web != null && !isDestroyed()) web.evaluateJavascript("window.giuVuonTin&&giuVuonTin('" + kind + "'," + n + ")", null); });
    }

    /** Những gì game gọi được. Chạy ở luồng riêng của WebView. */
    private final class Bridge {
        @JavascriptInterface public String get(String key) { return saves.getString(key, null); }
        @JavascriptInterface public boolean put(String key, String text) { saves.edit().putString(key, text).apply(); return true; }
        @JavascriptInterface public void remove(String key) { saves.edit().remove(key).apply(); }
        @JavascriptInterface public String info() { return "{\"ban\":" + version.manifest.number + ",\"app\":\"" + own().versionName + "\",\"auto\":" + autoOn() + "}"; }
        @JavascriptInterface public void auto(boolean on) { prefs.edit().putBoolean("tu-cap-nhat", on).apply(); if (on) look(false); }
        @JavascriptInterface public void check() { look(true); }
        /** Giữ màn hình sáng trong trận. */
        @JavascriptInterface public void awake(boolean on) { runOnUiThread(() -> { if (web != null) web.setKeepScreenOn(on); }); }
        @JavascriptInterface public void install() { worker.execute(MainActivity.this::install); }
        /** Trang đã mở xong. */
        @JavascriptInterface public void ready() {
            updater.confirm(version.manifest.number);
            if (updater.newest() > version.manifest.number) tell("ban", updater.newest());
            if (autoOn() && SystemClock.elapsedRealtime() - checkedAt > CHECK_GAP) look(false);
        }
        /** Trang không mở được. Trả true nếu đã đổi sang bản khác, trang nên tải lại. */
        @JavascriptInterface public boolean failed() {
            boolean other = updater.reject(version.manifest.number);
            if (!other) look(false); // hết đường lùi: chỉ còn trông vào bản sửa, nên dò kể cả khi đã tắt tự cập nhật
            return other;
        }
    }

    /* ---- Tự cập nhật ---- */

    private boolean autoOn() { return prefs.getBoolean("tu-cap-nhat", true); }

    /** @param button người chơi bấm nút, nên phải trả lời cả khi không có gì mới (kể cả khi đang có lượt dò ngầm) */
    private void look(boolean button) {
        if (button) asked = true;
        if (!busy.compareAndSet(false, true)) return;
        worker.execute(() -> {
            String kind = "mat-mang";
            int n = 0;
            try {
                int now = version.manifest.number;
                if (asked) updater.forgive();
                n = updater.update();
                checkedAt = SystemClock.elapsedRealtime();
                kind = n > now ? "ban" : "moi-nhat";
                if (n <= now) try {
                    int app = shellOffer().code;
                    if (app > own().versionCode) { kind = "app"; n = app; }
                } catch (IOException e) { Log.i(TAG, "chưa xem được vỏ app: " + e.getMessage()); }
            } catch (IOException | RuntimeException e) { Log.i(TAG, "chưa cập nhật được: " + e.getMessage()); }
            busy.set(false);
            boolean answer = asked;
            asked = false;
            if (answer || kind.equals("ban") || kind.equals("app")) tell(kind, n);
        });
    }

    /** Vỏ app mới nhất theo app/apk.txt: "SỐ SHA256 CỠ ĐƯỜNG_DẪN". */
    private static final class Offer { int code; String hash, path; long size; }
    private Offer shellOffer() throws IOException {
        String[] p = new String(updater.fetch("app/apk.txt", 4096), "UTF-8").trim().split(" ");
        try {
            Offer o = new Offer();
            o.code = Integer.parseInt(p[0]); o.hash = p[1]; o.size = Long.parseLong(p[2]); o.path = p[3];
            return o;
        } catch (RuntimeException e) { throw new IOException("app/apk.txt lạ", e); }
    }

    private PackageInfo own() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0); } catch (PackageManager.NameNotFoundException e) { throw new IllegalStateException(e); }
    }

    /** Tải vỏ app mới rồi nhờ Android cài đè. Android tự từ chối APK không cùng khóa ký. */
    private void install() {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            tell("xin-quyen", 0);
            runOnUiThread(() -> startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))));
            return;
        }
        try {
            Offer o = shellOffer();
            byte[] apk = updater.download(o.path, o.hash, o.size);
            PackageInstaller all = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            params.setAppPackageName(getPackageName());
            int id = all.createSession(params);
            try (PackageInstaller.Session session = all.openSession(id)) {
                try (OutputStream out = session.openWrite("app", 0, apk.length)) { out.write(apk); session.fsync(out); }
                Intent back = new Intent(this, Installed.class);
                session.commit(PendingIntent.getBroadcast(this, id, back, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
            }
        } catch (IOException | RuntimeException e) { Log.w(TAG, "không cài được", e); tell("cai-hong", 0); }
    }

    /** Android báo kết quả cài. Khai trong AndroidManifest.xml và không mở cho app khác. */
    public static final class Installed extends BroadcastReceiver {
        @SuppressWarnings("deprecation")
        @Override public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                question = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (shown != null && shown.front) shown.ask();
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                Log.w(TAG, "cài: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
                if (shown != null) shown.tell("cai-hong", status);
            }
        }
    }

    private void ask() {
        if (question == null) return;
        Intent i = question;
        question = null;
        startActivity(i);
    }

    /* ---- Vòng đời và màn hình ---- */

    @Override protected void onResume() {
        super.onResume();
        front = true;
        ask();
        web.onResume();
        hideBars();
        if (version != null && autoOn() && SystemClock.elapsedRealtime() - checkedAt > CHECK_GAP) look(false);
    }
    @Override protected void onPause() { front = false; if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() {
        if (shown == this) shown = null;
        root.removeAllViews();
        if (web != null) web.destroy();
        super.onDestroy();
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }

    /** Game xử lý trước (đóng bảng, tạm dừng, về trang trước); ở trang chủ thì lui về nền. */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.giuVuonLui&&giuVuonLui())", (done) -> { if (!"true".equals(done)) moveTaskToBack(true); });
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) w.getAttributes().layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        // Chừa chỗ cho tai thỏ và bàn phím; phần thừa là màu gỗ của game.
        root.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets a = in.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(a.left, a.top, a.right, a.bottom);
            } else if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null) {
                v.setPadding(in.getDisplayCutout().getSafeInsetLeft(), in.getDisplayCutout().getSafeInsetTop(), in.getDisplayCutout().getSafeInsetRight(), in.getDisplayCutout().getSafeInsetBottom());
            }
            return in;
        });
        hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
}
