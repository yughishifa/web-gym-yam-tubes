package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

public class MemberBmiDao {

    public record MemberProfileBmiRow(
        int idMember,
        int idPengguna,
        Double beratKg,
        Double tinggiCm,
        String jenisKelamin
    ) {}

    public Optional<MemberProfileBmiRow> findById(int idMember) throws SQLException {
        try (Connection conn = DatabaseConfig.getConnection()) {
            return findById(conn, idMember);
        }
    }

    public Optional<MemberProfileBmiRow> findById(Connection conn, int idMember) throws SQLException {
        String sql = """
            SELECT idMember, idPengguna, beratKg, tinggiCm, jenisKelamin
            FROM member
            WHERE idMember = ?
            """;
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(new MemberProfileBmiRow(
                        rs.getInt("idMember"),
                        rs.getInt("idPengguna"),
                        rs.getObject("beratKg", Double.class),
                        rs.getObject("tinggiCm", Double.class),
                        rs.getString("jenisKelamin")
                    ));
                }
            }
        }
        return Optional.empty();
    }

    public boolean updateMeasurements(int idMember, double beratKg, double tinggiCm) throws SQLException {
        try (Connection conn = DatabaseConfig.getConnection()) {
            return updateMeasurements(conn, idMember, beratKg, tinggiCm);
        }
    }

    public boolean updateMeasurements(
        Connection conn,
        int idMember,
        double beratKg,
        double tinggiCm
    ) throws SQLException {
        String sql = """
            UPDATE member
            SET beratKg = ?, tinggiCm = ?
            WHERE idMember = ?
            """;
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setDouble(1, beratKg);
            stmt.setDouble(2, tinggiCm);
            stmt.setInt(3, idMember);
            return stmt.executeUpdate() > 0;
        }
    }
}