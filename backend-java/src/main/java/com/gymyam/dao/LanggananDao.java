package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.enums.StatusLangganan;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class LanggananDao {

    public record LanggananRow(
        int idLangganan,
        int idMember,
        int idPaket,
        LocalDate tanggalMulai,
        LocalDate tanggalSelesai,
        StatusLangganan statusLangganan
    ) {}

    public int insertLangganan(
        int idMember,
        int idPaket,
        LocalDate tanggalMulai,
        LocalDate tanggalSelesai,
        StatusLangganan statusLangganan
    ) throws SQLException {
        String sql = """
            INSERT INTO langganan (idMember, idPaket, tanggalMulai, tanggalSelesai, statusLangganan)
            VALUES (?, ?, ?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idMember);
            stmt.setInt(2, idPaket);

            if (tanggalMulai != null) {
                stmt.setDate(3, Date.valueOf(tanggalMulai));
            } else {
                stmt.setNull(3, Types.DATE);
            }

            if (tanggalSelesai != null) {
                stmt.setDate(4, Date.valueOf(tanggalSelesai));
            } else {
                stmt.setNull(4, Types.DATE);
            }

            stmt.setString(5, statusLangganan.name());
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        throw new SQLException("Gagal mengambil idLangganan yang baru dibuat.");
    }

    public Optional<LanggananRow> findAktifByMember(int idMember) throws SQLException {
        String sql = """
            SELECT idLangganan, idMember, idPaket, tanggalMulai, tanggalSelesai, statusLangganan
            FROM langganan
            WHERE idMember = ?
              AND statusLangganan = 'ACTIVE'
              AND (tanggalSelesai IS NULL OR tanggalSelesai >= CURDATE())
            ORDER BY idLangganan DESC
            LIMIT 1
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    return Optional.empty();
                }
                return Optional.of(mapRow(rs));
            }
        }
    }

    public List<LanggananRow> findByMember(int idMember) throws SQLException {
        String sql = """
            SELECT idLangganan, idMember, idPaket, tanggalMulai, tanggalSelesai, statusLangganan
            FROM langganan
            WHERE idMember = ?
            ORDER BY idLangganan DESC
            """;

        List<LanggananRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    hasil.add(mapRow(rs));
                }
            }
        }
        return hasil;
    }

    public boolean aktifkanLangganan(int idLangganan, LocalDate tanggalMulai, LocalDate tanggalSelesai) throws SQLException {
        String sql = """
            UPDATE langganan
            SET tanggalMulai = ?, tanggalSelesai = ?, statusLangganan = 'ACTIVE'
            WHERE idLangganan = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setDate(1, Date.valueOf(tanggalMulai));
            stmt.setDate(2, Date.valueOf(tanggalSelesai));
            stmt.setInt(3, idLangganan);
            return stmt.executeUpdate() > 0;
        }
    }

    public boolean updateStatus(int idLangganan, StatusLangganan statusLangganan) throws SQLException {
        String sql = "UPDATE langganan SET statusLangganan = ? WHERE idLangganan = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, statusLangganan.name());
            stmt.setInt(2, idLangganan);
            return stmt.executeUpdate() > 0;
        }
    }

    private LanggananRow mapRow(ResultSet rs) throws SQLException {
        Date mulai = rs.getDate("tanggalMulai");
        Date selesai = rs.getDate("tanggalSelesai");
        String rawStatus = rs.getString("statusLangganan");

        return new LanggananRow(
            rs.getInt("idLangganan"),
            rs.getInt("idMember"),
            rs.getInt("idPaket"),
            mulai == null ? null : mulai.toLocalDate(),
            selesai == null ? null : selesai.toLocalDate(),
            rawStatus == null ? null : StatusLangganan.valueOf(rawStatus.trim().toUpperCase())
        );
    }
}