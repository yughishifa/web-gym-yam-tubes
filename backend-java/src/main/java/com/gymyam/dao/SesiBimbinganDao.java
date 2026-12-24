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

public class SesiBimbinganDao {

    public record SesiRow(
        int idSesi,
        int idMember,
        int idCoach,
        LocalDateTime tanggalSesi,
        String catatanBimbingan
    ) {}

    public int insertSesi(int idMember, int idCoach, LocalDateTime tanggalSesi, String catatanBimbingan) throws SQLException {
        String sql = """
            INSERT INTO sesi_bimbingan (idMember, idCoach, tanggalSesi, catatanBimbingan)
            VALUES (?, ?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idMember);
            stmt.setInt(2, idCoach);
            stmt.setTimestamp(3, Timestamp.valueOf(tanggalSesi));
            stmt.setString(4, catatanBimbingan);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idSesi yang baru dibuat.");
    }

    public List<SesiRow> findByMember(int idMember) throws SQLException {
        String sql = """
            SELECT idSesi, idMember, idCoach, tanggalSesi, catatanBimbingan
            FROM sesi_bimbingan
            WHERE idMember = ?
            ORDER BY tanggalSesi DESC
            """;

        List<SesiRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) hasil.add(mapRow(rs));
            }
        }
        return hasil;
    }

    public boolean updateCatatan(int idSesi, String catatanBimbingan) throws SQLException {
        String sql = "UPDATE sesi_bimbingan SET catatanBimbingan = ? WHERE idSesi = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, catatanBimbingan);
            stmt.setInt(2, idSesi);
            return stmt.executeUpdate() > 0;
        }
    }

    private SesiRow mapRow(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("tanggalSesi");
        return new SesiRow(
            rs.getInt("idSesi"),
            rs.getInt("idMember"),
            rs.getInt("idCoach"),
            ts == null ? null : ts.toLocalDateTime(),
            rs.getString("catatanBimbingan")
        );
    }
}