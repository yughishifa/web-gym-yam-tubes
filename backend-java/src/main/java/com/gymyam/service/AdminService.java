package com.gymyam.service;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.dao.AdminDao;
import com.gymyam.dao.MemberDao;
import com.gymyam.dao.PaketMembershipDao;
import com.gymyam.dao.PenggunaDao;
import com.gymyam.dao.PersonalCoachDao;
import com.gymyam.enums.StatusLangganan;
import com.gymyam.model.PaketMembership;
import com.gymyam.security.PasswordHasher;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class AdminService {

    private final AdminDao adminDao;
    private final PenggunaDao penggunaDao;
    private final MemberDao memberDao;
    private final PersonalCoachDao coachDao;
    private final PaketMembershipDao paketMembershipDao;
    private final AuthService authService;
    private final MembershipService membershipService;

    public AdminService() {
        this(
            new AdminDao(),
            new PenggunaDao(),
            new MemberDao(),
            new PersonalCoachDao(),
            new PaketMembershipDao(),
            new AuthService(),
            new MembershipService()
        );
    }

    public AdminService(
        AdminDao adminDao,
        PenggunaDao penggunaDao,
        MemberDao memberDao,
        PersonalCoachDao coachDao,
        PaketMembershipDao paketMembershipDao,
        AuthService authService,
        MembershipService membershipService
    ) {
        this.adminDao = adminDao;
        this.penggunaDao = penggunaDao;
        this.memberDao = memberDao;
        this.coachDao = coachDao;
        this.paketMembershipDao = paketMembershipDao;
        this.authService = authService;
        this.membershipService = membershipService;
    }

    private boolean requireValidAdmin(int adminId) throws SQLException {
        String sql = "SELECT 1 FROM admin WHERE idAdmin = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, adminId);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next();
            }
        }
    }

    // --- Members ---

    public Map<String, Object> listMembers(int adminId) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String sql = """
            SELECT m.idMember, m.idPengguna, p.nama, p.email, p.no_hp AS noHp,
                   m.jenisKelamin, m.beratKg, m.tinggiCm,
                   l.idLangganan, l.idPaket, pk.namaPaket,
                   DATE(l.tanggalMulai) AS tanggalMulai,
                   DATE(l.tanggalSelesai) AS tanggalSelesai,
                   l.statusLangganan
            FROM member m
            JOIN pengguna p ON p.idPengguna = m.idPengguna
            LEFT JOIN (
                SELECT idMember,
                       idLangganan,
                       idPaket,
                       tanggalMulai,
                       tanggalSelesai,
                       statusLangganan,
                       ROW_NUMBER() OVER (
                         PARTITION BY idMember
                         ORDER BY CASE WHEN statusLangganan='ACTIVE' AND (tanggalSelesai IS NULL OR tanggalSelesai >= CURRENT_DATE) THEN 0 ELSE 1 END, idLangganan DESC
                       ) AS rn
                FROM langganan
            ) l ON l.idMember = m.idMember AND l.rn = 1
            LEFT JOIN paket_membership pk ON pk.idPaket = l.idPaket
            ORDER BY m.idMember ASC
            """;
        Map<String, Object> result = new HashMap<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            java.util.List<Map<String, Object>> rows = new java.util.ArrayList<>();
            while (rs.next()) {
                Map<String, Object> row = new HashMap<>();
                row.put("idMember", rs.getInt("idMember"));
                row.put("idPengguna", rs.getInt("idPengguna"));
                row.put("nama", rs.getString("nama"));
                row.put("email", rs.getString("email"));
                row.put("noHp", rs.getString("noHp"));
                String jk = rs.getString("jenisKelamin");
                row.put("jenisKelamin", jk == null ? null : (jk.trim().toUpperCase().startsWith("P") ? "P" : "L"));
                row.put("beratKg", rs.getDouble("beratKg"));
                row.put("tinggiCm", rs.getDouble("tinggiCm"));
                row.put("idLangganan", rs.getInt("idLangganan"));
                row.put("idPaket", rs.getInt("idPaket"));
                row.put("namaPaket", rs.getString("namaPaket") == null ? "-" : rs.getString("namaPaket"));
                row.put("tanggalMulai", rs.getString("tanggalMulai"));
                row.put("tanggalSelesai", rs.getString("tanggalSelesai"));
                row.put("statusLangganan", rs.getString("statusLangganan"));
                rows.add(row);
            }
            result.put("members", rows);
        }
        return result;
    }

    public Map<String, Object> getMemberDetail(int adminId, int idMember) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        Map<String, Object> member = new HashMap<>();
        String mSql = """
            SELECT m.idMember, m.idPengguna, p.nama, p.email, p.no_hp AS noHp,
                   m.jenisKelamin, m.beratKg, m.tinggiCm
            FROM member m
            JOIN pengguna p ON p.idPengguna = m.idPengguna
            WHERE m.idMember = ?
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(mSql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    member.put("idMember", rs.getInt("idMember"));
                    member.put("idPengguna", rs.getInt("idPengguna"));
                    member.put("nama", rs.getString("nama"));
                    member.put("email", rs.getString("email"));
                    member.put("noHp", rs.getString("noHp"));
                    String jk = rs.getString("jenisKelamin");
                    member.put("jenisKelamin", jk == null ? null : (jk.trim().toUpperCase().startsWith("P") ? "P" : "L"));
                    member.put("beratKg", rs.getDouble("beratKg"));
                    member.put("tinggiCm", rs.getDouble("tinggiCm"));
                }
            }
        }
        // riwayat langganan
        java.util.List<Map<String, Object>> riwayat = new java.util.ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement("""
                SELECT l.idLangganan, l.idMember, l.idPaket, l.tanggalMulai, l.tanggalSelesai, l.statusLangganan,
                       pk.namaPaket, pk.harga, pk.durasiHari
                FROM langganan l
                JOIN paket_membership pk ON pk.idPaket = l.idPaket
                WHERE l.idMember = ?
                ORDER BY l.idLangganan DESC
                """)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> entry = new HashMap<>();
                    entry.put("idLangganan", rs.getInt("idLangganan"));
                    entry.put("idPaket", rs.getInt("idPaket"));
                    entry.put("namaPaket", rs.getString("namaPaket"));
                    entry.put("harga", rs.getDouble("harga"));
                    entry.put("durasiHari", rs.getInt("durasiHari"));
                    entry.put("tanggalMulai", rs.getDate("tanggalMulai"));
                    entry.put("tanggalSelesai", rs.getDate("tanggalSelesai"));
                    entry.put("statusLangganan", rs.getString("statusLangganan"));
                    riwayat.add(entry);
                }
            }
        }
        member.put("riwayatLangganan", riwayat);
        // daftar pembayaran
        java.util.List<Map<String, Object>> pembayaran = new java.util.ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement("""
                SELECT py.idPembayaran, py.idMember, py.idAdmin, py.idLangganan, py.jumlahBayar, py.tanggalBayar, py.statusBayar,
                       u.nama AS namaAdmin,
                       s.statusBayar,
                       l.statusLangganan
                FROM pembayaran py
                JOIN pengguna u ON u.idPengguna = py.idAdmin
                JOIN langganan l ON l.idLangganan = py.idLangganan
                WHERE py.idMember = ?
                ORDER BY py.idPembayaran DESC
                """)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> entry = new HashMap<>();
                    entry.put("idPembayaran", rs.getInt("idPembayaran"));
                    entry.put("idMember", rs.getInt("idMember"));
                    Integer ad = rs.getInt("idAdmin");
                    entry.put("idAdmin", ad != 0 ? ad : null);
                    entry.put("namaAdmin", rs.getString("namaAdmin"));
                    entry.put("jumlahBayar", rs.getDouble("jumlahBayar"));
                    entry.put("tanggalBayar", rs.getTimestamp("tanggalBayar"));
                    entry.put("statusBayar", rs.getString("statusBayar"));
                    entry.put("statusLangganan", rs.getString("statusLangganan"));
                    pembayaran.add(entry);
                }
            }
        }
        member.put("pembayaran", pembayaran);
        return member;
    }

    public Map<String, Object> createAdminMember(int adminId, String nama, String email, String password, String noHp, String jenisKelamin, Double beratKg, Double tinggiCm, Integer idPaket) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        validatePassword(password);
        ensureEmailAvailable(normalizedEmail);
        String cleanNoHp = normalizeOptional(noHp);
        String cleanGender = normalizeOptional(jenisKelamin);
        if (beratKg != null && beratKg <= 0) throw new IllegalArgumentException("Berat badan harus > 0.");
        if (tinggiCm != null && tinggiCm <= 0) throw new IllegalArgumentException("Tinggi badan harus > 0.");
        String passwordHash = PasswordHasher.hash(password);

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idPengguna = insertPenggunaTx(conn, cleanNama, normalizedEmail, passwordHash, Role.MEMBER, cleanNoHp);
                int idMember = insertMemberTx(conn, idPengguna, beratKg, tinggiCm, cleanGender);

                if (idPaket != null && idPaket > 0) {
                    membershipService.pilihPaket(idMember, idPaket);
                }

                conn.commit();
                Map<String, Object> res = new HashMap<>();
                res.put("idMember", idMember);
                res.put("idPengguna", idPengguna);
                res.put("nama", cleanNama);
                res.put("email", normalizedEmail);
                res.put("role", "MEMBER");
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public Map<String, Object> updateAdminMember(int adminId, int idMember, String nama, String email, String noHp, String jenisKelamin, Double beratKg, Double tinggiCm, String password) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        String cleanNoHp = normalizeOptional(noHp);
        String cleanGender = normalizeOptional(jenisKelamin);
        if (beratKg != null && beratKg <= 0) throw new IllegalArgumentException("Berat badan harus > 0.");
        if (tinggiCm != null && tinggiCm <= 0) throw new IllegalArgumentException("Tinggi badan harus > 0.");

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // cek email unik selain diri sendiri
                if (penggunaDao.emailExistsForUpdate(normalizedEmail, idMember)) {
                    throw new IllegalArgumentException("Email sudah terdaftar oleh pengguna lain.");
                }
                // update pengguna
                int updated = updatePenggunaTx(conn, idMember, normalizedEmail, cleanNoHp, password);
                // update member
                int memberUpdated = updateMemberTx(conn, idMember, cleanGender, beratKg, tinggiCm);
                if (updated == 0 || memberUpdated == 0) {
                    throw new IllegalStateException("Gagal memperbarui data member atau pengguna.");
                }
                conn.commit();
                // return data terbaru
                return getMemberDetail(adminId, idMember);
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public Map<String, Object> deleteAdminMember(int adminId, int idMember) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // cek referensi yang melanggar FK
                String cekSql = """
                    SELECT COUNT(*) AS cnt
                    FROM (
                        SELECT 1 FROM langganan WHERE idMember = ?
                        UNION ALL SELECT 1 FROM pembayaran WHERE idMember = ?
                        UNION ALL SELECT 1 FROM sesi_bimbingan WHERE idMember = ?
                        UNION ALL SELECT 1 FROM bmi_record WHERE idMember = ?
                    ) t
                    """;
                try (PreparedStatement cekStmt = conn.prepareStatement(cekSql)) {
                    cekStmt.setInt(1, idMember);
                    cekStmt.setInt(2, idMember);
                    cekStmt.setInt(3, idMember);
                    cekStmt.setInt(4, idMember);
                    try (ResultSet rs = cekStmt.executeQuery()) {
                        if (rs.next() && rs.getInt("cnt") > 0) {
                            rollbackQuietly(conn);
                            throw new IllegalStateException("Member tidak dapat dihapus karena masih memiliki riwayat langganan, pembayaran, sesi bimbingan, atau BMI. Riwayat tidak dihapus permanen.");
                        }
                    }
                }
                // hapus member dulu lalu pengguna
                int memberDeleted = deleteMemberTx(conn, idMember);
                int penggunaDeleted = deletePenggunaTx(conn, idMember);
                if (memberDeleted == 0 || penggunaDeleted == 0) {
                    throw new IllegalStateException("Gagal menghapus member atau pengguna.");
                }
                conn.commit();
                Map<String, Object> res = new HashMap<>();
                res.put("idMember", idMember);
                res.put("deleted", true);
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    // --- Coaches ---

    public Map<String, Object> listCoaches(int adminId) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String sql = """
            SELECT c.idCoach, c.idPengguna, p.nama, p.email, p.no_hp AS noHp,
                   c.spesialisasi, c.bio, c.ketersediaan
            FROM personal_coach c
            JOIN pengguna p ON p.idPengguna = c.idPengguna
            ORDER BY c.idCoach ASC
            """;
        Map<String, Object> result = new HashMap<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            java.util.List<Map<String, Object>> rows = new java.util.ArrayList<>();
            while (rs.next()) {
                Map<String, Object> row = new HashMap<>();
                row.put("idCoach", rs.getInt("idCoach"));
                row.put("idPengguna", rs.getInt("idPengguna"));
                row.put("nama", rs.getString("nama"));
                row.put("email", rs.getString("email"));
                row.put("noHp", rs.getString("noHp"));
                row.put("spesialisasi", rs.getString("spesialisasi"));
                row.put("bio", rs.getString("bio"));
                row.put("ketersediaan", rs.getBoolean("ketersediaan"));
                rows.add(row);
            }
            result.put("coaches", rows);
        }
        return result;
    }

    public Map<String, Object> createAdminCoach(int adminId, String nama, String email, String password, String noHp, String spesialisasi, String bio, Boolean ketersediaan) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        validatePassword(password);
        ensureEmailAvailable(normalizedEmail);
        String cleanNoHp = normalizeOptional(noHp);
        String cleanSpesialisasi = requireNonBlank(spesialisasi, "Spesialisasi tidak boleh kosong.");
        String cleanBio = normalizeOptional(bio);
        boolean tersedia = ketersediaan != null && ketersediaan;

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idPengguna = insertPenggunaTx(conn, cleanNama, normalizedEmail, PasswordHasher.hash(password), Role.COACH, cleanNoHp);
                int idCoach = insertCoachTx(conn, idPengguna, cleanSpesialisasi, cleanBio, tersedia);
                conn.commit();
                Map<String, Object> res = new HashMap<>();
                res.put("idCoach", idCoach);
                res.put("idPengguna", idPengguna);
                res.put("nama", cleanNama);
                res.put("role", "COACH");
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public Map<String, Object> updateAdminCoach(int adminId, int idCoach, String nama, String email, String noHp, String spesialisasi, String bio, Boolean ketersediaan) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        String cleanNoHp = normalizeOptional(noHp);
        String cleanSpesialisasi = requireNonBlank(spesialisasi, "Spesialisasi tidak boleh kosong.");
        String cleanBio = normalizeOptional(bio);
        boolean tersedia = ketersediaan != null && ketersediaan;

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // cek email unik selain diri sendiri
                if (penggunaDao.emailExistsForUpdate(normalizedEmail, idCoach)) {
                    throw new IllegalArgumentException("Email sudah terdaftar oleh pengguna lain.");
                }
                // update pengguna
                int updated = updatePenggunaTx(conn, idCoach, normalizedEmail, cleanNoHp, null);
                // update coach
                boolean updatedCoach = coachDao.updateProfil(idCoach, cleanSpesialisasi, cleanBio, tersedia);
                if (!updatedCoach) {
                    throw new IllegalStateException("Gagal memperbarui profil coach.");
                }
                conn.commit();
                // ambil data coach lengkap dari DAO
                Optional<PersonalCoachDao.CoachRow> coachOpt = coachDao.findById(idCoach);
                Map<String, Object> res = new HashMap<>();
                res.put("idCoach", idCoach);
                res.put("idPengguna", idCoach); // simplified
                res.put("nama", normalizedEmail != null ? normalizedEmail : cleanNama); // fallback
                // email dari gabungan pengguna + coach query
                res.put("email", normalizedEmail != null ? normalizedEmail : "");
                res.put("spesialisasi", cleanSpesialisasi);
                res.put("bio", cleanBio);
                res.put("ketersediaan", tersedia);
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public Map<String, Object> deleteAdminCoach(int adminId, int idCoach) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // cek referensi sesi bimbingan
                String cekSql = "SELECT COUNT(*) AS cnt FROM sesi_bimbingan WHERE idCoach = ?";
                try (PreparedStatement cekStmt = conn.prepareStatement(cekSql)) {
                    cekStmt.setInt(1, idCoach);
                    try (ResultSet rs = cekStmt.executeQuery()) {
                        if (rs.next() && rs.getInt("cnt") > 0) {
                            rollbackQuietly(conn);
                            throw new IllegalStateException("Coach tidak dapat dihapus karena masih memiliki riwayat sesi bimbingan. Nonaktifkan ketersediaan coach jika tidak ingin menerima jadwal baru.");
                        }
                    }
                }
                // hapus personal_coach dulu lalu pengguna
                int coachDeleted = deleteCoachTx(conn, idCoach);
                int penggunaDeleted = deletePenggunaTx(conn, idCoach);
                if (coachDeleted == 0 || penggunaDeleted == 0) {
                    throw new IllegalStateException("Gagal menghapus coach atau pengguna.");
                }
                conn.commit();
                Map<String, Object> res = new HashMap<>();
                res.put("idCoach", idCoach);
                res.put("deleted", true);
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    // --- Packages ---

    public Map<String, Object> listPackages(int adminId) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement("SELECT idPaket, namaPaket, harga, durasiHari FROM paket_membership ORDER BY harga ASC")) {
            java.util.List<Map<String, Object>> rows = new java.util.ArrayList<>();
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new HashMap<>();
                    row.put("idPaket", rs.getInt("idPaket"));
                    row.put("namaPaket", rs.getString("namaPaket"));
                    row.put("harga", rs.getDouble("harga"));
                    row.put("durasiHari", rs.getInt("durasiHari"));
                    rows.add(row);
                }
            }
            return Map.of("packages", rows);
        }
    }

    public Map<String, Object> createAdminPackage(int adminId, String namaPaket, Double harga, Integer durasiHari) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String cleanNama = requireNonBlank(namaPaket, "Nama paket tidak boleh kosong.");
        if (harga == null || harga <= 0 || harga > 99999999999.99) throw new IllegalArgumentException("Harga harus > 0 dan maksimal 99999999999.99.");
        if (durasiHari == null || durasiHari <= 0) throw new IllegalArgumentException("Durasi hari harus > 0.");

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                String insertSql = "INSERT INTO paket_membership (namaPaket, harga, durasiHari) VALUES (?, ?, ?)";
                try (PreparedStatement stmt = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
                    stmt.setString(1, cleanNama);
                    stmt.setDouble(2, harga);
                    stmt.setInt(3, durasiHari);
                    stmt.executeUpdate();
                    try (ResultSet keys = stmt.getGeneratedKeys()) {
                        if (!keys.next()) throw new SQLException("Gagal mengambil idPaket baru.");
                        int newId = keys.getInt(1);
                        Map<String, Object> res = new HashMap<>();
                        res.put("idPaket", newId);
                        res.put("namaPaket", cleanNama);
                        res.put("harga", harga);
                        res.put("durasiHari", durasiHari);
                        return res;
                    }
                }
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public Map<String, Object> updateAdminPackage(int adminId, int idPaket, String namaPaket, Double harga, Integer durasiHari) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        String cleanNama = requireNonBlank(namaPaket, "Nama paket tidak boleh kosong.");
        if (harga != null && (harga <= 0 || harga > 99999999999.99)) throw new IllegalArgumentException("Harga harus > 0 dan maksimal 99999999999.99.");
        if (durasiHari != null && durasiHari <= 0) throw new IllegalArgumentException("Durasi hari harus > 0.");

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                String updateSql = "UPDATE paket_membership SET namaPaket = ?, harga = ?, durasiHari = ? WHERE idPaket = ?";
                try (PreparedStatement stmt = conn.prepareStatement(updateSql)) {
                    stmt.setString(1, cleanNama);
                    stmt.setDouble(2, harga);
                    stmt.setInt(3, durasiHari);
                    stmt.setInt(4, idPaket);
                    int updated = stmt.executeUpdate();
                    if (updated == 0) {
                        throw new IllegalArgumentException("Paket tidak ditemukan.");
                    }
                }
                conn.commit();
                Map<String, Object> res = new HashMap<>();
                res.put("idPaket", idPaket);
                res.put("namaPaket", cleanNama);
                res.put("harga", harga);
                res.put("durasiHari", durasiHari);
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public Map<String, Object> deleteAdminPackage(int adminId, int idPaket) throws SQLException {
        if (!requireValidAdmin(adminId)) {
            throw new IllegalArgumentException("Admin tidak ditemukan atau tidak valid.");
        }
        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // cek referensi langganan
                String cekSql = "SELECT COUNT(*) AS cnt FROM langganan WHERE idPaket = ?";
                try (PreparedStatement cekStmt = conn.prepareStatement(cekSql)) {
                    cekStmt.setInt(1, idPaket);
                    try (ResultSet rs = cekStmt.executeQuery()) {
                        if (rs.next() && rs.getInt("cnt") > 0) {
                            rollbackQuietly(conn);
                            throw new IllegalStateException("Paket tidak dapat dihapus karena masih memiliki riwayat langganan. Data langganan dan pembayaran member tidak boleh dihapus.");
                        }
                    }
                }
                // hapus paket
                String deleteSql = "DELETE FROM paket_membership WHERE idPaket = ?";
                try (PreparedStatement delStmt = conn.prepareStatement(deleteSql)) {
                    delStmt.setInt(1, idPaket);
                    int deleted = delStmt.executeUpdate();
                    if (deleted == 0) {
                        throw new IllegalArgumentException("Paket tidak ditemukan.");
                    }
                }
                conn.commit();
                Map<String, Object> res = new HashMap<>();
                res.put("idPaket", idPaket);
                res.put("deleted", true);
                return res;
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    // --- Helper methods (reused from pattern in AuthService) ---

    private String requireNonBlank(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email tidak boleh kosong.");
        }
        return email.trim().toLowerCase();
    }

    private void validatePassword(String plainPassword) {
        if (plainPassword == null || plainPassword.length() < 8) {
            throw new IllegalArgumentException("Password minimal 8 karakter.");
        }
    }

    private void validateOptionalPassword(String plainPassword) {
        if (plainPassword != null && !plainPassword.isBlank() && plainPassword.length() < 8) {
            throw new IllegalArgumentException("Password minimal 8 karakter.");
        }
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void ensureEmailAvailable(String normalizedEmail) throws SQLException {
        if (penggunaDao.emailExists(normalizedEmail)) {
            throw new IllegalArgumentException("Email sudah terdaftar.");
        }
    }

    private int insertPenggunaTx(Connection conn, String nama, String email, String passwordHash, Role role, String noHp) throws SQLException {
        String sql = "INSERT INTO pengguna (nama, email, password_hash, no_hp, role) VALUES (?, ?, ?, ?, ?)";
        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, nama);
            stmt.setString(2, email);
            stmt.setString(3, passwordHash);
            stmt.setString(4, noHp);
            stmt.setString(5, role.name());
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idPengguna baru.");
    }

    private int insertMemberTx(Connection conn, int idPengguna, Double beratKg, Double tinggiCm, String jenisKelamin) throws SQLException {
        String sql = "INSERT INTO member (idPengguna, beratKg, tinggiCm, jenisKelamin) VALUES (?, ?, ?, ?)";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPengguna);
            if (beratKg != null) stmt.setDouble(2, beratKg); else stmt.setNull(2, java.sql.Types.DOUBLE);
            if (tinggiCm != null) stmt.setDouble(3, tinggiCm); else stmt.setNull(3, java.sql.Types.DOUBLE);
            stmt.setString(4, jenisKelamin);
            stmt.executeUpdate();
            // ambil idMember yang baru dibuat (tidak ada generated key, ambil dari urutan)
            try (PreparedStatement getId = conn.prepareStatement("SELECT LAST_INSERT_ID()")) {
                try (ResultSet rs = getId.executeQuery()) {
                    if (rs.next()) return rs.getInt(1);
                }
            }
            // fallback: ambil max idMember
            try (PreparedStatement maxId = conn.prepareStatement("SELECT MAX(idMember) FROM member")) {
                try (ResultSet rs = maxId.executeQuery()) {
                    if (rs.next()) return rs.getInt(1);
                }
            }
            throw new SQLException("Gagal mengambil idMember baru.");
        }
    }

    private int insertCoachTx(Connection conn, int idPengguna, String spesialisasi, String bio, boolean ketersediaan) throws SQLException {
        String sql = "INSERT INTO personal_coach (idPengguna, spesialisasi, bio, ketersediaan) VALUES (?, ?, ?, ?)";
        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            if (spesialisasi != null) stmt.setString(2, spesialisasi); else stmt.setNull(2, java.sql.Types.VARCHAR);
            if (bio != null) stmt.setString(3, bio); else stmt.setNull(3, java.sql.Types.VARCHAR);
            stmt.setBoolean(4, ketersediaan);
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idCoach baru.");
    }

    private void rollbackQuietly(Connection conn) {
        try {
            conn.rollback();
        } catch (SQLException ignored) {
        }
    }

    private void resetAutoCommitQuietly(Connection conn) {
        try {
            conn.setAutoCommit(true);
        } catch (SQLException ignored) {
        }
    }

    private int updatePenggunaTx(Connection conn, int idPengguna, String email, String noHp, String password) throws SQLException {
        String sql = "UPDATE pengguna SET email = ?, no_hp = ?";
        if (password != null && !password.isBlank()) {
            sql += ", password_hash = ?";
        }
        sql += " WHERE idPengguna = ?";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, email);
            stmt.setString(2, noHp);
            if (password != null && !password.isBlank()) {
                stmt.setString(3, password);
            }
            stmt.setInt(4, idPengguna);
            stmt.executeUpdate();
        }
        // ambil baris terupdate untuk memastikan sukses
        try (PreparedStatement get = conn.prepareStatement("SELECT 1 FROM pengguna WHERE idPengguna = ?")) {
            get.setInt(1, idPengguna);
            try (ResultSet rs = get.executeQuery()) {
                return rs.next() ? 1 : 0;
            }
        }
    }

    private int updateMemberTx(Connection conn, int idMember, String jenisKelamin, Double beratKg, Double tinggiCm) throws SQLException {
        String sql = "UPDATE member SET jenisKelamin = ?, beratKg = ?, tinggiCm = ? WHERE idMember = ?";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, jenisKelamin);
            if (beratKg != null) stmt.setDouble(2, beratKg); else stmt.setNull(2, java.sql.Types.DOUBLE);
            if (tinggiCm != null) stmt.setDouble(3, tinggiCm); else stmt.setNull(3, java.sql.Types.DOUBLE);
            stmt.setInt(4, idMember);
            stmt.executeUpdate();
        }
        try (PreparedStatement get = conn.prepareStatement("SELECT 1 FROM member WHERE idMember = ?")) {
            get.setInt(1, idMember);
            try (ResultSet rs = get.executeQuery()) {
                return rs.next() ? 1 : 0;
            }
        }
    }

    private int deleteMemberTx(Connection conn, int idMember) throws SQLException {
        String sql = "DELETE FROM member WHERE idMember = ?";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            stmt.executeUpdate();
        }
        try (PreparedStatement get = conn.prepareStatement("SELECT 1 FROM member WHERE idMember = ?")) {
            get.setInt(1, idMember);
            try (ResultSet rs = get.executeQuery()) {
                return rs.next() ? 0 : 1;
            }
        }
    }

    private int deletePenggunaTx(Connection conn, int idPengguna) throws SQLException {
        String sql = "DELETE FROM pengguna WHERE idPengguna = ?";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPengguna);
            stmt.executeUpdate();
        }
        try (PreparedStatement get = conn.prepareStatement("SELECT 1 FROM pengguna WHERE idPengguna = ?")) {
            get.setInt(1, idPengguna);
            try (ResultSet rs = get.executeQuery()) {
                return rs.next() ? 0 : 1;
            }
        }
    }

    private int deleteCoachTx(Connection conn, int idCoach) throws SQLException {
        String sql = "DELETE FROM personal_coach WHERE idCoach = ?";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idCoach);
            stmt.executeUpdate();
        }
        try (PreparedStatement get = conn.prepareStatement("SELECT 1 FROM personal_coach WHERE idCoach = ?")) {
            get.setInt(1, idCoach);
            try (ResultSet rs = get.executeQuery()) {
                return rs.next() ? 0 : 1;
            }
        }
    }

    enum Role { MEMBER, COACH, ADMIN }
}
