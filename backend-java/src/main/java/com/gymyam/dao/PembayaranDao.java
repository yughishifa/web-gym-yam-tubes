package com.gymyam.dao;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.enums.StatusLangganan;
import com.gymyam.enums.StatusPembayaran;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class PembayaranDao {

    public int insertWaitingVerification(int idMember, double jumlahBayar) throws SQLException {
        String cekSql = "SELECT 1 FROM member WHERE idMember = ?";
        String insertSql = """
            INSERT INTO pembayaran (idMember, jumlahBayar, tanggalBayar, statusBayar)
            VALUES (?, ?, ?, ?)
            """;

        try (Connection conn = DatabaseConfig.getConnection()) {
            try (PreparedStatement cekStmt = conn.prepareStatement(cekSql)) {
                cekStmt.setInt(1, idMember);
                try (ResultSet rs = cekStmt.executeQuery()) {
                    if (!rs.next()) {
                        throw new IllegalArgumentException("Member dengan ID " + idMember + " tidak ditemukan.");
                    }
                }
            }

            try (PreparedStatement stmt = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
                stmt.setInt(1, idMember);
                stmt.setDouble(2, jumlahBayar);
                stmt.setTimestamp(3, Timestamp.valueOf(LocalDateTime.now()));
                stmt.setString(4, StatusPembayaran.WAITING_VERIFICATION.name());
                stmt.executeUpdate();

                try (ResultSet keys = stmt.getGeneratedKeys()) {
                    if (keys.next()) {
                        return keys.getInt(1);
                    }
                }
            }
        }
        throw new SQLException("Gagal mengambil idPembayaran yang baru dibuat.");
    }

    public boolean verifikasiPembayaranTransaksional(int idPembayaran, int idAdmin, boolean disetujui) throws SQLException {
        String selectSql = """
            SELECT idMember, statusBayar
            FROM pembayaran
            WHERE idPembayaran = ?
            FOR UPDATE
            """;

        String updatePembayaranSql = """
            UPDATE pembayaran
            SET statusBayar = ?, idAdmin = ?, tanggalBayar = COALESCE(tanggalBayar, ?)
            WHERE idPembayaran = ?
                AND statusBayar = 'WAITING_VERIFICATION'
            """;

        String selectPendingLanggananSql = """
            SELECT l.idLangganan, pk.durasiHari
            FROM langganan l
            JOIN paket_membership pk ON l.idPaket = pk.idPaket
            WHERE l.idMember = ?
              AND l.statusLangganan = 'PENDING'
            ORDER BY l.idLangganan DESC
            LIMIT 1
            FOR UPDATE
            """;

        String updateLanggananSql = """
            UPDATE langganan
            SET tanggalMulai = ?, tanggalSelesai = ?, statusLangganan = ?
            WHERE idLangganan = ?
            """;

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idMember;

                try (PreparedStatement selectStmt = conn.prepareStatement(selectSql)) {
                    selectStmt.setInt(1, idPembayaran);
                    try (ResultSet rs = selectStmt.executeQuery()) {
                        if (!rs.next()) {
                            conn.rollback();
                            throw new IllegalArgumentException("Pembayaran tidak ditemukan.");
                        }
                        String statusSaatIni = rs.getString("statusBayar");
                        if (!StatusPembayaran.WAITING_VERIFICATION.name().equals(statusSaatIni)) {
                            conn.rollback();
                            throw new IllegalStateException("Pembayaran tidak dapat diverifikasi karena status: " + statusSaatIni);
                        }
                        idMember = rs.getInt("idMember");
                    }
                }

                StatusPembayaran statusBaru = disetujui ? StatusPembayaran.VERIFIED : StatusPembayaran.REJECTED;
                try (PreparedStatement updPay = conn.prepareStatement(updatePembayaranSql)) {
                    updPay.setString(1, statusBaru.name());
                    updPay.setInt(2, idAdmin);
                    updPay.setTimestamp(3, Timestamp.valueOf(LocalDateTime.now()));
                    updPay.setInt(4, idPembayaran);
                    int rowsUpdated = updPay.executeUpdate();
                    if (rowsUpdated == 0) {
                        conn.rollback();
                        throw new IllegalStateException("Pembayaran sudah diproses atau tidak lagi WAITING_VERIFICATION.");
                    }
                }

                if (disetujui) {
                    int idLangganan;
                    int durasiHari;

                    try (PreparedStatement langStmt = conn.prepareStatement(selectPendingLanggananSql)) {
                        langStmt.setInt(1, idMember);
                        try (ResultSet rs = langStmt.executeQuery()) {
                            if (!rs.next()) {
                                conn.rollback();
                                throw new IllegalStateException("Tidak ada langganan PENDING untuk member ID " + idMember);
                            }
                            idLangganan = rs.getInt("idLangganan");
                            durasiHari = rs.getInt("durasiHari");
                        }
                    }

                    LocalDate mulai = LocalDate.now();
                    LocalDate selesai = mulai.plusDays(durasiHari);
                    try (PreparedStatement updLang = conn.prepareStatement(updateLanggananSql)) {
                        updLang.setDate(1, Date.valueOf(mulai));
                        updLang.setDate(2, Date.valueOf(selesai));
                        updLang.setString(3, StatusLangganan.ACTIVE.name());
                        updLang.setInt(4, idLangganan);
                        updLang.executeUpdate();
                    }
                }

                conn.commit();
                return disetujui;
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }
}