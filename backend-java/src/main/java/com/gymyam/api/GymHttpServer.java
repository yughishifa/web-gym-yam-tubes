package com.gymyam.api;

import com.gymyam.model.PaketMembership;
import com.gymyam.service.AuthService;
import com.gymyam.service.BimbinganService;
import com.gymyam.service.BmiService;
import com.gymyam.service.MembershipService;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.reflect.RecordComponent;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAccessor;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;

public class GymHttpServer {

    private final AuthService authService = new AuthService();
    private final MembershipService membershipService = new MembershipService();
    private final BmiService bmiService = new BmiService();
    private final BimbinganService bimbinganService = new BimbinganService();

    public void start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/health", exchange -> {
            addCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            writeJson(exchange, ApiResponse.ok("OK", Map.of("service", "gym-yam-backend")));
        });

        server.createContext("/api/auth/register", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();

            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            if (!"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }

            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String nama = extractJsonString(body, "nama");
                String email = extractJsonString(body, "email");
                String password = extractJsonString(body, "password");
                String noHp = extractJsonString(body, "noHp");
                if (noHp == null) noHp = extractJsonString(body, "no_hp");
                String jenisKelamin = extractJsonString(body, "jenisKelamin");
                if (jenisKelamin == null) jenisKelamin = extractJsonString(body, "jenis_kelamin");
                Double beratKg = extractJsonDouble(body, "beratKg");
                if (beratKg == null) beratKg = extractJsonDouble(body, "berat_kg");
                Double tinggiCm = extractJsonDouble(body, "tinggiCm");
                if (tinggiCm == null) tinggiCm = extractJsonDouble(body, "tinggi_cm");

                if (nama == null || nama.isBlank()
                    || email == null || email.isBlank()
                    || password == null || password.isBlank()) {
                    writeJson(exchange, ApiResponse.fail(400, "Nama, email, dan password wajib diisi."));
                    return;
                }

                var result = authService.registerMember(
                    nama.trim(),
                    email.trim(),
                    password,
                    noHp != null ? noHp.trim() : null,
                    jenisKelamin != null ? jenisKelamin.trim() : null,
                    beratKg,
                    tinggiCm
                );
                writeJson(exchange, ApiResponse.ok("Registrasi member berhasil", result));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/auth/login", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();

            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            if (!"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }

            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String email = extractJsonString(body, "email");
                String password = extractJsonString(body, "password");

                if (email == null || email.isBlank() || password == null || password.isBlank()) {
                    writeJson(exchange, ApiResponse.fail(400, "Email dan password wajib diisi."));
                    return;
                }

                var user = authService.login(email.trim(), password);
                writeJson(exchange, ApiResponse.ok("Login berhasil", user));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/packages", exchange -> {
            addCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                var packages = membershipService.getDaftarPaket();
                writeJson(exchange, ApiResponse.ok("Daftar paket berhasil diambil", packages));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/memberships/subscribe", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Integer memberId = extractJsonInt(body, "memberId");
                if (memberId == null) memberId = extractJsonInt(body, "idMember");
                Integer paketId = extractJsonInt(body, "paketId");
                if (paketId == null) paketId = extractJsonInt(body, "idPaket");

                if (memberId == null || paketId == null) {
                    writeJson(exchange, ApiResponse.fail(400, "memberId dan paketId wajib diisi."));
                    return;
                }

                var langganan = membershipService.pilihPaket(memberId, paketId);
                var pembayaran = membershipService.ajukanPembayaran(memberId, langganan.idLangganan());
                writeJson(
                    exchange,
                    ApiResponse.ok(
                        "Pengajuan membership & pembayaran berhasil",
                        Map.of("langganan", langganan, "pembayaran", pembayaran)
                    )
                );
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/memberships/active", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"GET".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                Integer memberId = parseQueryInt(exchange.getRequestURI().getRawQuery(), "memberId");
                if (memberId == null) memberId = parseQueryInt(exchange.getRequestURI().getRawQuery(), "idMember");
                if (memberId == null) {
                    writeJson(exchange, ApiResponse.fail(400, "Query param memberId wajib diisi."));
                    return;
                }
                var active = membershipService.findLanggananAktif(memberId);
                writeJson(exchange, ApiResponse.ok("Status langganan aktif berhasil diambil", active.orElse(null)));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/payments/verify", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"PATCH".equalsIgnoreCase(method) && !"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Integer pembayaranId = extractJsonInt(body, "pembayaranId");
                if (pembayaranId == null) pembayaranId = extractJsonInt(body, "idPembayaran");
                Integer adminId = extractJsonInt(body, "adminId");
                if (adminId == null) adminId = extractJsonInt(body, "idAdmin");
                Boolean disetujui = extractJsonBoolean(body, "disetujui");

                if (pembayaranId == null || adminId == null || disetujui == null) {
                    writeJson(exchange, ApiResponse.fail(400, "pembayaranId, adminId, dan disetujui wajib diisi."));
                    return;
                }

                boolean verified = membershipService.verifikasiPembayaran(pembayaranId, adminId, disetujui);
                writeJson(
                    exchange,
                    ApiResponse.ok("Status pembayaran diperbarui", Map.of("verified", verified))
                );
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/bmi", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Integer memberId = extractJsonInt(body, "memberId");
                if (memberId == null) memberId = extractJsonInt(body, "idMember");

                Double beratKg = extractJsonDouble(body, "beratKg");
                if (beratKg == null) beratKg = extractJsonDouble(body, "berat_kg");

                Double tinggiCm = extractJsonDouble(body, "tinggiCm");
                if (tinggiCm == null) tinggiCm = extractJsonDouble(body, "tinggi_cm");

                if (memberId == null || beratKg == null || tinggiCm == null) {
                    writeJson(exchange, ApiResponse.fail(400, "memberId, beratKg, dan tinggiCm wajib diisi."));
                    return;
                }

                var record = bmiService.hitungDanSimpan(memberId, beratKg, tinggiCm);
                writeJson(exchange, ApiResponse.ok("Catatan BMI berhasil disimpan", record));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/bmi/history", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"GET".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                Integer memberId = parseQueryInt(exchange.getRequestURI().getRawQuery(), "memberId");
                if (memberId == null) memberId = parseQueryInt(exchange.getRequestURI().getRawQuery(), "idMember");
                if (memberId == null) {
                    writeJson(exchange, ApiResponse.fail(400, "Query param memberId wajib diisi."));
                    return;
                }

                var history = bmiService.getRiwayat(memberId);
                writeJson(exchange, ApiResponse.ok("Riwayat BMI berhasil diambil", history));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/coaches", exchange -> {
            addCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                var coaches = bimbinganService.getDaftarCoach();
                writeJson(exchange, ApiResponse.ok("Daftar coach berhasil diambil", coaches));
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/coaches/availability", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"PATCH".equalsIgnoreCase(method) && !"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Integer coachId = extractJsonInt(body, "coachId");
                if (coachId == null) coachId = extractJsonInt(body, "idCoach");
                Boolean tersedia = extractJsonBoolean(body, "tersedia");

                if (coachId == null || tersedia == null) {
                    writeJson(exchange, ApiResponse.fail(400, "coachId dan tersedia wajib diisi."));
                    return;
                }

                boolean updated = bimbinganService.updateKetersediaanCoach(coachId, tersedia);
                writeJson(
                    exchange,
                    ApiResponse.ok("Ketersediaan coach diperbarui", Map.of("updated", updated))
                );
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.createContext("/api/bookings", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            if ("GET".equalsIgnoreCase(method)) {
                try {
                    Integer memberId = parseQueryInt(exchange.getRequestURI().getRawQuery(), "memberId");
                    if (memberId == null) memberId = parseQueryInt(exchange.getRequestURI().getRawQuery(), "idMember");
                    if (memberId == null) {
                        writeJson(exchange, ApiResponse.fail(400, "Query param memberId wajib diisi."));
                        return;
                    }
                    var sessions = bimbinganService.getRiwayatMember(memberId);
                    writeJson(exchange, ApiResponse.ok("Riwayat sesi bimbingan berhasil diambil", sessions));
                } catch (Exception ex) {
                    writeJson(exchange, ErrorMapper.fromException(ex));
                }
                return;
            }

            if ("POST".equalsIgnoreCase(method)) {
                try {
                    String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                    Integer memberId = extractJsonInt(body, "memberId");
                    if (memberId == null) memberId = extractJsonInt(body, "idMember");

                    Integer coachId = extractJsonInt(body, "coachId");
                    if (coachId == null) coachId = extractJsonInt(body, "idCoach");

                    String tanggalRaw = extractJsonString(body, "tanggalSesi");
                    if (tanggalRaw == null) tanggalRaw = extractJsonString(body, "tanggal_sesi");

                    String catatanAwal = extractJsonString(body, "catatanAwal");
                    if (catatanAwal == null) catatanAwal = extractJsonString(body, "catatan_awal");

                    if (memberId == null || coachId == null || tanggalRaw == null || tanggalRaw.isBlank()) {
                        writeJson(exchange, ApiResponse.fail(400, "memberId, coachId, dan tanggalSesi wajib diisi."));
                        return;
                    }

                    LocalDateTime tanggalSesi = LocalDateTime.parse(tanggalRaw.trim());
                    var sesi = bimbinganService.buatSesi(memberId, coachId, tanggalSesi, catatanAwal);
                    writeJson(exchange, ApiResponse.ok("Sesi bimbingan berhasil dibuat", sesi));
                } catch (Exception ex) {
                    writeJson(exchange, ErrorMapper.fromException(ex));
                }
                return;
            }

            writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
        });

        server.createContext("/api/bookings/progress", exchange -> {
            addCorsHeaders(exchange);
            String method = exchange.getRequestMethod();
            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            if (!"PATCH".equalsIgnoreCase(method) && !"POST".equalsIgnoreCase(method)) {
                writeJson(exchange, ApiResponse.fail(405, "Method not allowed"));
                return;
            }
            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Integer sesiId = extractJsonInt(body, "sesiId");
                if (sesiId == null) sesiId = extractJsonInt(body, "idSesi");

                String catatan = extractJsonString(body, "catatanBimbingan");
                if (catatan == null) catatan = extractJsonString(body, "catatan_bimbingan");
                if (catatan == null) catatan = extractJsonString(body, "catatan");

                if (sesiId == null || catatan == null || catatan.isBlank()) {
                    writeJson(exchange, ApiResponse.fail(400, "sesiId dan catatanBimbingan wajib diisi."));
                    return;
                }

                boolean updated = bimbinganService.catatProgress(sesiId, catatan.trim());
                writeJson(
                    exchange,
                    ApiResponse.ok("Catatan progress bimbingan diperbarui", Map.of("updated", updated))
                );
            } catch (Exception ex) {
                writeJson(exchange, ErrorMapper.fromException(ex));
            }
        });

        server.setExecutor(null);
        server.start();
        System.out.println("[OK] GymHttpServer berjalan di http://localhost:" + port);
    }

    private void addCorsHeaders(HttpExchange exchange) {
        Headers headers = exchange.getResponseHeaders();
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private void writeJson(HttpExchange exchange, ApiResponse<?> payload) throws IOException {
        String dataJson = serializeData(payload.data());
        String body = """
            {"success":%s,"status":%d,"message":%s,"data":%s}
            """.formatted(
                payload.success(),
                payload.status(),
                jsonQuote(payload.message()),
                dataJson
            ).trim();

        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(payload.status(), bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String serializeData(Object data) {
        if (data == null) return "null";
        if (data instanceof Optional<?> opt) {
            return opt.map(this::serializeData).orElse("null");
        }
        if (data instanceof AuthService.AuthResult auth) {
            return """
                {"idPengguna":%d,"idProfil":%s,"nama":%s,"email":%s,"role":%s,"noHp":%s}
                """.formatted(
                    auth.idPengguna(),
                    auth.idProfil() == null ? "null" : auth.idProfil(),
                    jsonQuote(auth.nama()),
                    jsonQuote(auth.email()),
                    jsonQuote(auth.role() != null ? auth.role().name() : null),
                    jsonQuote(auth.noHp())
                ).trim();
        }
        if (data instanceof PaketMembership paket) {
            return """
                {"idPaket":%d,"namaPaket":%s,"harga":%s,"durasiHari":%d,"deskripsiLayanan":%s}
                """.formatted(
                    paket.getIdPaket(),
                    jsonQuote(paket.getNamaPaket()),
                    paket.getHarga(),
                    paket.getDurasiHari(),
                    jsonQuote(paket.getDeskripsiLayanan())
                ).trim();
        }
        if (data instanceof TemporalAccessor temporal) {
            return jsonQuote(temporal.toString());
        }
        if (data instanceof Number || data instanceof Boolean) {
            return data.toString();
        }
        if (data instanceof Enum<?> e) {
            return jsonQuote(e.name());
        }
        if (data instanceof Collection<?> collection) {
            StringBuilder sb = new StringBuilder("[");
            boolean first = true;
            for (Object item : collection) {
                if (!first) sb.append(",");
                first = false;
                sb.append(serializeData(item));
            }
            sb.append("]");
            return sb.toString();
        }
        if (data instanceof Map<?, ?> map) {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            for (var entry : map.entrySet()) {
                if (!first) sb.append(",");
                first = false;
                sb.append(jsonQuote(String.valueOf(entry.getKey()))).append(":");
                sb.append(serializeData(entry.getValue()));
            }
            sb.append("}");
            return sb.toString();
        }
        if (data.getClass().isRecord()) {
            return serializeRecord(data);
        }
        return jsonQuote(data.toString());
    }

    private String serializeRecord(Object record) {
        RecordComponent[] components = record.getClass().getRecordComponents();
        StringBuilder sb = new StringBuilder("{");
        for (int i = 0; i < components.length; i++) {
            if (i > 0) sb.append(",");
            RecordComponent rc = components[i];
            sb.append(jsonQuote(rc.getName())).append(":");
            try {
                Object value = rc.getAccessor().invoke(record);
                sb.append(serializeData(value));
            } catch (Exception ex) {
                sb.append("null");
            }
        }
        sb.append("}");
        return sb.toString();
    }

    private static Integer parseQueryInt(String rawQuery, String key) {
        if (rawQuery == null || rawQuery.isBlank()) return null;
        for (String pair : rawQuery.split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2 && kv[0].equals(key)) {
                try {
                    return Integer.parseInt(kv[1].trim());
                } catch (NumberFormatException ignored) {
                    return null;
                }
            }
        }
        return null;
    }

    private static Integer extractJsonInt(String json, String key) {
        Double val = extractJsonDouble(json, key);
        return val == null ? null : val.intValue();
    }

    private static Boolean extractJsonBoolean(String json, String key) {
        String raw = extractJsonString(json, key);
        if (raw == null) {
            if (json == null || json.isBlank()) return null;
            String quotedKey = "\"" + key + "\"";
            int idx = json.indexOf(quotedKey);
            if (idx == -1) return null;
            int colon = json.indexOf(':', idx + quotedKey.length());
            if (colon == -1) return null;
            int start = colon + 1;
            while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
            int end = start;
            while (end < json.length() && Character.isLetter(json.charAt(end))) end++;
            if (end <= start) return null;
            raw = json.substring(start, end).trim();
        }
        if ("true".equalsIgnoreCase(raw)) return Boolean.TRUE;
        if ("false".equalsIgnoreCase(raw)) return Boolean.FALSE;
        return null;
    }

    private static String extractJsonString(String json, String key) {
        if (json == null || json.isBlank()) return null;

        // 1. JSON standar: "key" : "value"
        String quotedKey = "\"" + key + "\"";
        int idx = 0;
        while ((idx = json.indexOf(quotedKey, idx)) != -1) {
            int afterKey = idx + quotedKey.length();
            while (afterKey < json.length() && Character.isWhitespace(json.charAt(afterKey))) {
                afterKey++;
            }
            if (afterKey < json.length() && json.charAt(afterKey) == ':') {
                int valStart = afterKey + 1;
                while (valStart < json.length() && Character.isWhitespace(json.charAt(valStart))) {
                    valStart++;
                }
                if (valStart < json.length() && json.charAt(valStart) == '"') {
                    return readQuotedValue(json, valStart + 1);
                }
            }
            idx = afterKey;
        }

        // 2. Fallback longgar: key:value
        int plainIdx = json.indexOf(key + ":");
        if (plainIdx != -1) {
            int valStart = plainIdx + key.length() + 1;
            while (valStart < json.length() && Character.isWhitespace(json.charAt(valStart))) {
                valStart++;
            }
            if (valStart < json.length() && json.charAt(valStart) == '"') {
                return readQuotedValue(json, valStart + 1);
            }
            int end = valStart;
            while (end < json.length() && json.charAt(end) != ',' && json.charAt(end) != '}') {
                end++;
            }
            String raw = json.substring(valStart, end).trim();
            if (raw.startsWith("\"") && raw.endsWith("\"") && raw.length() >= 2) {
                raw = raw.substring(1, raw.length() - 1);
            }
            return raw.isEmpty() ? null : raw;
        }

        return null;
    }

    private static Double extractJsonDouble(String json, String key) {
        String raw = extractJsonString(json, key);
        if (raw == null) {
            if (json == null || json.isBlank()) return null;
            String quotedKey = "\"" + key + "\"";
            int idx = json.indexOf(quotedKey);
            if (idx == -1) return null;
            int colon = json.indexOf(':', idx + quotedKey.length());
            if (colon == -1) return null;
            int start = colon + 1;
            while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
            int end = start;
            while (end < json.length()
                && (Character.isDigit(json.charAt(end))
                    || json.charAt(end) == '.'
                    || json.charAt(end) == '-')) {
                end++;
            }
            if (end <= start) return null;
            raw = json.substring(start, end).trim();
        }
        if (raw.isBlank() || "null".equalsIgnoreCase(raw)) return null;
        try {
            return Double.parseDouble(raw);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String readQuotedValue(String json, int start) {
        StringBuilder sb = new StringBuilder();
        boolean escaped = false;
        for (int i = start; i < json.length(); i++) {
            char c = json.charAt(i);
            if (escaped) {
                switch (c) {
                    case 'n' -> sb.append('\n');
                    case 'r' -> sb.append('\r');
                    case 't' -> sb.append('\t');
                    default -> sb.append(c);
                }
                escaped = false;
            } else if (c == '\\') {
                escaped = true;
            } else if (c == '"') {
                return sb.toString();
            } else {
                sb.append(c);
            }
        }
        return null;
    }

    private String jsonQuote(String text) {
        if (text == null) return "null";
        String escaped = text
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\n", "\\n")
            .replace("\r", "\\r")
            .replace("\t", "\\t");
        return "\"" + escaped + "\"";
    }

    public static void main(String[] args) throws Exception {
        new GymHttpServer().start(8080);
    }
}