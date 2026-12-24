package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.util.Optional;

public class MemberDao {

    public record MemberRow(
        int idMember,
        int idPengguna,
        Double beratKg,
        Double tinggiCm,
        String jenisKelamin
    ) {}

    public int insertMember(int idPengguna, Double beratKg, Double tinggiCm, String jenisKelamin) throws SQLException {
        String sql = """
            INSERT INTO member (idPengguna, beratKg, tinggiCm, jenisKelamin)
            VALUES (?, ?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            if (beratKg != null) stmt.setDouble(2, beratKg); else stmt.setNull(2, Types.DECIMAL);
            if (tinggiCm != null) stmt.setDouble(3, tinggiCm); else stmt.setNull(3, Types.DECIMAL);
            stmt.setString(4, jenisKelamin);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idMember yang baru dibuat.");
    }

    public Optional<MemberRow> findByIdPengguna(int idPengguna) throws SQLException {
        String sql = """
            SELECT idMember, idPengguna, beratKg, tinggiCm, jenisKelamin
            FROM member
            WHERE idPengguna = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPengguna);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(mapRow(rs));
            }
        }
    }

    public boolean updateFisik(Connection conn, int idMember, Double beratKg, Double tinggiCm) throws SQLException {
        String sql = "UPDATE member SET beratKg = ?, tinggiCm = ? WHERE idMember = ?";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (beratKg != null) stmt.setDouble(1, beratKg); else stmt.setNull(1, Types.DECIMAL);
            if (tinggiCm != null) stmt.setDouble(2, tinggiCm); else stmt.setNull(2, Types.DECIMAL);
            stmt.setInt(3, idMember);
            return stmt.executeUpdate() > 0;
        }
    }

    private MemberRow mapRow(ResultSet rs) throws SQLException {
        double berat = rs.getDouble("beratKg");
        Double beratObj = rs.wasNull() ? null : berat;

        double tinggi = rs.getDouble("tinggiCm");
        Double tinggiObj = rs.wasNull() ? null : tinggi;

        return new MemberRow(
            rs.getInt("idMember"),
            rs.getInt("idPengguna"),
            beratObj,
            tinggiObj,
            rs.getString("jenisKelamin")
        );
    }
}