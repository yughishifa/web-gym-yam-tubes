package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class PersonalCoachDao {

    public record CoachRow(
        int idCoach,
        int idPengguna,
        String spesialisasi,
        String bio,
        boolean ketersediaan
    ) {}

    public int insertCoach(int idPengguna, String spesialisasi, String bio, boolean ketersediaan) throws SQLException {
        String sql = """
            INSERT INTO personal_coach (idPengguna, spesialisasi, bio, ketersediaan)
            VALUES (?, ?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, idPengguna);
            stmt.setString(2, spesialisasi);
            stmt.setString(3, bio);
            stmt.setBoolean(4, ketersediaan);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
        }
        throw new SQLException("Gagal mengambil idCoach yang baru dibuat.");
    }

    public List<CoachRow> findAll() throws SQLException {
        String sql = """
            SELECT idCoach, idPengguna, spesialisasi, bio, ketersediaan
            FROM personal_coach
            ORDER BY idCoach ASC
            """;

        List<CoachRow> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) hasil.add(mapRow(rs));
        }
        return hasil;
    }

    public Optional<CoachRow> findById(int idCoach) throws SQLException {
        String sql = """
            SELECT idCoach, idPengguna, spesialisasi, bio, ketersediaan
            FROM personal_coach
            WHERE idCoach = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idCoach);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(mapRow(rs));
            }
        }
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

    private CoachRow mapRow(ResultSet rs) throws SQLException {
        return new CoachRow(
            rs.getInt("idCoach"),
            rs.getInt("idPengguna"),
            rs.getString("spesialisasi"),
            rs.getString("bio"),
            rs.getBoolean("ketersediaan")
        );
    }
}