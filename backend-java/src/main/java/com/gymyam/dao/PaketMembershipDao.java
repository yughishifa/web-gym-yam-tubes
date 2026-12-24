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
}