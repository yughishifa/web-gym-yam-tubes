package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.model.PaketMembership;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class PaketMembershipDao {

    public List<PaketMembership> findAll() throws SQLException {
        String sql = """
            SELECT idPaket, namaPaket, harga, durasiHari
            FROM paket_membership
            ORDER BY harga ASC
            """;

        List<PaketMembership> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                hasil.add(mapRow(rs));
            }
        }
        return hasil;
    }

    public Optional<PaketMembership> findById(int idPaket) throws SQLException {
        String sql = """
            SELECT idPaket, namaPaket, harga, durasiHari
            FROM paket_membership
            WHERE idPaket = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPaket);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    return Optional.empty();
                }
                return Optional.of(mapRow(rs));
            }
        }
    }

    private PaketMembership mapRow(ResultSet rs) throws SQLException {
        return new PaketMembership(
            rs.getInt("idPaket"),
            rs.getString("namaPaket"),
            rs.getDouble("harga"),
            rs.getInt("durasiHari")
        );
    }
    public PaketMembership insert(String namaPaket, double harga, int durasiHari) throws SQLException {
        String sql = """
            INSERT INTO paket_membership (namaPaket, harga, durasiHari)
            VALUES (?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, java.sql.Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, namaPaket);
            stmt.setDouble(2, harga);
            stmt.setInt(3, durasiHari);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    int id = keys.getInt(1);
                    return new PaketMembership(id, namaPaket, harga, durasiHari);
                }
            }
        }
        throw new SQLException("Gagal mengambil idPaket baru.");
    }

    public Optional<PaketMembership> update(int idPaket, String namaPaket, double harga, int durasiHari) throws SQLException {
        String sql = """
            UPDATE paket_membership
            SET namaPaket = ?, harga = ?, durasiHari = ?
            WHERE idPaket = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, namaPaket);
            stmt.setDouble(2, harga);
            stmt.setInt(3, durasiHari);
            stmt.setInt(4, idPaket);
            int affected = stmt.executeUpdate();
            if (affected == 0) {
                return Optional.empty();
            }
            return Optional.of(new PaketMembership(idPaket, namaPaket, harga, durasiHari));
        }
    }

    public boolean delete(int idPaket) throws SQLException {
        String sql = "DELETE FROM paket_membership WHERE idPaket = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPaket);
            return stmt.executeUpdate() > 0;
        }
    }
}