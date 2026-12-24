package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Optional;

public class AdminDao {

    public record AdminRow(int idAdmin, int idPengguna) {}

    public int insertAdmin(int idPengguna) throws SQLException {
        String sql = "INSERT INTO admin (idPengguna) VALUES (?)";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idAdmin yang baru dibuat.");
    }

    public Optional<AdminRow> findByIdPengguna(int idPengguna) throws SQLException {
        String sql = "SELECT idAdmin, idPengguna FROM admin WHERE idPengguna = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPengguna);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(new AdminRow(rs.getInt("idAdmin"), rs.getInt("idPengguna")));
            }
        }
    }
}