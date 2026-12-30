package com.gymyam.service;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.dao.AdminDao;
import com.gymyam.dao.MemberDao;
import com.gymyam.dao.PenggunaDao;
import com.gymyam.dao.PersonalCoachDao;
import com.gymyam.enums.Role;
import com.gymyam.security.PasswordHasher;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.util.Optional;

public class AuthService {

    public record AuthResult(
        int idPengguna,
        Integer idProfil,
        String nama,
        String email,
        Role role,
        String noHp
    ) {}

    private final PenggunaDao penggunaDao;
    private final MemberDao memberDao;
    private final PersonalCoachDao coachDao;
    private final AdminDao adminDao;

    public AuthService() {
        this(new PenggunaDao(), new MemberDao(), new PersonalCoachDao(), new AdminDao());
    }

    public AuthService(
        PenggunaDao penggunaDao,
        MemberDao memberDao,
        PersonalCoachDao coachDao,
        AdminDao adminDao
    ) {
        this.penggunaDao = penggunaDao;
        this.memberDao = memberDao;
        this.coachDao = coachDao;
        this.adminDao = adminDao;
    }

    public AuthResult registerMember(
        String nama,
        String email,
        String plainPassword,
        String noHp,
        String jenisKelamin,
        Double beratKg,
        Double tinggiCm
    ) throws SQLException {
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        validatePassword(plainPassword);
        ensureEmailAvailable(normalizedEmail);

        String cleanNoHp = normalizeOptional(noHp);
        String cleanGender = normalizeOptional(jenisKelamin);
        String passwordHash = PasswordHasher.hash(plainPassword);

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idPengguna = insertPenggunaTx(conn, cleanNama, normalizedEmail, passwordHash, Role.MEMBER, cleanNoHp);
                int idMember = insertMemberTx(conn, idPengguna, beratKg, tinggiCm, cleanGender);
                conn.commit();

                return new AuthResult(idPengguna, idMember, cleanNama, normalizedEmail, Role.MEMBER, cleanNoHp);
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public AuthResult registerCoach(
        String nama,
        String email,
        String plainPassword,
        String noHp,
        String spesialisasi,
        String bio,
        boolean ketersediaan
    ) throws SQLException {
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        validatePassword(plainPassword);
        ensureEmailAvailable(normalizedEmail);

        String cleanNoHp = normalizeOptional(noHp);
        String cleanSpesialisasi = requireNonBlank(spesialisasi, "Spesialisasi tidak boleh kosong.");
        String cleanBio = normalizeOptional(bio);
        String passwordHash = PasswordHasher.hash(plainPassword);

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idPengguna = insertPenggunaTx(conn, cleanNama, normalizedEmail, passwordHash, Role.COACH, cleanNoHp);
                int idCoach = insertCoachTx(conn, idPengguna, cleanSpesialisasi, cleanBio, ketersediaan);
                conn.commit();

                return new AuthResult(idPengguna, idCoach, cleanNama, normalizedEmail, Role.COACH, cleanNoHp);
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public AuthResult registerAdmin(
        String nama,
        String email,
        String plainPassword,
        String noHp
    ) throws SQLException {
        String cleanNama = requireNonBlank(nama, "Nama tidak boleh kosong.");
        String normalizedEmail = normalizeEmail(email);
        validatePassword(plainPassword);
        ensureEmailAvailable(normalizedEmail);

        String cleanNoHp = normalizeOptional(noHp);
        String passwordHash = PasswordHasher.hash(plainPassword);

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idPengguna = insertPenggunaTx(conn, cleanNama, normalizedEmail, passwordHash, Role.ADMIN, cleanNoHp);
                int idAdmin = insertAdminTx(conn, idPengguna);
                conn.commit();

                return new AuthResult(idPengguna, idAdmin, cleanNama, normalizedEmail, Role.ADMIN, cleanNoHp);
            } catch (SQLException e) {
                rollbackQuietly(conn);
                throw e;
            } finally {
                resetAutoCommitQuietly(conn);
            }
        }
    }

    public AuthResult login(String email, String plainPassword) throws SQLException {
        String normalizedEmail = normalizeEmail(email);
        if (plainPassword == null || plainPassword.isEmpty()) {
            throw new IllegalArgumentException("Email atau password salah.");
        }

        Optional<PenggunaDao.AuthUser> userOpt = penggunaDao.findByEmail(normalizedEmail);
        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Email atau password salah.");
        }

        PenggunaDao.AuthUser user = userOpt.get();
        if (!PasswordHasher.verify(plainPassword, user.passwordHash())) {
            throw new IllegalArgumentException("Email atau password salah.");
        }

        Integer idProfil = resolveProfileId(user.idPengguna(), user.role());
        return new AuthResult(
            user.idPengguna(),
            idProfil,
            user.nama(),
            user.email(),
            user.role(),
            user.noHp()
        );
    }

    private Integer resolveProfileId(int idPengguna, Role role) throws SQLException {
        return switch (role) {
            case MEMBER -> memberDao.findByIdPengguna(idPengguna)
                .map(MemberDao.MemberRow::idMember)
                .orElse(null);
            case COACH -> coachDao.findAll().stream()
                .filter(c -> c.idPengguna() == idPengguna)
                .map(PersonalCoachDao.CoachRow::idCoach)
                .findFirst()
                .orElse(null);
            case ADMIN -> adminDao.findByIdPengguna(idPengguna)
                .map(AdminDao.AdminRow::idAdmin)
                .orElse(null);
        };
    }

    private int insertPenggunaTx(
        Connection conn,
        String nama,
        String email,
        String passwordHash,
        Role role,
        String noHp
    ) throws SQLException {
        String sql = """
            INSERT INTO pengguna (nama, email, password_hash, role, no_hp)
            VALUES (?, ?, ?, ?, ?)
            """;

        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, nama);
            stmt.setString(2, email);
            stmt.setString(3, passwordHash);
            stmt.setString(4, role.name());
            if (noHp != null) stmt.setString(5, noHp); else stmt.setNull(5, Types.VARCHAR);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        throw new SQLException("Gagal mengambil idPengguna baru.");
    }

    private int insertMemberTx(
        Connection conn,
        int idPengguna,
        Double beratKg,
        Double tinggiCm,
        String jenisKelamin
    ) throws SQLException {
        String sql = """
            INSERT INTO member (idPengguna, beratKg, tinggiCm, jenisKelamin)
            VALUES (?, ?, ?, ?)
            """;

        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            if (beratKg != null) stmt.setDouble(2, beratKg); else stmt.setNull(2, Types.DECIMAL);
            if (tinggiCm != null) stmt.setDouble(3, tinggiCm); else stmt.setNull(3, Types.DECIMAL);
            if (jenisKelamin != null) stmt.setString(4, jenisKelamin); else stmt.setNull(4, Types.VARCHAR);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        throw new SQLException("Gagal mengambil idMember baru.");
    }

    private int insertCoachTx(
        Connection conn,
        int idPengguna,
        String spesialisasi,
        String bio,
        boolean ketersediaan
    ) throws SQLException {
        String sql = """
            INSERT INTO personal_coach (idPengguna, spesialisasi, bio, ketersediaan)
            VALUES (?, ?, ?, ?)
            """;

        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            if (spesialisasi != null) stmt.setString(2, spesialisasi); else stmt.setNull(2, Types.VARCHAR);
            if (bio != null) stmt.setString(3, bio); else stmt.setNull(3, Types.VARCHAR);
            stmt.setBoolean(4, ketersediaan);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        throw new SQLException("Gagal mengambil idCoach baru.");
    }

    private int insertAdminTx(Connection conn, int idPengguna) throws SQLException {
        String sql = "INSERT INTO admin (idPengguna) VALUES (?)";
        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idAdmin yang baru dibuat.");
    }

    private void ensureEmailAvailable(String normalizedEmail) throws SQLException {
        if (penggunaDao.emailExists(normalizedEmail)) {
            throw new IllegalArgumentException("Email sudah terdaftar.");
        }
    }

    private void validatePassword(String plainPassword) {
        if (plainPassword == null || plainPassword.length() < 8) {
            throw new IllegalArgumentException("Password minimal 8 karakter.");
        }
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email tidak boleh kosong.");
        }
        return email.trim().toLowerCase();
    }

    private String requireNonBlank(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void rollbackQuietly(Connection conn) {
        try {
            conn.rollback();
        } catch (SQLException ignored) {
            // Biarkan SQLException utama tetap terlempar.
        }
    }

    private void resetAutoCommitQuietly(Connection conn) {
        try {
            conn.setAutoCommit(true);
        } catch (SQLException ignored) {
            // Abaikan jika koneksi sudah tertutup.
        }
    }
}