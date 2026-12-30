package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class PersonalCoachDao {

    public record CoachRow(
        int idCoach,
        int idPengguna,
        String spesialisasi,
        String bio,
        boolean ketersediaan,
        String nama
    ) {}

    private static final String SELECT_WITH_NAMA = """
        SELECT c.idCoach, c.idPengguna, c.spesialisasi, c.bio, c.ketersediaan,
               COALESCE(p.nama, CONCAT('Coach #', c.idCoach)) AS nama
        FROM personal_coach c
        LEFT JOIN pengguna p ON p.idPengguna = c.idPengguna
        """;

    public Optional<CoachRow> findById(int idCoach) throws SQLException {
        String sql = SELECT_WITH_NAMA + "WHERE c.idCoach = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idCoach);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public List<CoachRow> findAll() throws SQLException {
        String sql = SELECT_WITH_NAMA + "ORDER BY c.idCoach ASC";
        List<CoachRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                hasil.add(mapRow(rs));
            }
        }
        return hasil;
    }

    private static final String SELECT_COACH_FROM_SESI = """
        SELECT c.idCoach, c.idPengguna, c.spesialisasi, c.bio, c.ketersediaan,
               COALESCE(p.nama, CONCAT('Coach #', c.idCoach)) AS nama
        FROM sesi_bimbingan s
        JOIN personal_coach c ON c.idCoach = s.idCoach
        LEFT JOIN pengguna p ON p.idPengguna = c.idPengguna
        """;

    private static final String SQL_COACH_SESI_MENDATANG = SELECT_COACH_FROM_SESI + """
        WHERE s.idMember = ? AND s.statusSesi = 'SCHEDULED' AND s.tanggalSesi >= NOW()
        ORDER BY s.tanggalSesi ASC, s.idSesi ASC
        LIMIT 1
        """;

    private static final String SQL_COACH_SESI_LEWAT_FALLBACK = SELECT_COACH_FROM_SESI + """
        WHERE s.idMember = ? AND s.statusSesi = 'SCHEDULED' AND s.tanggalSesi < NOW()
        ORDER BY s.tanggalSesi DESC, s.idSesi DESC
        LIMIT 1
        """;

    public Optional<CoachRow> findCoachSesiTerdekatByMember(int idMember) throws SQLException {
        Optional<CoachRow> mendatang = querySingleCoach(SQL_COACH_SESI_MENDATANG, idMember);
        if (mendatang.isPresent()) {
            return mendatang;
        }
        return querySingleCoach(SQL_COACH_SESI_LEWAT_FALLBACK, idMember);
    }

    private Optional<CoachRow> querySingleCoach(String sql, int idMember) throws SQLException {
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public boolean updateKetersediaan(int idCoach, boolean ketersediaan) throws SQLException {
        String sql = "UPDATE personal_coach SET ketersediaan = ? WHERE idCoach = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setBoolean(1, ketersediaan);
            stmt.setInt(2, idCoach);
            return stmt.executeUpdate() > 0;
        }
    }

    public boolean updateProfil(int idCoach, String spesialisasi, String bio, boolean ketersediaan) throws SQLException {
        String sql = """
            UPDATE personal_coach
            SET spesialisasi = ?, bio = ?, ketersediaan = ?
            WHERE idCoach = ?
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, spesialisasi);
            stmt.setString(2, bio);
            stmt.setBoolean(3, ketersediaan);
            stmt.setInt(4, idCoach);
            return stmt.executeUpdate() > 0;
        }
    }

    private CoachRow mapRow(ResultSet rs) throws SQLException {
        return new CoachRow(
            rs.getInt("idCoach"),
            rs.getInt("idPengguna"),
            rs.getString("spesialisasi"),
            rs.getString("bio"),
            rs.getBoolean("ketersediaan"),
            rs.getString("nama")
        );
    }

    public CoachRow insert(int idPengguna, String spesialisasi, String bio, boolean ketersediaan) throws SQLException {
        String sql = """
            INSERT INTO personal_coach (idPengguna, spesialisasi, bio, ketersediaan)
            VALUES (?, ?, ?, ?)
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, java.sql.Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            stmt.setString(2, spesialisasi);
            stmt.setString(3, bio);
            stmt.setBoolean(4, ketersediaan);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    int idCoach = keys.getInt(1);
                    return findById(idCoach).orElseThrow(() -> new SQLException("Gagal memuat coach baru."));
                }
            }
        }
        throw new SQLException("Gagal mengambil idCoach baru.");
    }

    public boolean delete(int idCoach) throws SQLException {
        String sql = "DELETE FROM personal_coach WHERE idCoach = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idCoach);
            return stmt.executeUpdate() > 0;
        }
    }
}
