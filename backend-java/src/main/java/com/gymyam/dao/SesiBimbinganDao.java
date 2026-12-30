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
import java.util.Optional;

public class SesiBimbinganDao {

    public record SesiRow(
        int idSesi,
        int idMember,
        int idCoach,
        LocalDateTime tanggalSesi,
        String catatanBimbingan,
        String statusSesi,
        String catatanAwal,
        String namaCoach
    ) {}

    public record MemberBimbinganRow(
        int idMember,
        int idPengguna,
        String nama,
        String email,
        String noHp,
        String jenisKelamin,
        Double beratKg,
        Double tinggiCm,
        int totalSesi,
        LocalDateTime sesiTerakhir,
        int sesiAktif,
        LocalDateTime jadwalTerdekat
    ) {}

    private static final String SELECT_SESI_BASE = """
        SELECT s.idSesi, s.idMember, s.idCoach, s.tanggalSesi,
               s.catatanBimbingan, s.statusSesi, s.catatanAwal,
               COALESCE(p.nama, CONCAT('Coach #', s.idCoach)) AS namaCoach
        FROM sesi_bimbingan s
        LEFT JOIN personal_coach c ON c.idCoach = s.idCoach
        LEFT JOIN pengguna p ON p.idPengguna = c.idPengguna
        """;

    public int insertSesi(int idMember, int idCoach, LocalDateTime tanggalSesi, String catatanAwal) throws SQLException {
        String sql = """
            INSERT INTO sesi_bimbingan (idMember, idCoach, tanggalSesi, catatanBimbingan, statusSesi, catatanAwal)
            VALUES (?, ?, ?, NULL, 'SCHEDULED', ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idMember);
            stmt.setInt(2, idCoach);
            stmt.setTimestamp(3, Timestamp.valueOf(tanggalSesi));
            stmt.setString(4, catatanAwal);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idSesi yang baru dibuat.");
    }

    public List<SesiRow> findByMember(int idMember) throws SQLException {
        String sql = SELECT_SESI_BASE + "WHERE s.idMember = ? ORDER BY s.tanggalSesi DESC, s.idSesi DESC";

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

    public List<SesiRow> findByCoach(int idCoach) throws SQLException {
        String sql = SELECT_SESI_BASE + "WHERE s.idCoach = ? ORDER BY s.tanggalSesi ASC, s.idSesi ASC";

        List<SesiRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idCoach);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) hasil.add(mapRow(rs));
            }
        }
        return hasil;
    }

    public List<SesiRow> findByMemberAndCoach(int idMember, int idCoach) throws SQLException {
        String sql = SELECT_SESI_BASE + "WHERE s.idMember = ? AND s.idCoach = ? ORDER BY s.tanggalSesi DESC, s.idSesi DESC";

        List<SesiRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            stmt.setInt(2, idCoach);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) hasil.add(mapRow(rs));
            }
        }
        return hasil;
    }

    public Optional<SesiRow> findById(int idSesi) throws SQLException {
        String sql = SELECT_SESI_BASE + "WHERE s.idSesi = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idSesi);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) return Optional.of(mapRow(rs));
            }
        }
        return Optional.empty();
    }

    public List<MemberBimbinganRow> findMembersByCoach(int idCoach) throws SQLException {
        String sql = """
            SELECT
                m.idMember,
                m.idPengguna,
                COALESCE(p.nama, CONCAT('Member #', m.idMember)) AS nama,
                COALESCE(p.email, '') AS email,
                COALESCE(p.no_hp, '') AS no_hp,
                m.jenisKelamin,
                m.beratKg,
                m.tinggiCm,
                COUNT(CASE WHEN s.statusSesi <> 'CANCELLED' THEN 1 END) AS totalSesi,
                MAX(CASE WHEN s.statusSesi <> 'CANCELLED' THEN s.tanggalSesi END) AS sesiTerakhir,
                COUNT(CASE WHEN s.statusSesi = 'SCHEDULED' THEN 1 END) AS sesiAktif,
                COALESCE(
                    MIN(CASE WHEN s.statusSesi = 'SCHEDULED' AND s.tanggalSesi >= NOW() THEN s.tanggalSesi END),
                    MAX(CASE WHEN s.statusSesi = 'SCHEDULED' AND s.tanggalSesi < NOW() THEN s.tanggalSesi END)
                ) AS jadwalTerdekat
            FROM sesi_bimbingan s
            JOIN member m ON m.idMember = s.idMember
            LEFT JOIN pengguna p ON p.idPengguna = m.idPengguna
            WHERE s.idCoach = ?
            GROUP BY m.idMember, m.idPengguna, p.nama, p.email, p.no_hp, m.jenisKelamin, m.beratKg, m.tinggiCm
            ORDER BY nama ASC
            """;

        List<MemberBimbinganRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idCoach);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Timestamp ts = rs.getTimestamp("sesiTerakhir");
                    Timestamp jadwalTerdekat = rs.getTimestamp("jadwalTerdekat");
                    hasil.add(new MemberBimbinganRow(
                        rs.getInt("idMember"),
                        rs.getInt("idPengguna"),
                        rs.getString("nama"),
                        rs.getString("email"),
                        rs.getString("no_hp"),
                        rs.getString("jenisKelamin"),
                        rs.getObject("beratKg", Double.class),
                        rs.getObject("tinggiCm", Double.class),
                        rs.getInt("totalSesi"),
                        ts == null ? null : ts.toLocalDateTime(),
                        rs.getInt("sesiAktif"),
                        jadwalTerdekat == null ? null : jadwalTerdekat.toLocalDateTime()
                    ));
                }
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

    public boolean updateProgress(int idSesi, String catatanBimbingan, String statusSesi) throws SQLException {
        String sql = "UPDATE sesi_bimbingan SET catatanBimbingan = ?, statusSesi = ? WHERE idSesi = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, catatanBimbingan);
            stmt.setString(2, statusSesi);
            stmt.setInt(3, idSesi);
            return stmt.executeUpdate() > 0;
        }
    }

    public boolean updateStatus(int idSesi, String statusSesi) throws SQLException {
        String sql = "UPDATE sesi_bimbingan SET statusSesi = ? WHERE idSesi = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, statusSesi);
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
            rs.getString("catatanBimbingan"),
            rs.getString("statusSesi"),
            rs.getString("catatanAwal"),
            rs.getString("namaCoach")
        );
    }
}
