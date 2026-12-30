package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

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
        int idMember,
        double beratKg,
        double tinggiCm,
        double nilaiBmi,
        String kategori
    ) throws SQLException {
        try (Connection conn = DatabaseConfig.getConnection()) {
            return insertBmiRecord(conn, idMember, beratKg, tinggiCm, nilaiBmi, kategori);
        }
    }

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

    public Optional<BmiRecordRow> findLatestByMember(int idMember) throws SQLException {
        String sql = """
            SELECT idBmi, idMember, beratKg, tinggiCm, nilaiBmi, kategori, tanggalHitung
            FROM bmi_record
            WHERE idMember = ?
            ORDER BY tanggalHitung DESC, idBmi DESC
            LIMIT 1
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    Timestamp ts = rs.getTimestamp("tanggalHitung");
                    return Optional.of(new BmiRecordRow(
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
        return Optional.empty();
    }

    public boolean existsByMeasurements(
        Connection conn,
        int idMember,
        double beratKg,
        double tinggiCm
    ) throws SQLException {
        String sql = """
            SELECT 1
            FROM bmi_record
            WHERE idMember = ? AND beratKg = ? AND tinggiCm = ?
            LIMIT 1
            """;
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            stmt.setBigDecimal(2, toDecimalScale2(beratKg));
            stmt.setBigDecimal(3, toDecimalScale2(tinggiCm));
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next();
            }
        }
    }

    public static boolean isSameMeasurement(double a, double b) {
        return toDecimalScale2(a).compareTo(toDecimalScale2(b)) == 0;
    }

    private static BigDecimal toDecimalScale2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }

    public boolean deleteByIdAndMember(int idBmi, int idMember) throws SQLException {
        String sql = "DELETE FROM bmi_record WHERE idBmi = ? AND idMember = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idBmi);
            stmt.setInt(2, idMember);
            return stmt.executeUpdate() > 0;
        }
    }
}