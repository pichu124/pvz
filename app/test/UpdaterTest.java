package io.github.pichu124.giuvuon;

import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;

/** Kiểm phần cập nhật bằng máy chủ HTTP thật chạy trên máy này: app/test.sh */
public final class UpdaterTest {
    static final Map<String, byte[]> web = new ConcurrentHashMap<>();
    static final List<String> asked = new ArrayList<>();
    static int failed = 0;
    static String base;

    interface Body { void run() throws Exception; }
    static void test(String name, Body b) {
        web.clear(); asked.clear();
        try { b.run(); System.out.println("ok   " + name); } catch (Throwable t) { failed++; System.out.println("HỎNG " + name + ": " + t); }
    }
    static void eq(Object a, Object b) { if (!a.equals(b)) throw new AssertionError(a + " khác " + b); }

    static Map<String, String> files(String... kv) { Map<String, String> m = new TreeMap<>(); for (int i = 0; i < kv.length; i += 2) m.put(kv[i], kv[i + 1]); return m; }
    static String list(int n, Map<String, String> files) {
        StringBuilder s = new StringBuilder("giu-vuon " + n + "\n");
        files.forEach((p, t) -> s.append(Updater.hash(t.getBytes())).append(' ').append(t.getBytes().length).append(' ').append(p).append('\n'));
        return s.toString();
    }
    static void publish(int n, Map<String, String> files) { files.forEach((p, t) -> web.put(p, t.getBytes())); web.put("app/ban.txt", list(n, files).getBytes()); }
    static Updater app(File dir, int n, Map<String, String> files) throws IOException {
        return new Updater(dir, (p) -> { String t = files.get(p); if (t == null) throw new IOException("không có " + p); return new ByteArrayInputStream(t.getBytes()); }, FileList.parse(list(n, files)), base);
    }
    static File dir() throws IOException { return Files.createTempDirectory("gv").toFile(); }
    static String text(Updater.Version v, String path) throws IOException { try (InputStream in = v.open(path)) { return in == null ? "không có" : new String(Updater.read(in, 1 << 20)); } }
    static void refuses(Body b) throws Exception { try { b.run(); } catch (IOException e) { return; } throw new AssertionError("đáng ra phải từ chối"); }

    static final Map<String, String> V1 = files("index.html", "trang 1", "js/a.js", "a1", "js/b.js", "b1");
    static final Map<String, String> V2 = files("index.html", "trang 1", "js/a.js", "a2", "js/c.js", "c2");
    static final Map<String, String> V3 = files("index.html", "trang 3", "js/a.js", "a3");

    public static void main(String[] args) throws Exception {
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        s.createContext("/", (x) -> {
            String p = x.getRequestURI().getPath().substring(1);
            synchronized (asked) { asked.add(p); }
            byte[] b = web.get(p);
            x.sendResponseHeaders(b == null ? 404 : 200, b == null ? -1 : b.length);
            if (b != null) x.getResponseBody().write(b);
            x.close();
        });
        s.start();
        base = "http://127.0.0.1:" + s.getAddress().getPort() + "/";

        test("mới cài: dùng bản đi kèm", () -> { Updater u = app(dir(), 1, V1); eq(u.open().manifest.number, 1); eq(text(u.open(), "js/a.js"), "a1"); eq(text(u.open(), "../x"), "không có"); });
        test("có bản mới: chỉ tải file đổi, trang đang mở giữ bản cũ, mở lại là bản mới", () -> {
            Updater u = app(dir(), 1, V1); Updater.Version old = u.open(); publish(2, V2);
            eq(u.update(), 2); eq(asked, Arrays.asList("app/ban.txt", "js/a.js", "js/c.js"));
            eq(text(old, "js/a.js"), "a1");
            Updater.Version v = u.open(); eq(v.manifest.number, 2); eq(text(v, "js/a.js"), "a2"); eq(text(v, "index.html"), "trang 1"); eq(text(v, "js/b.js"), "không có");
        });
        test("tắt app mở lại vẫn là bản mới; dò lại không tải gì thêm", () -> {
            File d = dir(); Updater u = app(d, 1, V1); publish(2, V2); u.update(); u.open(); u.confirm(2);
            asked.clear(); Updater w = app(d, 1, V1); eq(w.open().manifest.number, 2); eq(w.update(), 2); eq(asked, Arrays.asList("app/ban.txt"));
        });
        test("máy chủ mất mạng hay chưa có danh sách: giữ nguyên bản cũ", () -> { Updater u = app(dir(), 1, V1); refuses(u::update); eq(u.open().manifest.number, 1); });
        test("file tải về sai nội dung: không dùng, lần sau tải tiếp phần còn thiếu", () -> {
            Updater u = app(dir(), 1, V1); publish(2, V2); web.put("js/c.js", "cũ".getBytes());
            refuses(u::update); eq(u.open().manifest.number, 1);
            web.put("js/c.js", "c2".getBytes()); asked.clear(); eq(u.update(), 2); eq(asked, Arrays.asList("app/ban.txt", "js/c.js")); eq(u.open().manifest.number, 2);
        });
        test("file dài hơn khai báo bị chặn", () -> { Updater u = app(dir(), 1, V1); publish(2, V2); web.put("js/c.js", new byte[5000000]); refuses(u::update); });
        test("bản mới mở 3 lần không lên: quay về bản đi kèm và không tải lại số đó", () -> {
            File d = dir(); Updater u = app(d, 1, V1); publish(2, V2); u.update();
            for (int i = 0; i < 3; i++) eq(app(d, 1, V1).open().manifest.number, 2);
            Updater w = app(d, 1, V1); eq(w.open().manifest.number, 1); eq(w.update(), 1); eq(w.open().manifest.number, 1);
            w.forgive(); eq(w.update(), 2); eq(w.open().manifest.number, 2); // tự bấm thì được thử lại
            publish(3, V3); eq(w.update(), 3); eq(text(w.open(), "js/a.js"), "a3");
        });
        test("bản mới báo hỏng: quay về bản tốt gần nhất, không phải bản đi kèm", () -> {
            Updater u = app(dir(), 1, V1); publish(2, V2); u.update(); u.open(); u.confirm(2); publish(3, V3); u.update(); eq(u.open().manifest.number, 3);
            eq(u.reject(3), true); Updater.Version v = u.open(); eq(v.manifest.number, 2); eq(text(v, "js/a.js"), "a2"); eq(u.reject(2), false);
        });
        test("bản đã báo tốt không bị bỏ oan", () -> { Updater u = app(dir(), 1, V1); publish(2, V2); u.update(); u.open(); u.confirm(2); eq(u.reject(2), false); for (int i = 0; i < 9; i++) eq(u.open().manifest.number, 2); });
        test("trang bản cũ báo muộn không xác nhận nhầm bản mới", () -> { Updater u = app(dir(), 1, V1); publish(2, V2); u.update(); u.confirm(1); u.open(); eq(u.reject(2), true); });
        test("bản đi kèm không mở được và không có gì khác: báo không còn đường lùi", () -> { Updater u = app(dir(), 1, V1); u.open(); eq(u.reject(1), false); });
        test("bản sửa về tới trong lúc bản hỏng đang mở: giữ bản sửa", () -> {
            Updater u = app(dir(), 1, V1); publish(2, V2); u.update(); eq(u.open().manifest.number, 2); publish(3, V3); eq(u.update(), 3);
            eq(u.reject(2), true); eq(u.open().manifest.number, 3); u.confirm(3); eq(u.reject(3), false);
        });
        test("bản tốt báo muộn sau khi bản mới hơn đã về: vẫn được nhớ làm chỗ lùi", () -> {
            Updater u = app(dir(), 1, V1); publish(2, V2); u.update(); u.open(); publish(3, V3); u.update(); u.confirm(2); eq(u.open().manifest.number, 3); eq(u.reject(3), true); eq(u.open().manifest.number, 2);
        });
        test("xác nhận bản cũ giữa lúc đang tải bản mới không xóa mất file vừa tải", () -> {
            File d = dir(); Updater u = app(d, 1, V1); publish(2, V2); u.update(); u.open(); publish(3, V3); web.remove("js/a.js"); refuses(u::update);
            u.confirm(2); web.put("js/a.js", "a3".getBytes()); asked.clear(); eq(u.update(), 3); eq(asked, Arrays.asList("app/ban.txt", "js/a.js")); eq(u.open().manifest.number, 3);
        });
        test("cài APK mới hơn: dùng bản trong APK", () -> { File d = dir(); Updater u = app(d, 1, V1); publish(2, V2); u.update(); u.open(); u.confirm(2); eq(app(d, 3, V3).open().manifest.number, 3); });
        test("APK mới đổi file đi kèm làm bản tải về thiếu file: về bản đi kèm rồi tải bù", () -> {
            File d = dir(); Updater u = app(d, 1, V1); publish(3, V2); u.update(); u.open(); u.confirm(3);
            Updater w = app(d, 2, files("index.html", "trang 2", "js/a.js", "a1")); eq(w.open().manifest.number, 2); eq(w.update(), 3); eq(text(w.open(), "index.html"), "trang 1");
        });
        test("dọn file của bản cũ, giữ đủ bản đang dùng", () -> {
            File d = dir(); Updater u = app(d, 1, V1); publish(2, V2); u.update(); u.open(); u.confirm(2); publish(3, V3); u.update(); u.open(); u.confirm(3); u.update();
            eq(new File(d, "kho").list().length, 2); eq(new File(d, "ban-2.txt").exists(), false); eq(app(d, 1, V1).open().manifest.number, 3);
        });
        test("file trạng thái hỏng: vẫn mở được", () -> { File d = dir(); Files.write(new File(d, "trang-thai").toPath(), "\\u00zz".getBytes()); eq(app(d, 1, V1).open().manifest.number, 1); });
        test("danh sách lạ bị từ chối", () -> {
            String h = Updater.hash(new byte[0]);
            for (String t : new String[] { "", "<html>404</html>", "giu-vuon x\n", "giu-vuon 2\n", "giu-vuon 2\n" + h + " 0 ../index.html\n", "giu-vuon 2\n" + h + " 0 /etc/x\n" + h + " 0 index.html\n", "giu-vuon 2\n" + h + " 0 js/../../x\n" + h + " 0 index.html\n", "giu-vuon 2\n" + h + " 99999999 index.html\n", "giu-vuon 0\n" + h + " 0 index.html\n", "giu-vuon 2\nabc 0 index.html\n" }) refuses(() -> FileList.parse(t));
        });
        s.stop(0);
        System.out.println(failed == 0 ? "tất cả đều qua" : failed + " bài hỏng");
        System.exit(failed == 0 ? 0 : 1);
    }
}
