package com.gymyam.api;

import com.gymyam.dao.BmiRecordDao;
import com.gymyam.dao.MemberDao;
import com.gymyam.dao.PaketMembershipDao;
import com.gymyam.dao.PembayaranDao;
import com.gymyam.dao.PersonalCoachDao;
import com.gymyam.dao.SesiBimbinganDao;
import com.gymyam.enums.StatusLangganan;
import com.gymyam.model.PaketMembership;
import com.gymyam.service.AuthService;
import com.gymyam.service.BimbinganService;
import com.gymyam.service.BmiService;
import com.gymyam.service.MembershipService;
import com.gymyam.util.BuktiStorage;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Executors;

public class GymHttpServer {

    private static final int PORT = Integer.parseInt(System.getProperty("gym.http.port", "8080"));

    private static final AuthService authService = new AuthService();
    private static final BimbinganService bimbinganService = new BimbinganService();
    private static final BmiService bmiService = new BmiService();
    private static final PaketMembershipDao paketMembershipDao = new PaketMembershipDao();
    private static final MembershipService membershipService = new MembershipService();

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

        server.createContext("/api/health", GymHttpServer::handleHealth);
        server.createContext("/api/auth/login", GymHttpServer::handleLogin);
        server.createContext("/api/auth/register-member", GymHttpServer::handleRegisterMember);
        server.createContext("/api/auth/register-coach", GymHttpServer::handleRegisterCoach);
        server.createContext("/api/packages", GymHttpServer::handlePackages);
        server.createContext("/api/coaches", GymHttpServer::handleCoaches);
        server.createContext("/api/coach/profile", GymHttpServer::handleCoachProfile);
        server.createContext("/api/coach/members", GymHttpServer::handleCoachMembers);
        server.createContext("/api/coach/availability", GymHttpServer::handleCoachAvailability);
        server.createContext("/api/member/coach", GymHttpServer::handleMemberCoach);
        server.createContext("/api/bimbingan/sesi", GymHttpServer::handleBimbinganSesi);
        server.createContext("/api/bimbingan/riwayat", GymHttpServer::handleBimbinganRiwayat);
        server.createContext("/api/bmi/riwayat", GymHttpServer::handleBmiRiwayat);
        server.createContext("/api/member/bmi", GymHttpServer::handleMemberBmi);
        server.createContext("/api/memberships/active", GymHttpServer::handleActiveMembership);
        server.createContext("/api/memberships/history", GymHttpServer::handleMembershipHistory);
        server.createContext("/api/memberships/subscribe", GymHttpServer::handleSubscribeMembership);
        server.createContext("/api/payments/verify", GymHttpServer::handleVerifyPayment);
        server.createContext("/api/payments", GymHttpServer::handlePayments);
        server.createContext("/api/admin/payments", GymHttpServer::handleAdminPayments);
        server.createContext("/api/admin/members", GymHttpServer::handleAdminMembers);
        server.createContext("/api/admin/coaches", GymHttpServer::handleAdminCoaches);
        server.createContext("/api/admin/packages", GymHttpServer::handleAdminPackages);

        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
        System.out.println("[OK] GymHttpServer berjalan di http://localhost:" + PORT);
    }
    private static void handleActiveMembership(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        Integer memberId = parsePositiveInt(query.get("memberId"));
        if (memberId == null) {
            sendJson(exchange, 400, ApiResponse.error("Parameter memberId wajib diisi."));
            return;
        }

        try {
            Optional<MembershipService.LanggananInfo> aktif = membershipService.findLanggananAktif(memberId);
            sendJson(exchange, 200, ApiResponse.ok(aktif.orElse(null)));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil langganan aktif: " + e.getMessage()));
        }
    }

    private static void handleMembershipHistory(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        Integer memberId = parsePositiveInt(query.get("memberId"));
        if (memberId == null) {
            sendJson(exchange, 400, ApiResponse.error("Parameter memberId wajib diisi."));
            return;
        }

        try {
            List<MembershipService.LanggananInfo> riwayat = membershipService.getRiwayatLangganan(memberId);
            sendJson(exchange, 200, ApiResponse.ok(riwayat));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil riwayat langganan: " + e.getMessage()));
        }
    }

    private static void handleSubscribeMembership(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        String buktiUrl = null;
        try {
            Map<String, String> body = parseJsonBody(readBody(exchange));
            Integer memberId = parsePositiveInt(body.get("memberId"));
            Integer paketId = parsePositiveInt(body.get("paketId"));
            if (memberId == null || paketId == null) {
                sendJson(exchange, 400, ApiResponse.error("memberId dan paketId wajib diisi."));
                return;
            }
            String rawBukti = body.get("buktiPembayaran");
            buktiUrl = BuktiStorage.saveBase64Image(rawBukti);
            MembershipService.SubscribeResult result = membershipService.pilihDanAjukanPaket(memberId, paketId, buktiUrl);

            Map<String, Object> data = new LinkedHashMap<>();
            data.put("langganan", result.langganan());
            data.put("pembayaran", result.pembayaran());
            sendJson(exchange, 201, ApiResponse.ok(data));
        } catch (IllegalArgumentException | IllegalStateException e) {
            BuktiStorage.deleteQuietly(buktiUrl);
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            BuktiStorage.deleteQuietly(buktiUrl);
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses langganan & pembayaran: " + e.getMessage()));
        }
    }
    private static void handlePayments(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        String rawMemberId = query.get("memberId");
        Integer memberId = null;
        if (rawMemberId != null && !rawMemberId.isBlank()) {
            memberId = parsePositiveInt(rawMemberId);
            if (memberId == null) {
                sendJson(exchange, 400, ApiResponse.error("Parameter memberId harus berupa angka positif."));
                return;
            }
        }
        String status = query.get("status");

        try {
            List<PembayaranDao.PembayaranDetail> list = membershipService.getDaftarPembayaran(memberId, status);
            sendJson(exchange, 200, ApiResponse.ok(list));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil data pembayaran: " + e.getMessage()));
        }
    }

    private static void handleVerifyPayment(HttpExchange exchange) throws IOException {
        processVerifyPayment(exchange, null);
    }

    private static void handleAdminPayments(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        if ("/api/admin/payments".equals(path) || "/api/admin/payments/".equals(path)) {
            handlePayments(exchange);
            return;
        }
        if (path.endsWith("/verify")) {
            String[] segments = path.split("/");
            if (segments.length >= 5) {
                Integer paymentId = parsePositiveInt(segments[segments.length - 2]);
                if (paymentId != null) {
                    processVerifyPayment(exchange, paymentId);
                    return;
                }
            }
        }
        sendJson(exchange, 404, ApiResponse.error("Endpoint tidak ditemukan."));
    }

    private static void handleAdminMembers(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();
        String path = exchange.getRequestURI().getPath();
        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        Integer pathId = extractTrailingPositiveInt(path, "/api/admin/members/");
        MemberDao memberDao = new MemberDao();

        try {
            if ("GET".equals(method)) {
                if (pathId != null) {
                    Optional<MemberDao.AdminMemberRow> row = memberDao.findAdminMemberById(pathId);
                    if (row.isEmpty()) {
                        sendJson(exchange, 404, ApiResponse.error("Member tidak ditemukan."));
                        return;
                    }
                    sendJson(exchange, 200, ApiResponse.ok(toAdminMemberMap(row.get())));
                    return;
                }
                var rows = memberDao.findAllAdminMembers().stream()
                    .map(GymHttpServer::toAdminMemberMap)
                    .toList();
                sendJson(exchange, 200, ApiResponse.ok(rows));
                return;
            }

            if ("POST".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                requireValidAdmin(adminId);

                String nama = requireTrimmed(body.get("nama"), "Nama member wajib diisi.");
                String email = requireTrimmed(body.get("email"), "Email member wajib diisi.").toLowerCase();
                if (!email.contains("@")) {
                    sendJson(exchange, 400, ApiResponse.error("Format email tidak valid."));
                    return;
                }

                String password = body.get("password");
                if (password == null || password.isBlank()) {
                    password = "MemberPass123!";
                } else if (password.trim().length() < 8) {
                    sendJson(exchange, 400, ApiResponse.error("Password minimal 8 karakter."));
                    return;
                }

                Double beratKg = parseNullableDouble(body.get("beratKg"));
                Double tinggiCm = parseNullableDouble(body.get("tinggiCm"));
                String jenisKelamin = (body.get("jenisKelamin") == null || body.get("jenisKelamin").isBlank())
                    ? "Laki-laki"
                    : body.get("jenisKelamin").trim();

                AuthService.AuthResult created = authService.registerMember(
                    nama,
                    email,
                    password.trim(),
                    body.get("noHp"),
                    jenisKelamin,
                    beratKg,
                    tinggiCm
                );

                Integer idPaket = firstPositiveInt(body.get("idPaket"));
                if (idPaket == null && body.get("namaPaket") != null && !body.get("namaPaket").isBlank()) {
                    idPaket = resolvePackageIdByName(body.get("namaPaket"));
                }
                String statusLangganan = body.get("statusLangganan");

                Integer newMemberId = null;
                if (created != null) {
                    newMemberId = memberDao.findAllAdminMembers().stream()
                        .filter(m -> email.equalsIgnoreCase(m.email()))
                        .map(MemberDao.AdminMemberRow::idMember)
                        .findFirst()
                        .orElse(null);
                }

                if (newMemberId != null) {
                    memberDao.upsertLanggananPaket(newMemberId, idPaket, statusLangganan);
                    Optional<MemberDao.AdminMemberRow> fullRow = memberDao.findAdminMemberById(newMemberId);
                    sendJson(exchange, 201, ApiResponse.ok(fullRow.map(GymHttpServer::toAdminMemberMap).orElse(null)));
                    return;
                }

                sendJson(exchange, 201, ApiResponse.ok(created));
                return;
            }

            if ("PATCH".equals(method) || "PUT".equals(method)) {
                String rawBody = readBody(exchange);
                Map<String, String> body = parseJsonBody(rawBody);
                Integer memberId = pathId != null ? pathId : firstPositiveInt(body.get("idMember"), body.get("memberId"));
                if (memberId == null) {
                    sendJson(exchange, 400, ApiResponse.error("idMember wajib diisi."));
                    return;
                }
                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                requireValidAdmin(adminId);

                Optional<MemberDao.AdminMemberRow> existingOpt = memberDao.findAdminMemberById(memberId);
                if (existingOpt.isEmpty()) {
                    sendJson(exchange, 404, ApiResponse.error("Member tidak ditemukan."));
                    return;
                }
                MemberDao.AdminMemberRow existing = existingOpt.get();

                String nama = (body.get("nama") != null && !body.get("nama").isBlank())
                    ? body.get("nama").trim()
                    : existing.nama();
                String email = (body.get("email") != null && !body.get("email").isBlank())
                    ? body.get("email").trim().toLowerCase()
                    : existing.email();
                String noHp = body.containsKey("noHp") ? body.get("noHp") : existing.noHp();
                String jenisKelamin = (body.get("jenisKelamin") != null && !body.get("jenisKelamin").isBlank())
                    ? body.get("jenisKelamin").trim()
                    : existing.jenisKelamin();
                Double beratKg = body.containsKey("beratKg") ? parseNullableDouble(body.get("beratKg")) : existing.beratKg();
                Double tinggiCm = body.containsKey("tinggiCm") ? parseNullableDouble(body.get("tinggiCm")) : existing.tinggiCm();

                System.out.println("[handleAdminMembers] PATCH memberId=" + memberId + " idPengguna=" + existing.idPengguna() + " nama=" + nama);
                updatePenggunaCoachFields(existing.idPengguna(), nama, email, noHp);
                memberDao.updateMember(memberId, beratKg, tinggiCm, jenisKelamin);

                Integer idPaket = firstPositiveInt(body.get("idPaket"));
                if (idPaket == null && body.get("namaPaket") != null && !body.get("namaPaket").isBlank()) {
                    idPaket = resolvePackageIdByName(body.get("namaPaket"));
                }
                String statusLangganan = body.containsKey("statusLangganan")
                    ? body.get("statusLangganan")
                    : existing.statusLangganan();
                memberDao.upsertLanggananPaket(memberId, idPaket, statusLangganan);

                MemberDao.AdminMemberRow updated = memberDao.findAdminMemberById(memberId)
                    .orElseThrow(() -> new SQLException("Gagal memuat member setelah update."));
                sendJson(exchange, 200, ApiResponse.ok(toAdminMemberMap(updated)));
                return;
            }

            if ("DELETE".equals(method)) {
                Integer memberId = pathId != null ? pathId : parsePositiveInt(query.get("idMember"));
                if (memberId == null) {
                    sendJson(exchange, 400, ApiResponse.error("idMember wajib diisi."));
                    return;
                }
                Integer adminId = firstPositiveInt(query.get("adminId"), query.get("idAdmin"));
                requireValidAdmin(adminId);

                boolean deleted = memberDao.deleteMember(memberId);
                if (!deleted) {
                    sendJson(exchange, 404, ApiResponse.error("Member tidak ditemukan."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(Map.of("deleted", true, "idMember", memberId)));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            e.printStackTrace();
            if ("23000".equals(e.getSQLState()) || e.getErrorCode() == 1451) {
                sendJson(exchange, 409, ApiResponse.error("Member tidak bisa dihapus karena masih memiliki data relasi (langganan/pembayaran/sesi)."));
                return;
            }
            if (e.getErrorCode() == 1062) {
                sendJson(exchange, 409, ApiResponse.error("Email sudah terdaftar."));
                return;
            }
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses data member: " + e.getMessage()));
        }
    }

    private static Map<String, Object> toAdminMemberMap(MemberDao.AdminMemberRow m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("idMember", m.idMember());
        map.put("idPengguna", m.idPengguna());
        map.put("nama", m.nama());
        map.put("email", m.email());
        map.put("noHp", m.noHp());
        map.put("jenisKelamin", m.jenisKelamin());
        map.put("beratKg", m.beratKg());
        map.put("tinggiCm", m.tinggiCm());
        map.put("idPaket", m.idPaket());
        map.put("namaPaket", m.namaPaket());
        map.put("statusLangganan", m.statusLangganan());
        return map;
    }

    private static Integer resolvePackageIdByName(String namaPaket) throws SQLException {
        if (namaPaket == null || namaPaket.isBlank()) return null;
        String target = namaPaket.trim();
        for (var p : new PaketMembershipDao().findAll()) {
            if (p.getNamaPaket() != null && p.getNamaPaket().equalsIgnoreCase(target)) {
                return p.getIdPaket();
            }
        }
        return null;
    }

    private static void handleAdminCoaches(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();
        String path = exchange.getRequestURI().getPath();
        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());

        boolean isAvailabilitySubPath = path.startsWith("/api/admin/coaches/") && path.endsWith("/availability");
        Integer pathId = isAvailabilitySubPath
            ? extractSubPathPositiveInt(path, "/api/admin/coaches/", "/availability")
            : extractTrailingPositiveInt(path, "/api/admin/coaches/");

        try {
            if (isAvailabilitySubPath) {
                if (!"PATCH".equals(method) && !"PUT".equals(method)) {
                    sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
                    return;
                }
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer coachId = pathId != null ? pathId : firstPositiveInt(body.get("coachId"), body.get("idCoach"));
                if (coachId == null) {
                    sendJson(exchange, 400, ApiResponse.error("coachId wajib diisi."));
                    return;
                }
                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                if (adminId != null) requireValidAdmin(adminId);

                boolean tersedia = Boolean.parseBoolean(body.get("ketersediaan"));
                boolean updated = bimbinganService.updateKetersediaanCoach(coachId, tersedia);
                if (!updated) {
                    sendJson(exchange, 404, ApiResponse.error("Coach tidak ditemukan."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(Map.of("coachId", coachId, "ketersediaan", tersedia, "updated", true)));
                return;
            }

            if ("GET".equals(method)) {
                if (pathId != null) {
                    Optional<PersonalCoachDao.CoachRow> row = bimbinganService.getDaftarCoach().stream()
                        .filter(c -> c.idCoach() == pathId)
                        .findFirst();
                    if (row.isEmpty()) {
                        sendJson(exchange, 404, ApiResponse.error("Coach tidak ditemukan."));
                        return;
                    }
                    sendJson(exchange, 200, ApiResponse.ok(row.get()));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(bimbinganService.getDaftarCoach()));
                return;
            }

            if ("POST".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                requireValidAdmin(adminId);

                String nama = requireTrimmed(body.get("nama"), "Nama coach wajib diisi.");
                String spesialisasi = requireTrimmed(body.get("spesialisasi"), "Spesialisasi coach wajib diisi.");
                String email = body.get("email");
                if (email == null || email.isBlank()) {
                    email = "coach." + System.currentTimeMillis() + "@gymyam.local";
                }
                String password = body.get("password");
                if (password == null || password.length() < 8) {
                    password = "CoachPass123!";
                }
                boolean tersedia = body.containsKey("ketersediaan")
                    ? Boolean.parseBoolean(body.get("ketersediaan"))
                    : true;

                AuthService.AuthResult created = authService.registerCoach(
                    nama,
                    email,
                    password,
                    body.get("noHp"),
                    spesialisasi,
                    body.get("bio"),
                    tersedia
                );
                sendJson(exchange, 201, ApiResponse.ok(created));
                return;
            }

            if ("PATCH".equals(method) || "PUT".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer coachId = pathId != null ? pathId : firstPositiveInt(body.get("idCoach"), body.get("coachId"));
                if (coachId == null) {
                    sendJson(exchange, 400, ApiResponse.error("idCoach wajib diisi."));
                    return;
                }
                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                requireValidAdmin(adminId);

                PersonalCoachDao.CoachRow existing = bimbinganService.getProfilCoach(coachId);
                String spesialisasi = (body.get("spesialisasi") != null && !body.get("spesialisasi").isBlank())
                    ? body.get("spesialisasi").trim()
                    : existing.spesialisasi();
                String bio = body.containsKey("bio") ? body.get("bio") : existing.bio();
                boolean tersedia = body.containsKey("ketersediaan")
                    ? Boolean.parseBoolean(body.get("ketersediaan"))
                    : existing.ketersediaan();

                PersonalCoachDao.CoachRow updated = bimbinganService.updateProfilCoach(
                    coachId, spesialisasi, bio, tersedia
                );

                // Opsional: sinkronkan nama/noHp/email di tabel pengguna jika dikirim
                updatePenggunaCoachFields(existing.idPengguna(), body.get("nama"), body.get("email"), body.get("noHp"));

                sendJson(exchange, 200, ApiResponse.ok(updated));
                return;
            }

            if ("DELETE".equals(method)) {
                Integer coachId = pathId != null ? pathId : parsePositiveInt(query.get("idCoach"));
                if (coachId == null) {
                    sendJson(exchange, 400, ApiResponse.error("idCoach wajib diisi."));
                    return;
                }
                Integer adminId = firstPositiveInt(query.get("adminId"), query.get("idAdmin"));
                requireValidAdmin(adminId);

                PersonalCoachDao.CoachRow existing = bimbinganService.getProfilCoach(coachId);
                boolean deleted = new PersonalCoachDao().delete(coachId);
                if (!deleted) {
                    sendJson(exchange, 404, ApiResponse.error("Coach tidak ditemukan."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(Map.of("deleted", true, "idCoach", coachId, "idPengguna", existing.idPengguna())));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            if ("23000".equals(e.getSQLState()) || e.getErrorCode() == 1451) {
                sendJson(exchange, 409, ApiResponse.error("Coach tidak bisa dihapus karena masih memiliki sesi bimbingan."));
                return;
            }
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses data coach: " + e.getMessage()));
        }
    }

    private static Integer extractSubPathPositiveInt(String path, String prefix, String suffix) {
        if (path == null || !path.startsWith(prefix) || !path.endsWith(suffix)) return null;
        String mid = path.substring(prefix.length(), path.length() - suffix.length());
        if (mid.isBlank() || mid.contains("/")) return null;
        return parsePositiveInt(mid);
    }

    private static void updatePenggunaCoachFields(int idPengguna, String nama, String email, String noHp) throws SQLException {
        boolean hasNama = nama != null && !nama.isBlank();
        boolean hasEmail = email != null && !email.isBlank();
        boolean hasNoHp = noHp != null;
        if (!hasNama && !hasEmail && !hasNoHp) return;

        StringBuilder sb = new StringBuilder("UPDATE pengguna SET ");
        java.util.List<Object> params = new java.util.ArrayList<>();
        if (hasNama) {
            sb.append("nama = ?, ");
            params.add(nama.trim());
        }
        if (hasEmail) {
            sb.append("email = ?, ");
            params.add(email.trim().toLowerCase());
        }
        if (hasNoHp) {
            sb.append("no_hp = ?, ");
            params.add(noHp.trim().isEmpty() ? null : noHp.trim());
        }
        sb.setLength(sb.length() - 2);
        sb.append(" WHERE idPengguna = ?");
        params.add(idPengguna);

        try (var conn = com.gymyam.config.DatabaseConfig.getConnection();
             var stmt = conn.prepareStatement(sb.toString())) {
            if (!conn.getAutoCommit()) {
                conn.setAutoCommit(true);
            }
            for (int i = 0; i < params.size(); i++) {
                stmt.setObject(i + 1, params.get(i));
            }
            int affected = stmt.executeUpdate();
            System.out.println("[handleAdminMembers] UPDATE pengguna idPengguna=" + idPengguna + " rows=" + affected);
        }
    }

    private static void handleAdminPackages(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();
        String path = exchange.getRequestURI().getPath();
        Integer pathId = extractTrailingPositiveInt(path, "/api/admin/packages/");

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());

        try {
            if ("GET".equals(method)) {
                if (pathId != null) {
                    Optional<PaketMembership> pkg = paketMembershipDao.findById(pathId);
                    if (pkg.isEmpty()) {
                        sendJson(exchange, 404, ApiResponse.error("Paket membership tidak ditemukan."));
                        return;
                    }
                    sendJson(exchange, 200, ApiResponse.ok(pkg.get()));
                    return;
                }
                List<PaketMembership> list = paketMembershipDao.findAll();
                sendJson(exchange, 200, ApiResponse.ok(list));
                return;
            }

            if ("POST".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                requireValidAdmin(adminId);

                String namaPaket = requireTrimmed(body.get("namaPaket"), "Nama paket wajib diisi.");
                Double harga = parsePositiveDouble(body.get("harga"));
                Integer durasiHari = parsePositiveInt(body.get("durasiHari"));
                if (harga == null || harga <= 0) {
                    sendJson(exchange, 400, ApiResponse.error("Harga paket harus lebih dari 0."));
                    return;
                }
                if (durasiHari == null || durasiHari <= 0) {
                    sendJson(exchange, 400, ApiResponse.error("Durasi hari harus berupa bilangan bulat lebih dari 0."));
                    return;
                }

                PaketMembership created = paketMembershipDao.insert(namaPaket, harga, durasiHari);
                sendJson(exchange, 201, ApiResponse.ok(created));
                return;
            }

            if ("PATCH".equals(method) || "PUT".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer idPaket = pathId != null
                    ? pathId
                    : firstPositiveInt(body.get("idPaket"), query.get("idPaket"));
                if (idPaket == null) {
                    sendJson(exchange, 400, ApiResponse.error("idPaket wajib diisi."));
                    return;
                }

                Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));
                requireValidAdmin(adminId);

                PaketMembership existing = paketMembershipDao.findById(idPaket)
                    .orElseThrow(() -> new IllegalArgumentException("Paket membership tidak ditemukan."));

                String namaPaket = (body.get("namaPaket") != null && !body.get("namaPaket").isBlank())
                    ? body.get("namaPaket").trim()
                    : existing.getNamaPaket();
                Double parsedHarga = body.containsKey("harga")
                    ? parsePositiveDouble(body.get("harga"))
                    : existing.getHarga();
                Integer parsedDurasi = body.containsKey("durasiHari")
                    ? parsePositiveInt(body.get("durasiHari"))
                    : existing.getDurasiHari();

                if (parsedHarga == null || parsedHarga <= 0) {
                    sendJson(exchange, 400, ApiResponse.error("Harga paket harus lebih dari 0."));
                    return;
                }
                if (parsedDurasi == null || parsedDurasi <= 0) {
                    sendJson(exchange, 400, ApiResponse.error("Durasi hari harus berupa bilangan bulat lebih dari 0."));
                    return;
                }

                double harga = parsedHarga;
                int durasiHari = parsedDurasi;

                Optional<PaketMembership> updated = paketMembershipDao.update(idPaket, namaPaket, harga, durasiHari);
                if (updated.isEmpty()) {
                    sendJson(exchange, 404, ApiResponse.error("Paket membership tidak ditemukan."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(updated.get()));
                return;
            }

            if ("DELETE".equals(method)) {
                Integer idPaket = pathId != null ? pathId : parsePositiveInt(query.get("idPaket"));
                if (idPaket == null) {
                    sendJson(exchange, 400, ApiResponse.error("idPaket wajib diisi."));
                    return;
                }

                Integer adminId = firstPositiveInt(query.get("adminId"), query.get("idAdmin"));
                requireValidAdmin(adminId);

                boolean deleted = paketMembershipDao.delete(idPaket);
                if (!deleted) {
                    sendJson(exchange, 404, ApiResponse.error("Paket membership tidak ditemukan."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(Map.of("deleted", true, "idPaket", idPaket)));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            String state = e.getSQLState();
            if ("23000".equals(state) || e.getErrorCode() == 1451) {
                sendJson(exchange, 409, ApiResponse.error("Paket tidak bisa dihapus karena masih digunakan langganan/pembayaran."));
                return;
            }
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses paket membership: " + e.getMessage()));
        }
    }

    private static Integer extractTrailingPositiveInt(String path, String prefix) {
        if (path == null || !path.startsWith(prefix)) return null;
        String tail = path.substring(prefix.length());
        if (tail.isBlank() || tail.contains("/")) return null;
        return parsePositiveInt(tail);
    }

    private static String requireTrimmed(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private static Double parsePositiveDouble(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            double val = Double.parseDouble(raw.trim());
            return Double.isFinite(val) && val > 0 ? val : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static void requireValidAdmin(Integer adminId) throws SQLException {
        if (adminId == null || adminId <= 0) {
            throw new IllegalArgumentException("adminId wajib diisi.");
        }
        String sql = "SELECT 1 FROM admin WHERE idAdmin = ?";
        try (var conn = com.gymyam.config.DatabaseConfig.getConnection();
             var stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, adminId);
            try (var rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    throw new IllegalArgumentException("Admin tidak ditemukan.");
                }
            }
        }
    }

    private static void processVerifyPayment(HttpExchange exchange, Integer pathPaymentId) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"PATCH".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        Map<String, String> body = parseJsonBody(readBody(exchange));

        Integer paymentId = pathPaymentId != null
            ? pathPaymentId
            : firstPositiveInt(body.get("pembayaranId"), body.get("idPembayaran"), query.get("pembayaranId"));
        Integer adminId = firstPositiveInt(body.get("adminId"), body.get("idAdmin"), query.get("adminId"));

        String rawDecision = body.get("disetujui");
        if (rawDecision == null) rawDecision = body.get("approved");
        if (rawDecision == null) rawDecision = query.get("disetujui");

        if (paymentId == null || adminId == null || rawDecision == null) {
            sendJson(exchange, 400, ApiResponse.error("pembayaranId, adminId, dan disetujui wajib diisi."));
            return;
        }

        String normalizedDecision = rawDecision.trim().toLowerCase();
        boolean disetujui;
        if ("true".equals(normalizedDecision) || "1".equals(normalizedDecision)) {
            disetujui = true;
        } else if ("false".equals(normalizedDecision) || "0".equals(normalizedDecision)) {
            disetujui = false;
        } else {
            sendJson(exchange, 400, ApiResponse.error("Nilai disetujui harus berupa true atau false."));
            return;
        }

        try {
            membershipService.verifikasiPembayaran(paymentId, adminId, disetujui);
            PembayaranDao.PembayaranDetail updated = membershipService.getDetailPembayaran(paymentId);
            String message = buildVerificationMessage(disetujui, updated);
            sendJson(exchange, 200, new ApiResponse<>(true, message, updated));
        } catch (IllegalArgumentException | IllegalStateException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses verifikasi pembayaran: " + e.getMessage()));
        }
    }

    private static String buildVerificationMessage(boolean disetujui, PembayaranDao.PembayaranDetail updated) {
        if (!disetujui) {
            return "Pembayaran ditolak.";
        }
        if (updated != null && updated.statusLangganan() == StatusLangganan.ACTIVE) {
            return "Pembayaran disetujui. Paket " + updated.namaPaket() + " menjadi paket aktif.";
        }
        return "Pembayaran disetujui, tetapi paket aktif tidak diganti karena sudah ada pembelian yang lebih baru yang terverifikasi.";
    }

    private static Integer firstPositiveInt(String... values) {
        for (String val : values) {
            Integer parsed = parsePositiveInt(val);
            if (parsed != null) return parsed;
        }
        return null;
    }

    private static void handleHealth(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }
        sendJson(exchange, 200, ApiResponse.ok(Map.of("status", "ok", "service", "GymHttpServer")));
    }

    private static void handleBuktiImage(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }
        String path = exchange.getRequestURI().getPath();
        String prefix = "/uploads/bukti/";
        String fileName = path.startsWith(prefix) ? path.substring(prefix.length()) : "";
        Path file = BuktiStorage.resolveForRead(fileName);
        if (file == null) {
            sendJson(exchange, 404, ApiResponse.error("File bukti tidak ditemukan."));
            return;
        }
        try {
            byte[] bytes = Files.readAllBytes(file);
            String name = file.getFileName().toString();
            String contentType = name.endsWith(".png") ? "image/png" : "image/jpeg";
            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        } catch (IOException e) {
            sendJson(exchange, 404, ApiResponse.error("File bukti tidak ditemukan."));
        }
    }

    private static void handlePackages(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }
        try {
            List<PaketMembership> list = paketMembershipDao.findAll();
            sendJson(exchange, 200, ApiResponse.ok(list));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil paket membership: " + e.getMessage()));
        }
    }

    private static void handleLogin(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        try {
            Map<String, String> body = parseJsonBody(readBody(exchange));
            String email = body.get("email");
            String password = body.get("password");

            AuthService.AuthResult result = authService.login(email, password);
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("idPengguna", result.idPengguna());
            data.put("idProfil", result.idProfil());
            data.put("nama", result.nama());
            data.put("email", result.email());
            data.put("role", result.role().name());
            data.put("noHp", result.noHp());

            sendJson(exchange, 200, ApiResponse.ok(data));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 401, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses login: " + e.getMessage()));
        }
    }

    private static void handleRegisterMember(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        try {
            Map<String, String> body = parseJsonBody(readBody(exchange));
            AuthService.AuthResult result = authService.registerMember(
                body.get("nama"),
                body.get("email"),
                body.get("password"),
                body.get("noHp"),
                body.get("jenisKelamin"),
                parseNullableDouble(body.get("beratKg")),
                parseNullableDouble(body.get("tinggiCm"))
            );
            sendJson(exchange, 201, ApiResponse.ok(result));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal registrasi member: " + e.getMessage()));
        }
    }

    private static void handleRegisterCoach(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        try {
            Map<String, String> body = parseJsonBody(readBody(exchange));
            boolean tersedia = body.containsKey("ketersediaan")
                ? Boolean.parseBoolean(body.get("ketersediaan"))
                : true;

            AuthService.AuthResult result = authService.registerCoach(
                body.get("nama"),
                body.get("email"),
                body.get("password"),
                body.get("noHp"),
                body.get("spesialisasi"),
                body.get("bio"),
                tersedia
            );
            sendJson(exchange, 201, ApiResponse.ok(result));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal registrasi coach: " + e.getMessage()));
        }
    }

    private static void handleCoaches(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }
        try {
            List<PersonalCoachDao.CoachRow> list = bimbinganService.getDaftarCoach();
            sendJson(exchange, 200, ApiResponse.ok(list));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil daftar coach: " + e.getMessage()));
        }
    }

    private static void handleCoachProfile(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("GET".equals(method)) {
                Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
                Integer coachId = parsePositiveInt(query.get("coachId"));
                if (coachId == null) {
                    sendJson(exchange, 400, ApiResponse.error("Parameter coachId wajib diisi."));
                    return;
                }
                PersonalCoachDao.CoachRow row = bimbinganService.getProfilCoach(coachId);
                sendJson(exchange, 200, ApiResponse.ok(row));
                return;
            }

            if ("PATCH".equals(method) || "PUT".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer coachId = parsePositiveInt(
                    body.containsKey("coachId") ? body.get("coachId") : body.get("idCoach")
                );
                if (coachId == null) {
                    sendJson(exchange, 400, ApiResponse.error("coachId wajib diisi."));
                    return;
                }
                String spesialisasi = body.get("spesialisasi");
                String bio = body.get("bio");
                boolean ketersediaan = body.containsKey("ketersediaan")
                    ? Boolean.parseBoolean(body.get("ketersediaan"))
                    : bimbinganService.getProfilCoach(coachId).ketersediaan();

                PersonalCoachDao.CoachRow updated = bimbinganService.updateProfilCoach(
                    coachId, spesialisasi, bio, ketersediaan
                );
                sendJson(exchange, 200, ApiResponse.ok(updated));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 404, ApiResponse.error(e.getMessage()));
        } catch (IllegalStateException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses profil coach: " + e.getMessage()));
        }
    }

    private static void handleCoachMembers(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        Integer coachId = parsePositiveInt(query.get("coachId"));
        if (coachId == null) {
            sendJson(exchange, 400, ApiResponse.error("Parameter coachId wajib diisi dan harus berupa angka positif."));
            return;
        }

        try {
            List<SesiBimbinganDao.MemberBimbinganRow> members = bimbinganService.getMemberBimbingan(coachId);
            sendJson(exchange, 200, ApiResponse.ok(members));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 404, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil data member bimbingan: " + e.getMessage()));
        }
    }

    private static void handleCoachAvailability(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"PUT".equalsIgnoreCase(exchange.getRequestMethod()) && !"PATCH".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        try {
            Map<String, String> body = parseJsonBody(readBody(exchange));
            Integer coachId = parsePositiveInt(body.get("coachId"));
            if (coachId == null) {
                sendJson(exchange, 400, ApiResponse.error("coachId wajib diisi."));
                return;
            }
            boolean tersedia = Boolean.parseBoolean(body.get("ketersediaan"));
            boolean updated = bimbinganService.updateKetersediaanCoach(coachId, tersedia);
            sendJson(exchange, 200, ApiResponse.ok(Map.of("coachId", coachId, "ketersediaan", tersedia, "updated", updated)));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memperbarui ketersediaan coach: " + e.getMessage()));
        }
    }

    private static void handleMemberCoach(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("GET".equals(method)) {
                Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
                Integer memberId = parsePositiveInt(query.get("memberId"));
                if (memberId == null) {
                    sendJson(exchange, 400, ApiResponse.error("Parameter memberId wajib diisi."));
                    return;
                }
                Optional<PersonalCoachDao.CoachRow> coach = bimbinganService.getCoachSesiTerdekat(memberId);
                sendJson(exchange, 200, ApiResponse.ok(coach.orElse(null)));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException | IllegalStateException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil coach member dari sesi bimbingan: " + e.getMessage()));
        }
    }

    private static void handleBimbinganSesi(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("POST".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer memberId = parsePositiveInt(body.get("memberId"));
                Integer coachId = parsePositiveInt(body.get("coachId"));
                if (memberId == null || coachId == null) {
                    sendJson(exchange, 400, ApiResponse.error("memberId dan coachId wajib diisi."));
                    return;
                }
                String tanggalRaw = body.get("tanggalSesi");
                if (tanggalRaw == null || tanggalRaw.isBlank()) {
                    sendJson(exchange, 400, ApiResponse.error("tanggalSesi wajib diisi (format YYYY-MM-DDTHH:mm)."));
                    return;
                }
                LocalDateTime tanggalSesi;
                try {
                    tanggalSesi = LocalDateTime.parse(tanggalRaw.trim());
                } catch (java.time.format.DateTimeParseException e) {
                    throw new IllegalArgumentException("Format tanggalSesi tidak valid. Gunakan format YYYY-MM-DDTHH:mm.");
                }
                String catatanAwal = body.containsKey("catatanAwal")
                    ? body.get("catatanAwal")
                    : body.get("catatan");

                SesiBimbinganDao.SesiRow row = bimbinganService.buatSesi(
                    memberId, coachId, tanggalSesi, catatanAwal
                );
                sendJson(exchange, 201, ApiResponse.ok(row));
                return;
            }

            if ("PATCH".equals(method) || "PUT".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer idSesi = parsePositiveInt(body.get("idSesi"));
                if (idSesi == null) {
                    sendJson(exchange, 400, ApiResponse.error("idSesi wajib diisi."));
                    return;
                }
                String statusSesi = body.containsKey("statusSesi")
                    ? body.get("statusSesi")
                    : body.get("status");
                String catatan = body.containsKey("catatanBimbingan")
                    ? body.get("catatanBimbingan")
                    : body.get("catatan");
                Integer requesterMemberId = parsePositiveInt(body.get("memberId"));
                SesiBimbinganDao.SesiRow updated = bimbinganService.perbaruiSesi(
                    idSesi, statusSesi, catatan, requesterMemberId
                );
                sendJson(exchange, 200, ApiResponse.ok(updated));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException | IllegalStateException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses sesi bimbingan: " + e.getMessage()));
        }
    }

    private static void handleBimbinganRiwayat(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
            return;
        }

        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        Integer memberId = parsePositiveInt(query.get("memberId"));
        if (memberId == null) {
            sendJson(exchange, 400, ApiResponse.error("Parameter memberId wajib diisi."));
            return;
        }
        Integer coachId = parsePositiveInt(query.get("coachId"));
        if (query.containsKey("coachId") && coachId == null) {
            sendJson(exchange, 400, ApiResponse.error("Parameter coachId tidak valid."));
            return;
        }

        try {
            List<SesiBimbinganDao.SesiRow> riwayat = bimbinganService.getRiwayatMember(memberId, coachId);
            sendJson(exchange, 200, ApiResponse.ok(riwayat));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal mengambil riwayat sesi: " + e.getMessage()));
        }
    }

    private static void handleBmiRiwayat(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("GET".equals(method)) {
                Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
                Integer memberId = parsePositiveInt(query.get("memberId"));
                if (memberId == null) {
                    sendJson(exchange, 400, ApiResponse.error("Parameter memberId wajib diisi."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(bmiService.getRiwayat(memberId)));
                return;
            }

            if ("POST".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer memberId = parsePositiveInt(body.get("memberId"));
                Double beratKg = parseNullableDouble(body.get("beratKg"));
                Double tinggiCm = parseNullableDouble(body.get("tinggiCm"));
                if (memberId == null || beratKg == null || tinggiCm == null) {
                    sendJson(exchange, 400, ApiResponse.error("memberId, beratKg, dan tinggiCm wajib diisi."));
                    return;
                }
                sendJson(exchange, 201, ApiResponse.ok(bmiService.simpanRiwayat(memberId, beratKg, tinggiCm)));
                return;
            }

            if ("DELETE".equals(method)) {
                Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
                Integer idBmi = parsePositiveInt(query.get("idBmi"));
                Integer memberId = parsePositiveInt(query.get("memberId"));
                if (idBmi == null || memberId == null) {
                    sendJson(exchange, 400, ApiResponse.error("Parameter idBmi dan memberId wajib diisi."));
                    return;
                }
                boolean deleted = bmiService.hapusRiwayat(idBmi, memberId);
                sendJson(exchange, 200, ApiResponse.ok(Map.of("idBmi", idBmi, "deleted", deleted)));
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses riwayat BMI: " + e.getMessage()));
        }
    }

    private static void handleMemberBmi(HttpExchange exchange) throws IOException {
        if (handlePreflight(exchange)) return;
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("GET".equals(method)) {
                Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
                Integer memberId = parsePositiveInt(query.get("memberId"));
                if (memberId == null) {
                    sendJson(exchange, 400, ApiResponse.error("Parameter memberId wajib diisi."));
                    return;
                }
                sendJson(exchange, 200, ApiResponse.ok(bmiService.getCurrentMemberBmi(memberId)));
                return;
            }

            if ("PATCH".equals(method) || "PUT".equals(method)) {
                Map<String, String> body = parseJsonBody(readBody(exchange));
                Integer memberId = parsePositiveInt(body.get("memberId"));
                Double beratKg = parseNullableDouble(body.get("beratKg"));
                Double tinggiCm = parseNullableDouble(body.get("tinggiCm"));

                if (memberId == null || beratKg == null || tinggiCm == null) {
                    sendJson(exchange, 400, ApiResponse.error("memberId, beratKg, dan tinggiCm wajib diisi."));
                    return;
                }

                sendJson(
                    exchange,
                    200,
                    ApiResponse.ok(bmiService.tetapkanBmiAktif(memberId, beratKg, tinggiCm))
                );
                return;
            }

            sendJson(exchange, 405, ApiResponse.error("Method tidak diizinkan."));
        } catch (IllegalArgumentException | IllegalStateException e) {
            sendJson(exchange, 400, ApiResponse.error(e.getMessage()));
        } catch (SQLException e) {
            sendJson(exchange, 500, ApiResponse.error("Gagal memproses BMI member: " + e.getMessage()));
        }
    }

    private static boolean handlePreflight(HttpExchange exchange) throws IOException {
        Headers headers = exchange.getResponseHeaders();
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");

        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return true;
        }
        return false;
    }

    private static void sendJson(HttpExchange exchange, int statusCode, Object payload) throws IOException {
        Headers headers = exchange.getResponseHeaders();
        headers.set("Content-Type", "application/json; charset=UTF-8");
        headers.set("Access-Control-Allow-Origin", "*");

        String json = toJson(payload);
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String readBody(HttpExchange exchange) throws IOException {
        try (InputStream is = exchange.getRequestBody()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static Map<String, String> parseQuery(String rawQuery) {
        Map<String, String> map = new LinkedHashMap<>();
        if (rawQuery == null || rawQuery.isBlank()) return map;
        for (String pair : rawQuery.split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String key = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String val = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                map.put(key, val);
            }
        }
        return map;
    }

    private static Integer parsePositiveInt(String val) {
        if (val == null || val.isBlank()) return null;
        try {
            int parsed = Integer.parseInt(val.trim());
            return parsed > 0 ? parsed : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static Double parseNullableDouble(String val) {
        if (val == null || val.isBlank()) return null;
        try {
            return Double.parseDouble(val.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static Map<String, String> parseJsonBody(String json) {
        Map<String, String> map = new LinkedHashMap<>();
        if (json == null || json.isBlank()) return map;
        String trimmed = json.trim();
        if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
            trimmed = trimmed.substring(1, trimmed.length() - 1).trim();
        }
        if (trimmed.isEmpty()) return map;

        boolean inQuotes = false;
        StringBuilder current = new StringBuilder();
        java.util.List<String> pairs = new java.util.ArrayList<>();
        for (int i = 0; i < trimmed.length(); i++) {
            char c = trimmed.charAt(i);
            if (c == '"' && (i == 0 || trimmed.charAt(i - 1) != '\\')) {
                inQuotes = !inQuotes;
            }
            if (c == ',' && !inQuotes) {
                pairs.add(current.toString());
                current.setLength(0);
            } else {
                current.append(c);
            }
        }
        pairs.add(current.toString());

        for (String pair : pairs) {
            int colon = pair.indexOf(':');
            if (colon <= 0) continue;
            String key = unquote(pair.substring(0, colon).trim());
            String val = unquote(pair.substring(colon + 1).trim());
            if (!"null".equalsIgnoreCase(val)) {
                map.put(key, val);
            }
        }
        return map;
    }

    private static String unquote(String s) {
        if (s.length() >= 2 && s.startsWith("\"") && s.endsWith("\"")) {
            return s.substring(1, s.length() - 1)
                .replace("\\\"", "\"")
                .replace("\\\\", "\\");
        }
        return s;
    }

    private static String quote(String s) {
        if (s == null) return "null";
        return "\"" + escapeJson(s) + "\"";
    }

    private static String toJson(Object obj) {
        if (obj == null) return "null";
        if (obj instanceof String s) return quote(s);
        if (obj instanceof Number || obj instanceof Boolean) return obj.toString();
        if (obj instanceof Map<?, ?> map) {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            for (Map.Entry<?, ?> e : map.entrySet()) {
                if (!first) sb.append(",");
                first = false;
                sb.append(quote(String.valueOf(e.getKey()))).append(":").append(toJson(e.getValue()));
            }
            return sb.append("}").toString();
        }
        if (obj instanceof Iterable<?> list) {
            StringBuilder sb = new StringBuilder("[");
            boolean first = true;
            for (Object item : list) {
                if (!first) sb.append(",");
                first = false;
                sb.append(toJson(item));
            }
            return sb.append("]").toString();
        }
        if (obj instanceof ApiResponse<?> resp) {
            return "{\"success\":" + resp.success()
                + ",\"message\":" + toJson(resp.message())
                + ",\"data\":" + toJson(resp.data()) + "}";
        }
        if (obj instanceof PaketMembership p) {
            return "{\"idPaket\":" + p.getIdPaket()
                + ",\"namaPaket\":" + quote(p.getNamaPaket())
                + ",\"harga\":" + p.getHarga()
                + ",\"durasiHari\":" + p.getDurasiHari() + "}";
        }
        if (obj instanceof AuthService.AuthResult r) {
            return "{\"idPengguna\":" + r.idPengguna()
                + ",\"idProfil\":" + toJson(r.idProfil())
                + ",\"nama\":" + toJson(r.nama())
                + ",\"email\":" + toJson(r.email())
                + ",\"role\":" + toJson(r.role() == null ? null : r.role().name())
                + ",\"noHp\":" + toJson(r.noHp()) + "}";
        }
        if (obj instanceof PersonalCoachDao.CoachRow c) {
            return "{\"idCoach\":" + c.idCoach()
                + ",\"idPengguna\":" + c.idPengguna()
                + ",\"spesialisasi\":" + toJson(c.spesialisasi())
                + ",\"bio\":" + toJson(c.bio())
                + ",\"ketersediaan\":" + c.ketersediaan()
                + ",\"nama\":" + toJson(c.nama()) + "}";
        }
        if (obj instanceof SesiBimbinganDao.MemberBimbinganRow m) {
            String jadwal = m.jadwalTerdekat() == null ? null : m.jadwalTerdekat().toString();
            return "{\"idMember\":" + m.idMember()
                + ",\"idPengguna\":" + m.idPengguna()
                + ",\"nama\":" + toJson(m.nama())
                + ",\"email\":" + toJson(m.email())
                + ",\"noHp\":" + toJson(m.noHp())
                + ",\"jenisKelamin\":" + toJson(m.jenisKelamin())
                + ",\"beratKg\":" + toJson(m.beratKg())
                + ",\"tinggiCm\":" + toJson(m.tinggiCm())
                + ",\"totalSesi\":" + m.totalSesi()
                + ",\"sesiTerakhir\":" + toJson(m.sesiTerakhir() == null ? null : m.sesiTerakhir().toString())
                + ",\"sesiAktif\":" + m.sesiAktif()
                + ",\"jadwalTerdekat\":" + toJson(jadwal) + "}";
        }
        if (obj instanceof SesiBimbinganDao.SesiRow s) {
            return "{\"idSesi\":" + s.idSesi()
                + ",\"idMember\":" + s.idMember()
                + ",\"idCoach\":" + s.idCoach()
                + ",\"tanggalSesi\":" + toJson(s.tanggalSesi() == null ? null : s.tanggalSesi().toString())
                + ",\"catatanBimbingan\":" + toJson(s.catatanBimbingan())
                + ",\"statusSesi\":" + toJson(s.statusSesi())
                + ",\"catatanAwal\":" + toJson(s.catatanAwal())
                + ",\"namaCoach\":" + toJson(s.namaCoach()) + "}";
        }
        if (obj instanceof BmiService.BmiSummary b) {
            return "{\"idMember\":" + b.idMember()
                + ",\"beratKg\":" + toJson(b.beratKg())
                + ",\"tinggiCm\":" + toJson(b.tinggiCm())
                + ",\"nilaiBmi\":" + toJson(b.nilaiBmi())
                + ",\"kategori\":" + toJson(b.kategori())
                + ",\"jenisKelamin\":" + toJson(b.jenisKelamin()) + "}";
        }
        if (obj instanceof BmiRecordDao.BmiRecordRow r) {
            return "{\"idBmi\":" + r.idBmi()
                + ",\"idMember\":" + r.idMember()
                + ",\"beratKg\":" + r.beratKg()
                + ",\"tinggiCm\":" + r.tinggiCm()
                + ",\"nilaiBmi\":" + r.nilaiBmi()
                + ",\"kategori\":" + toJson(r.kategori())
                + ",\"tanggalHitung\":" + toJson(r.tanggalHitung() == null ? null : r.tanggalHitung().toString()) + "}";
        }
        if (obj instanceof MembershipService.LanggananInfo l) {
            return "{\"idLangganan\":" + l.idLangganan()
                + ",\"idMember\":" + l.idMember()
                + ",\"idPaket\":" + l.idPaket()
                + ",\"namaPaket\":" + toJson(l.namaPaket())
                + ",\"harga\":" + l.harga()
                + ",\"durasiHari\":" + l.durasiHari()
                + ",\"tanggalMulai\":" + toJson(l.tanggalMulai() == null ? null : l.tanggalMulai().toString())
                + ",\"tanggalSelesai\":" + toJson(l.tanggalSelesai() == null ? null : l.tanggalSelesai().toString())
                + ",\"statusLangganan\":" + toJson(l.statusLangganan() == null ? null : l.statusLangganan().name()) + "}";
        }
        if (obj instanceof MembershipService.PembayaranInfo p) {
            return "{\"idPembayaran\":" + p.idPembayaran()
                + ",\"idMember\":" + p.idMember()
                + ",\"idAdmin\":" + toJson(p.idAdmin())
                + ",\"jumlahBayar\":" + p.jumlahBayar()
                + ",\"tanggalBayar\":" + toJson(p.tanggalBayar() == null ? null : p.tanggalBayar().toString())
                + ",\"statusBayar\":" + toJson(p.statusBayar() == null ? null : p.statusBayar().name())
                + ",\"buktiPembayaran\":" + toJson(p.buktiPembayaran()) + "}";
        }
        if (obj instanceof PembayaranDao.PembayaranDetail d) {
            return "{\"idPembayaran\":" + d.idPembayaran()
                + ",\"idMember\":" + d.idMember()
                + ",\"idAdmin\":" + toJson(d.idAdmin())
                + ",\"idLangganan\":" + toJson(d.idLangganan())
                + ",\"namaMember\":" + toJson(d.namaMember())
                + ",\"idPaket\":" + toJson(d.idPaket())
                + ",\"namaPaket\":" + toJson(d.namaPaket())
                + ",\"jumlahBayar\":" + d.jumlahBayar()
                + ",\"tanggalBayar\":" + toJson(d.tanggalBayar() == null ? null : d.tanggalBayar().toString())
                + ",\"statusBayar\":" + toJson(d.statusBayar() == null ? null : d.statusBayar().name())
                + ",\"statusLangganan\":" + toJson(d.statusLangganan() == null ? null : d.statusLangganan().name())
                + ",\"buktiPembayaran\":" + toJson(d.buktiPembayaran()) + "}";
        }
        return quote(obj.toString());
    }

    private static String escapeJson(String s) {
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    public record ApiResponse<T>(boolean success, String message, T data) {
        public static <T> ApiResponse<T> ok(T data) {
            return new ApiResponse<>(true, "OK", data);
        }
        public static <T> ApiResponse<T> error(String message) {
            return new ApiResponse<>(false, message, null);
        }
    }
}