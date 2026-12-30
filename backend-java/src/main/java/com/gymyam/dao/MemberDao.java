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
    public record AdminMemberRow(
        int idMember,
        int idPengguna,
        String nama,
        String email,
        String noHp,
        String jenisKelamin,
        Double beratKg,
        Double tinggiCm,
        Integer idPaket,
        String namaPaket,
        String statusLangganan
    ) {}

    private static final String SELECT_ADMIN_MEMBERS = """
        SELECT m.idMember,
               m.idPengguna,
               p.nama,
               p.email,
               p.no_hp AS noHp,
               m.jenisKelamin,
               m.beratKg,
               m.tinggiCm,
               l.idPaket,
               pm.namaPaket,
               COALESCE(l.statusLangganan, 'PENDING') AS statusLangganan
        FROM member m
        JOIN pengguna p ON p.idPengguna = m.idPengguna
        LEFT JOIN langganan l ON l.idLangganan = (
            SELECT l2.idLangganan
            FROM langganan l2
            WHERE l2.idMember = m.idMember
            ORDER BY l2.idLangganan DESC
            LIMIT 1
        )
        LEFT JOIN paket_membership pm ON pm.idPaket = l.idPaket
        """;

    public java.util.List<AdminMemberRow> findAllAdminMembers() throws SQLException {
        String sql = SELECT_ADMIN_MEMBERS + " ORDER BY m.idMember DESC";
        java.util.List<AdminMemberRow> list = new java.util.ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                list.add(mapAdminRow(rs));
            }
        }
        return list;
    }

    public Optional<AdminMemberRow> findAdminMemberById(int idMember) throws SQLException {
        String sql = SELECT_ADMIN_MEMBERS + " WHERE m.idMember = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(mapAdminRow(rs));
            }
        }
    }

    public boolean updateMember(int idMember, Double beratKg, Double tinggiCm, String jenisKelamin) throws SQLException {
        String sql = """
            UPDATE member
            SET beratKg = ?, tinggiCm = ?, jenisKelamin = ?
            WHERE idMember = ?
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (beratKg != null) stmt.setDouble(1, beratKg); else stmt.setNull(1, Types.DECIMAL);
            if (tinggiCm != null) stmt.setDouble(2, tinggiCm); else stmt.setNull(2, Types.DECIMAL);
            stmt.setString(3, jenisKelamin);
            stmt.setInt(4, idMember);
            return stmt.executeUpdate() > 0;
        }
    }

    public boolean deleteMember(int idMember) throws SQLException {
        String sql = "DELETE FROM member WHERE idMember = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            return stmt.executeUpdate() > 0;
        }
    }

    public void upsertLanggananPaket(int idMember, Integer idPaket, String statusLangganan) throws SQLException {
        if (idPaket == null && (statusLangganan == null || statusLangganan.isBlank())) return;
        String status = (statusLangganan == null || statusLangganan.isBlank())
            ? "PENDING"
            : statusLangganan.trim().toUpperCase();

        try (Connection conn = DatabaseConfig.getConnection()) {
            Integer existingId = null;
            Integer existingPaketId = null;
            String selectSql = "SELECT idLangganan, idPaket FROM langganan WHERE idMember = ? ORDER BY idLangganan DESC LIMIT 1";
            try (PreparedStatement stmt = conn.prepareStatement(selectSql)) {
                stmt.setInt(1, idMember);
                try (ResultSet rs = stmt.executeQuery()) {
                    if (rs.next()) {
                        existingId = rs.getInt("idLangganan");
                        int pkg = rs.getInt("idPaket");
                        existingPaketId = rs.wasNull() ? null : pkg;
                    }
                }
            }

            Integer finalPaketId = idPaket != null ? idPaket : existingPaketId;
            if (finalPaketId == null) return;

            if (existingId != null) {
                String updateSql = "UPDATE langganan SET idPaket = ?, statusLangganan = ? WHERE idLangganan = ?";
                try (PreparedStatement stmt = conn.prepareStatement(updateSql)) {
                    stmt.setInt(1, finalPaketId);
                    stmt.setString(2, status);
                    stmt.setInt(3, existingId);
                    stmt.executeUpdate();
                }
            } else {
                String insertSql = """
                    INSERT INTO langganan (idMember, idPaket, tanggalMulai, tanggalSelesai, statusLangganan)
                    VALUES (?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), ?)
                    """;
                try (PreparedStatement stmt = conn.prepareStatement(insertSql)) {
                    stmt.setInt(1, idMember);
                    stmt.setInt(2, finalPaketId);
                    stmt.setString(3, status);
                    stmt.executeUpdate();
                }
            }
        }
    }

    private AdminMemberRow mapAdminRow(ResultSet rs) throws SQLException {
        double berat = rs.getDouble("beratKg");
        Double beratObj = rs.wasNull() ? null : berat;

        double tinggi = rs.getDouble("tinggiCm");
        Double tinggiObj = rs.wasNull() ? null : tinggi;

        int pkg = rs.getInt("idPaket");
        Integer pkgObj = rs.wasNull() ? null : pkg;

        return new AdminMemberRow(
            rs.getInt("idMember"),
            rs.getInt("idPengguna"),
            rs.getString("nama"),
            rs.getString("email"),
            rs.getString("noHp"),
            rs.getString("jenisKelamin"),
            beratObj,
            tinggiObj,
            pkgObj,
            rs.getString("namaPaket"),
            rs.getString("statusLangganan")
        );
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