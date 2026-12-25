package io.github.pichu124.giuvuon;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Danh sách file của một bản game, đọc từ app/ban.txt (do tools/ban.mjs ghi):
 * dòng đầu "giu-vuon SỐ", mỗi dòng sau "SHA256 CỠ ĐƯỜNG_DẪN".
 */
final class FileList {
    static final int MAX_FILES = 2000;
    static final long MAX_FILE = 8L << 20, MAX_TOTAL = 40L << 20;
    private static final Pattern HASH = Pattern.compile("[0-9a-f]{64}");
    /** Chỉ nhận đường dẫn thường: không "..", không bắt đầu bằng dấu chấm hay gạch chéo. */
    private static final Pattern PATH = Pattern.compile("[A-Za-z0-9_-][A-Za-z0-9._-]*(/[A-Za-z0-9_-][A-Za-z0-9._-]*)*");

    static final class Entry {
        final String hash;
        final long size;
        Entry(String hash, long size) { this.hash = hash; this.size = size; }
    }

    final int number;
    final String text;
    final Map<String, Entry> files;

    private FileList(int number, String text, Map<String, Entry> files) {
        this.number = number; this.text = text; this.files = files;
    }

    static FileList parse(String text) throws IOException {
        String[] lines = text.split("\n");
        String[] head = lines[0].trim().split(" ");
        if (head.length != 2 || !head[0].equals("giu-vuon")) throw new IOException("không phải danh sách của Giữ Vườn");
        Map<String, Entry> files = new LinkedHashMap<>();
        long total = 0;
        try {
            int number = Integer.parseInt(head[1]);
            for (int i = 1; i < lines.length; i++) {
                if (lines[i].trim().isEmpty()) continue;
                String[] p = lines[i].trim().split(" ");
                if (p.length != 3 || !HASH.matcher(p[0]).matches() || !PATH.matcher(p[2]).matches()) throw new IOException("dòng lạ: " + i);
                long size = Long.parseLong(p[1]);
                if (size < 0 || size > MAX_FILE || (total += size) > MAX_TOTAL || files.size() >= MAX_FILES) throw new IOException("quá lớn");
                files.put(p[2], new Entry(p[0], size));
            }
            if (number < 1 || !files.containsKey("index.html")) throw new IOException("thiếu trang chính");
            return new FileList(number, text, files);
        } catch (NumberFormatException e) {
            throw new IOException("số lạ", e);
        }
    }
}
