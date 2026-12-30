package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.enums.Role;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Optional;

public class PenggunaDao {

    public record AuthUser(
        int idPengguna,
        String nama,
        String email,
        String passwordHash,
        Role role,
        String noHp
    ) {}

    public Optional<AuthUser> findByEmail(String email) throws SQLException {
        String sql = """
            SELECT idPengguna, nama, email, password_hash, role, no_hp
            FROM pengguna
            WHERE email = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, email.trim());

            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    return Optional.empty();
                }

                String rawRole = rs.getString("role");
                Role role = rawRole == null ? null : Role.valueOf(rawRole.trim().toUpperCase());

                AuthUser user = new AuthUser(
                    rs.getInt("idPengguna"),
                    rs.getString("nama"),
                    rs.getString("email"),
                    rs.getString("password_hash"),
                    role,
                    rs.getString("no_hp")
                );
                return Optional.of(user);
            }
        }
    }

    public boolean emailExists(String email) throws SQLException {
        String sql = "SELECT 1 FROM pengguna WHERE email = ? LIMIT 1";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, email.trim());
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next();
            }
        }
    }

    public boolean emailExistsForUpdate(String email, int idPengguna) throws SQLException {
        String sql = "SELECT 1 FROM pengguna WHERE email = ? AND idPengguna != ? LIMIT 1";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, email.trim());
            stmt.setInt(2, idPengguna);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next();
            }
        }
    }

    public int insertPengguna(String nama, String email, String passwordHash, Role role, String noHp) throws SQLException {
        String sql = """
            INSERT INTO pengguna (nama, email, password_hash, role, no_hp)
            VALUES (?, ?, ?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, nama);
            stmt.setString(2, email.trim());
            stmt.setString(3, passwordHash);
            stmt.setString(4, role.name());
            stmt.setString(5, noHp);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        throw new SQLException("Gagal mengambil idPengguna yang baru dibuat.");
    }
}