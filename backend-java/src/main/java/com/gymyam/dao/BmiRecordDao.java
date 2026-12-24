package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class BmiRecordDao {

    public record BmiRecordRow(
        int idBmi,
        int idMember,
        double beratKg,
        double tinggiCm,
        double nilaiBmi,
        String kategori,
        LocalDateTime tanggalHitung
    ) {}

    public int insertBmiRecord(
        Connection conn,
        int idMember,
        double beratKg,
        double tinggiCm,
        double nilaiBmi,
        String kategori
    ) throws SQLException {
        String sql = """
            INSERT INTO bmi_record (idMember, beratKg, tinggiCm, nilaiBmi, kategori)
            VALUES (?, ?, ?, ?, ?)
            """;
        try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idMember);
            stmt.setDouble(2, beratKg);
            stmt.setDouble(3, tinggiCm);
            stmt.setDouble(4, nilaiBmi);
            stmt.setString(5, kategori);
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idBmi yang baru dibuat.");
    }

    public List<BmiRecordRow> findByMember(int idMember) throws SQLException {
        String sql = """
            SELECT idBmi, idMember, beratKg, tinggiCm, nilaiBmi, kategori, tanggalHitung
            FROM bmi_record
            WHERE idMember = ?
            ORDER BY tanggalHitung DESC, idBmi DESC
            """;

        List<BmiRecordRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Timestamp ts = rs.getTimestamp("tanggalHitung");
                    hasil.add(new BmiRecordRow(
                        rs.getInt("idBmi"),
                        rs.getInt("idMember"),
                        rs.getDouble("beratKg"),
                        rs.getDouble("tinggiCm"),
                        rs.getDouble("nilaiBmi"),
                        rs.getString("kategori"),
                        ts == null ? null : ts.toLocalDateTime()
                    ));
                }
            }
        }
        return hasil;
    }
}