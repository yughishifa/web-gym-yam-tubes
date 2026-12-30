package com.gymyam.util;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Base64;
import java.util.UUID;

public final class BuktiStorage {

    public static final long MAX_BYTES = 2L * 1024L * 1024L;
    public static final String URL_PREFIX = "/uploads/bukti/";

    private static final Path UPLOAD_DIR = Path.of(
        System.getProperty("gym.upload.dir", "uploads/bukti")
    ).toAbsolutePath().normalize();

    private static final String FILE_NAME_PATTERN =
        "bukti-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|png)";

    private BuktiStorage() {}

    public static String saveBase64Image(String raw) throws IOException {
        if (raw == null || raw.isBlank()) {
            return null;
        }

        String value = raw.trim();
        String base64Part = value;
        if (value.startsWith("data:")) {
            int commaIdx = value.indexOf(',');
            if (commaIdx < 0) {
                throw new IllegalArgumentException("Format data URL bukti tidak valid.");
            }
            String header = value.substring(0, commaIdx).toLowerCase();
            if (!header.equals("data:image/jpeg;base64") && !header.equals("data:image/jpg;base64") && !header.equals("data:image/png;base64")) {
                throw new IllegalArgumentException("Format file bukti harus JPG atau PNG.");
            }
            base64Part = value.substring(commaIdx + 1);
        }

        String compact = base64Part.replaceAll("\\s", "");
        if (compact.length() > 2_900_000) {
            throw new IllegalArgumentException("Ukuran file bukti maksimal 2 MB.");
        }

        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(compact);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Data bukti base64 tidak valid.");
        }

        if (bytes.length == 0) {
            throw new IllegalArgumentException("File bukti kosong.");
        }
        if (bytes.length > MAX_BYTES) {
            throw new IllegalArgumentException("Ukuran file bukti maksimal 2 MB.");
        }

        String ext;
        if (isJpeg(bytes)) {
            ext = "jpg";
        } else if (isPng(bytes)) {
            ext = "png";
        } else {
            throw new IllegalArgumentException("File bukti harus berupa gambar JPG atau PNG yang valid.");
        }

        Files.createDirectories(UPLOAD_DIR);
        String fileName = "bukti-" + UUID.randomUUID() + "." + ext;
        Path target = UPLOAD_DIR.resolve(fileName).normalize();
        if (!target.startsWith(UPLOAD_DIR)) {
            throw new IllegalArgumentException("Nama file bukti tidak valid.");
        }
        Files.write(target, bytes, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        return URL_PREFIX + fileName;
    }

    public static void deleteQuietly(String urlPath) {
        if (urlPath == null || urlPath.isBlank() || !urlPath.startsWith(URL_PREFIX)) {
            return;
        }
        String fileName = urlPath.substring(URL_PREFIX.length());
        if (!isValidFileName(fileName)) {
            return;
        }
        try {
            Path target = UPLOAD_DIR.resolve(fileName).normalize();
            if (target.startsWith(UPLOAD_DIR)) {
                Files.deleteIfExists(target);
            }
        } catch (Exception ignored) {
            // Pembersihan file gagal tidak boleh menutupi error utama.
        }
    }

    public static Path resolveForRead(String fileName) {
        if (!isValidFileName(fileName)) {
            return null;
        }
        Path target = UPLOAD_DIR.resolve(fileName).normalize();
        if (!target.startsWith(UPLOAD_DIR) || !Files.isRegularFile(target)) {
            return null;
        }
        return target;
    }

    private static boolean isValidFileName(String fileName) {
        return fileName != null && fileName.matches(FILE_NAME_PATTERN);
    }

    private static boolean isJpeg(byte[] b) {
        return b.length >= 3
            && (b[0] & 0xFF) == 0xFF
            && (b[1] & 0xFF) == 0xD8
            && (b[2] & 0xFF) == 0xFF;
    }

    private static boolean isPng(byte[] b) {
        return b.length >= 8
            && (b[0] & 0xFF) == 0x89
            && (b[1] & 0xFF) == 0x50
            && (b[2] & 0xFF) == 0x4E
            && (b[3] & 0xFF) == 0x47
            && (b[4] & 0xFF) == 0x0D
            && (b[5] & 0xFF) == 0x0A
            && (b[6] & 0xFF) == 0x1A
            && (b[7] & 0xFF) == 0x0A;
    }
}
