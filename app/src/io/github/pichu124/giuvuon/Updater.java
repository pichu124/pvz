package io.github.pichu124.giuvuon;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.Properties;
import java.util.Set;

/**
 * Giữ và tải các bản game. Không dính gì tới Android để kiểm được bằng Java thường (app/test).
 *
 * Bản đi kèm trong APK luôn còn đó làm chỗ dựa. Bản tải về chỉ gồm những file khác bản đi kèm, cất theo mã băm
 * trong kho/, cộng một danh sách bản-SỐ.txt. Bản mới được dùng khi đủ mọi file đúng mã băm, và phải tự báo
 * "đã mở được" (confirm); mở {@link #MAX_TRIES} lần không báo, hoặc báo hỏng (reject), thì quay về bản trước.
 */
final class Updater {
    static final int MAX_TRIES = 3;

    interface Source { InputStream open(String path) throws IOException; }

    /** Một bản game đang được phục vụ. Trang đang mở giữ nguyên bản của nó dù bản mới vừa tải xong. */
    final class Version {
        final FileList manifest;
        Version(FileList manifest) { this.manifest = manifest; }
        InputStream open(String path) throws IOException {
            FileList.Entry e = manifest.files.get(path);
            if (e == null) return null;
            File f = blob(e.hash);
            if (f.isFile() && f.length() == e.size) return new FileInputStream(f);
            FileList.Entry b = shipped.files.get(path);
            return b != null && b.hash.equals(e.hash) ? bundled.open(path) : null;
        }
    }

    private final File dir;
    private final Source bundled;
    private final FileList shipped;
    private final String base;
    private final Properties state = new Properties();

    /** @param base địa chỉ gốc để tải, có dấu / ở cuối */
    Updater(File dir, Source bundled, FileList shipped, String base) {
        this.dir = dir; this.bundled = bundled; this.shipped = shipped; this.base = base;
        new File(dir, "kho").mkdirs();
        try (InputStream in = new FileInputStream(new File(dir, "trang-thai"))) { state.load(in); } catch (IOException | IllegalArgumentException e) { state.clear(); }
    }

    /* ---- Chọn bản ---- */

    /** Bản để mở trang lần này. Gọi đúng một lần cho mỗi lần trang chính được tải. */
    synchronized Version open() {
        int next = num("moi");
        if (next > shipped.number && next != num("tot")) {
            if (num("thu") >= MAX_TRIES) reject(next);
            else {
                FileList m = stored(next);
                if (m != null) { set("thu", num("thu") + 1); return new Version(m); }
                set("moi", 0); // thiếu file: coi như chưa tải, lần dò sau tải lại
            }
        }
        if (num("tot") <= shipped.number) return new Version(shipped);
        FileList good = stored(num("tot"));
        if (good != null) return new Version(good);
        if (num("moi") == num("tot")) set("moi", 0); // thiếu file (APK mới đã đổi bản đi kèm): quên đi để lần dò sau tải bù
        set("tot", 0);
        return new Version(shipped);
    }

    /** Trang của bản number báo đã mở được: từ giờ đó là bản tốt. */
    synchronized void confirm(int number) {
        if (number <= shipped.number || number <= num("tot") || number == num("hong")) return;
        set("tot", number);
        if (number == num("moi")) set("thu", 0);
    }

    /**
     * Trang của bản number không mở được: bỏ bản đó và không tự tải lại nữa. Trong lúc nó đang mở có thể một bản
     * mới hơn đã về tới, bản ấy thì giữ. Trả về true nếu mở lại sẽ ra bản khác.
     */
    synchronized boolean reject(int number) {
        if (number == num("moi") && number > shipped.number && number != num("tot")) {
            set("hong", number);
            set("moi", num("tot"));
            set("thu", 0);
        }
        return Math.max(newest(), num("tot")) != number;
    }

    /** Người chơi tự bấm xem bản mới: cho bản từng bị coi là hỏng thêm một cơ hội. */
    synchronized void forgive() { if (num("hong") != 0) set("hong", 0); }

    /** Số lớn nhất đã có sẵn trên máy. */
    synchronized int newest() { return Math.max(shipped.number, num("moi")); }

    /* ---- Tải ---- */

    /** Dò và tải bản mới nếu có. Trả về số bản mới nhất có sẵn trên máy sau khi dò. Chạy ngoài luồng giao diện. */
    int update() throws IOException {
        FileList m = FileList.parse(new String(fetch("app/ban.txt", 1 << 20), "UTF-8"));
        synchronized (this) { if (m.number <= newest() || m.number == num("hong")) { sweep(); return newest(); } }
        for (java.util.Map.Entry<String, FileList.Entry> f : m.files.entrySet()) {
            if (!have(f.getKey(), f.getValue())) keep(f.getKey(), f.getValue());
        }
        synchronized (this) {
            write(list(m.number), m.text.getBytes("UTF-8"));
            set("moi", m.number);
            set("thu", 0);
            return m.number;
        }
    }

    /** Tải một file rồi so cỡ và mã băm trước khi trả về. */
    byte[] download(String path, String hash, long size) throws IOException {
        byte[] b = fetch(path, (int) Math.min(size, 64L << 20));
        // Ngay sau khi phát hành, GitHub có thể còn trả bản cũ vài phút: bỏ lượt này, lần dò sau tải tiếp.
        if (b.length != size || !hash(b).equals(hash)) throw new IOException("chưa khớp: " + path);
        return b;
    }

    byte[] fetch(String path, int max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(base + path).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException(c.getResponseCode() + " " + path); }
        try (InputStream in = c.getInputStream()) { return read(in, max); } // không ngắt: các file sau dùng lại đường truyền này
    }

    /* ---- Kho file ---- */

    private File blob(String hash) { return new File(new File(dir, "kho"), hash); }
    private File list(int number) { return new File(dir, "ban-" + number + ".txt"); }

    private boolean have(String path, FileList.Entry e) {
        FileList.Entry b = shipped.files.get(path);
        return b != null && b.hash.equals(e.hash) || blob(e.hash).isFile() && blob(e.hash).length() == e.size;
    }

    private void keep(String path, FileList.Entry e) throws IOException { write(blob(e.hash), download(path, e.hash, e.size)); }

    /** Danh sách của một bản đã tải, hoặc null nếu thiếu bất kỳ file nào. */
    private FileList stored(int number) {
        try (InputStream in = new FileInputStream(list(number))) {
            FileList m = FileList.parse(new String(read(in, 1 << 20), "UTF-8"));
            for (java.util.Map.Entry<String, FileList.Entry> f : m.files.entrySet()) if (!have(f.getKey(), f.getValue())) return null;
            return m;
        } catch (IOException e) { return null; }
    }

    /** Xóa các bản không còn dùng. Chỉ gọi từ update(), để không bao giờ xóa trúng file đang tải. */
    private void sweep() {
        Set<String> keep = new HashSet<>();
        for (int n : new int[] { num("tot"), num("moi") }) {
            FileList m = n > shipped.number ? stored(n) : null;
            if (m == null) continue;
            keep.add(list(n).getName());
            for (FileList.Entry e : m.files.values()) keep.add(e.hash);
        }
        for (File d : new File[] { dir, new File(dir, "kho") }) {
            File[] all = d.listFiles();
            if (all != null) for (File f : all) if (f.isFile() && !f.getName().equals("trang-thai") && !keep.contains(f.getName())) f.delete();
        }
    }

    private int num(String key) { try { return Integer.parseInt(state.getProperty(key, "0")); } catch (NumberFormatException e) { return 0; } }

    private void set(String key, int value) {
        state.setProperty(key, String.valueOf(value));
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try { state.store(out, null); write(new File(dir, "trang-thai"), out.toByteArray()); } catch (IOException e) { /* máy đầy: giữ trong bộ nhớ, lần sau dò lại */ }
    }

    /** Ghi trọn rồi mới đổi tên, để tắt máy giữa chừng không để lại file dở. */
    static void write(File to, byte[] data) throws IOException {
        File tmp = new File(to.getPath() + ".tam");
        try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(data); out.getFD().sync(); }
        if (!tmp.renameTo(to)) throw new IOException("không ghi được " + to.getName());
    }

    static byte[] read(InputStream in, int max) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        for (int n; (n = in.read(buf)) > 0; ) {
            if (out.size() + n > max) throw new IOException("dài quá mức cho phép");
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }

    static String hash(byte[] data) {
        try {
            StringBuilder s = new StringBuilder(64);
            for (byte b : MessageDigest.getInstance("SHA-256").digest(data)) s.append(Character.forDigit(b >> 4 & 15, 16)).append(Character.forDigit(b & 15, 16));
            return s.toString();
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
