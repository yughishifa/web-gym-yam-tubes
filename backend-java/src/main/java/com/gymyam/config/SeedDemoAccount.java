package com.gymyam.config;

import com.gymyam.security.PasswordHasher;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public final class SeedDemoAccount {

    private static final String NAME = "Admin Demo Gym YAM";
    private static final String EMAIL = "admin@gymyam.local";
    private static final String PASSWORD = "GymYam123!";
    private static final String PHONE = "081234567890";

    private SeedDemoAccount() {}

    public static void main(String[] args) throws SQLException {
        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Integer existingUserId = findExistingAdmin(conn);
                if (existingUserId != null) {
                    conn.rollback();
                    System.out.println("Akun demo admin sudah tersedia; tidak ada data yang diubah.");
                    return;
                }

                int userId = insertUser(conn);
                insertAdminProfile(conn, userId);
                conn.commit();
                System.out.println("Akun demo admin berhasil dibuat.");
                System.out.println("Email: " + EMAIL);
                System.out.println("Password: " + PASSWORD);
            } catch (SQLException | RuntimeException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    private static Integer findExistingAdmin(Connection conn) throws SQLException {
        String sql = """
            SELECT p.idPengguna, p.role, a.idAdmin
            FROM pengguna p
            LEFT JOIN admin a ON a.idPengguna = p.idPengguna
            WHERE p.email = ?
            """;

        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, EMAIL);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return null;
                if (!"ADMIN".equalsIgnoreCase(rs.getString("role")) || rs.getObject("idAdmin") == null) {
                    throw new IllegalStateException(
                        "Email akun demo sudah dipakai akun non-admin; seeder tidak mengubah akun tersebut."
                    );
                }
                return rs.getInt("idPengguna");
            }
        }
    }

    private static int insertUser(Connection conn) throws SQLException {
        String sql = """
            INSERT INTO pengguna (nama, email, password_hash, role, no_hp)
            VALUES (?, ?, ?, 'ADMIN', ?)
            """;

        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, NAME);
            stmt.setString(2, EMAIL);
            stmt.setString(3, PasswordHasher.hash(PASSWORD));
            stmt.setString(4, PHONE);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil id akun admin demo.");
    }

    private static void insertAdminProfile(Connection conn, int userId) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
            "INSERT INTO admin (idPengguna) VALUES (?)"
        )) {
            stmt.setInt(1, userId);
            stmt.executeUpdate();
        }
    }
}
