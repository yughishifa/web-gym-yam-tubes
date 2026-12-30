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
import java.sql.Types;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class PembayaranDao {

    public record PembayaranDetail(
        int idPembayaran,
        int idMember,
        Integer idAdmin,
        Integer idLangganan,
        String namaMember,
        Integer idPaket,
        String namaPaket,
        double jumlahBayar,
        LocalDateTime tanggalBayar,
        StatusPembayaran statusBayar,
        StatusLangganan statusLangganan,
        String buktiPembayaran
    ) {}

    private record TargetLangganan(int idLangganan, int durasiHari, StatusLangganan status) {}

    public int insertWaitingVerification(int idMember, double jumlahBayar) throws SQLException {
        return insertWaitingVerification(idMember, null, jumlahBayar);
    }

    public int insertWaitingVerification(int idMember, Integer idLangganan, double jumlahBayar) throws SQLException {
        String cekSql = "SELECT 1 FROM member WHERE idMember = ?";
        String insertSql = """
            INSERT INTO pembayaran (idMember, idLangganan, jumlahBayar, tanggalBayar, statusBayar)
            VALUES (?, ?, ?, ?, ?)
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

            if (idLangganan != null) {
                String cekLanggananSql = "SELECT 1 FROM langganan WHERE idLangganan = ? AND idMember = ?";
                try (PreparedStatement cekLangStmt = conn.prepareStatement(cekLanggananSql)) {
                    cekLangStmt.setInt(1, idLangganan);
                    cekLangStmt.setInt(2, idMember);
                    try (ResultSet rs = cekLangStmt.executeQuery()) {
                        if (!rs.next()) {
                            throw new IllegalArgumentException("Langganan tidak sesuai untuk member tersebut.");
                        }
                    }
                }
            }

            try (PreparedStatement stmt = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
                stmt.setInt(1, idMember);
                if (idLangganan != null) {
                    stmt.setInt(2, idLangganan);
                } else {
                    stmt.setNull(2, Types.INTEGER);
                }
                stmt.setDouble(3, jumlahBayar);
                stmt.setTimestamp(4, Timestamp.valueOf(LocalDateTime.now()));
                stmt.setString(5, StatusPembayaran.WAITING_VERIFICATION.name());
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

    public List<PembayaranDetail> findPembayaran(Integer idMember, String statusBayar) throws SQLException {
        StringBuilder sql = new StringBuilder("""
            SELECT py.idPembayaran, py.idMember, py.idAdmin, py.idLangganan, py.jumlahBayar, py.tanggalBayar, py.statusBayar, py.buktiPembayaran,
                   u.nama AS namaMember,
                   COALESCE(pk.idPaket, (SELECT pk2.idPaket FROM paket_membership pk2 WHERE pk2.harga = py.jumlahBayar ORDER BY pk2.idPaket LIMIT 1)) AS idPaket,
                   COALESCE(pk.namaPaket, (SELECT pk3.namaPaket FROM paket_membership pk3 WHERE pk3.harga = py.jumlahBayar ORDER BY pk3.idPaket LIMIT 1)) AS namaPaket,
                   l.statusLangganan
            FROM pembayaran py
            JOIN member m ON m.idMember = py.idMember
            JOIN pengguna u ON u.idPengguna = m.idPengguna
            LEFT JOIN langganan l ON l.idLangganan = py.idLangganan
            LEFT JOIN paket_membership pk ON pk.idPaket = l.idPaket
            """);

        List<Object> params = new ArrayList<>();
        List<String> conditions = new ArrayList<>();

        if (idMember != null) {
            conditions.add("py.idMember = ?");
            params.add(idMember);
        }
        if (statusBayar != null && !statusBayar.isBlank()) {
            String normalized = statusBayar.trim().toUpperCase();
            try {
                StatusPembayaran.valueOf(normalized);
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Status pembayaran tidak valid: " + statusBayar);
            }
            conditions.add("py.statusBayar = ?");
            params.add(normalized);
        }

        if (!conditions.isEmpty()) {
            sql.append(" WHERE ").append(String.join(" AND ", conditions));
        }
        sql.append(" ORDER BY py.idPembayaran DESC");

        List<PembayaranDetail> hasil = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                stmt.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    hasil.add(mapDetail(rs));
                }
            }
        }
        return hasil;
    }

    public PembayaranDetail findDetailById(int idPembayaran) throws SQLException {
        String sql = """
            SELECT py.idPembayaran, py.idMember, py.idAdmin, py.idLangganan, py.jumlahBayar, py.tanggalBayar, py.statusBayar, py.buktiPembayaran,
                   u.nama AS namaMember,
                   COALESCE(pk.idPaket, (SELECT pk2.idPaket FROM paket_membership pk2 WHERE pk2.harga = py.jumlahBayar ORDER BY pk2.idPaket LIMIT 1)) AS idPaket,
                   COALESCE(pk.namaPaket, (SELECT pk3.namaPaket FROM paket_membership pk3 WHERE pk3.harga = py.jumlahBayar ORDER BY pk3.idPaket LIMIT 1)) AS namaPaket,
                   l.statusLangganan
            FROM pembayaran py
            JOIN member m ON m.idMember = py.idMember
            JOIN pengguna u ON u.idPengguna = m.idPengguna
            LEFT JOIN langganan l ON l.idLangganan = py.idLangganan
            LEFT JOIN paket_membership pk ON pk.idPaket = l.idPaket
            WHERE py.idPembayaran = ?
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idPembayaran);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return mapDetail(rs);
                }
            }
        }
        return null;
    }

    public boolean verifikasiPembayaranTransaksional(int idPembayaran, int idAdmin, boolean disetujui) throws SQLException {
        String selectSql = """
            SELECT idMember, idLangganan, jumlahBayar, tanggalBayar, statusBayar
            FROM pembayaran
            WHERE idPembayaran = ?
            FOR UPDATE
            """;

        String updatePembayaranSql = """
            UPDATE pembayaran
            SET statusBayar = ?, idAdmin = ?, idLangganan = COALESCE(idLangganan, ?),
                tanggalBayar = COALESCE(tanggalBayar, ?), tanggalVerifikasi = ?
            WHERE idPembayaran = ?
                AND statusBayar = 'WAITING_VERIFICATION'
            """;

        String winnerSql = """
            SELECT idPembayaran, idLangganan, jumlahBayar
            FROM pembayaran
            WHERE idMember = ? AND statusBayar = 'VERIFIED'
            ORDER BY COALESCE(tanggalBayar, '1970-01-01 00:00:00') DESC, idPembayaran DESC
            LIMIT 1
            """;

        String expireOtherActiveSql = """
            UPDATE langganan
            SET statusLangganan = 'EXPIRED'
            WHERE idMember = ? AND idLangganan <> ? AND statusLangganan = 'ACTIVE'
            """;

        String activateWinnerSql = """
            UPDATE langganan
            SET tanggalMulai = ?, tanggalSelesai = ?, statusLangganan = 'ACTIVE'
            WHERE idLangganan = ? AND statusLangganan <> 'ACTIVE'
            """;

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idMember;
                Integer idLangganan;
                double jumlahBayar;
                LocalDateTime tanggalBayar;

                try (PreparedStatement selectStmt = conn.prepareStatement(selectSql)) {
                    selectStmt.setInt(1, idPembayaran);
                    try (ResultSet rs = selectStmt.executeQuery()) {
                        if (!rs.next()) {
                            throw new IllegalArgumentException("Pembayaran tidak ditemukan.");
                        }
                        String statusSaatIni = rs.getString("statusBayar");
                        if (!StatusPembayaran.WAITING_VERIFICATION.name().equals(statusSaatIni)) {
                            throw new IllegalStateException("Pembayaran sudah diproses dengan status: " + statusSaatIni);
                        }
                        idMember = rs.getInt("idMember");
                        int rawLanggananId = rs.getInt("idLangganan");
                        idLangganan = rs.wasNull() ? null : rawLanggananId;
                        jumlahBayar = rs.getDouble("jumlahBayar");
                        Timestamp tsBayar = rs.getTimestamp("tanggalBayar");
                        tanggalBayar = tsBayar != null ? tsBayar.toLocalDateTime() : LocalDateTime.now();
                    }
                }

                TargetLangganan targetLangganan = resolveLanggananForUpdate(conn, idMember, idLangganan, jumlahBayar);
                Integer resolvedIdLangganan = targetLangganan != null ? targetLangganan.idLangganan() : idLangganan;

                StatusPembayaran statusBaru = disetujui ? StatusPembayaran.VERIFIED : StatusPembayaran.REJECTED;
                try (PreparedStatement updPay = conn.prepareStatement(updatePembayaranSql)) {
                    updPay.setString(1, statusBaru.name());
                    updPay.setInt(2, idAdmin);
                    if (resolvedIdLangganan != null) {
                        updPay.setInt(3, resolvedIdLangganan);
                    } else {
                        updPay.setNull(3, Types.INTEGER);
                    }
                    updPay.setTimestamp(4, Timestamp.valueOf(tanggalBayar));
                    updPay.setTimestamp(5, Timestamp.valueOf(LocalDateTime.now()));
                    updPay.setInt(6, idPembayaran);
                    int rowsUpdated = updPay.executeUpdate();
                    if (rowsUpdated == 0) {
                        throw new IllegalStateException("Pembayaran sudah diproses atau tidak lagi WAITING_VERIFICATION.");
                    }
                }

                if (disetujui) {
                    Integer winnerIdLangganan = null;
                    double winnerJumlahBayar = jumlahBayar;
                    try (PreparedStatement wStmt = conn.prepareStatement(winnerSql)) {
                        wStmt.setInt(1, idMember);
                        try (ResultSet rs = wStmt.executeQuery()) {
                            if (rs.next()) {
                                int rawWinner = rs.getInt("idLangganan");
                                winnerIdLangganan = rs.wasNull() ? null : rawWinner;
                                winnerJumlahBayar = rs.getDouble("jumlahBayar");
                            }
                        }
                    }

                    if (winnerIdLangganan == null) {
                        if (targetLangganan == null) {
                            throw new IllegalStateException("Langganan terkait pembayaran ini tidak ditemukan untuk diaktifkan.");
                        }
                        winnerIdLangganan = targetLangganan.idLangganan();
                    }

                    try (PreparedStatement expStmt = conn.prepareStatement(expireOtherActiveSql)) {
                        expStmt.setInt(1, idMember);
                        expStmt.setInt(2, winnerIdLangganan);
                        expStmt.executeUpdate();
                    }

                    TargetLangganan winnerLangganan = findLanggananByIdForUpdate(conn, winnerIdLangganan);
                    if (winnerLangganan == null) {
                        throw new IllegalStateException("Langganan pemenang tidak ditemukan untuk diaktifkan.");
                    }

                    LocalDate mulai = LocalDate.now();
                    LocalDate selesai = mulai.plusDays(winnerLangganan.durasiHari());
                    try (PreparedStatement updLang = conn.prepareStatement(activateWinnerSql)) {
                        updLang.setDate(1, Date.valueOf(mulai));
                        updLang.setDate(2, Date.valueOf(selesai));
                        updLang.setInt(3, winnerIdLangganan);
                        updLang.executeUpdate();
                    }

                    if (targetLangganan != null && targetLangganan.idLangganan() != winnerIdLangganan) {
                        try (PreparedStatement oldStmt = conn.prepareStatement(
                            "UPDATE langganan SET statusLangganan = 'EXPIRED' WHERE idLangganan = ? AND statusLangganan = 'PENDING'")) {
                            oldStmt.setInt(1, targetLangganan.idLangganan());
                            oldStmt.executeUpdate();
                        }
                    }
                } else if (targetLangganan != null) {
                    try (PreparedStatement updLang = conn.prepareStatement(
                        "UPDATE langganan SET statusLangganan = 'CANCELLED' WHERE idLangganan = ? AND statusLangganan = 'PENDING'")) {
                        updLang.setInt(1, targetLangganan.idLangganan());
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

    private TargetLangganan findLanggananByIdForUpdate(Connection conn, int idLangganan) throws SQLException {
        String sql = """
            SELECT l.idLangganan, pk.durasiHari, l.statusLangganan
            FROM langganan l
            JOIN paket_membership pk ON pk.idPaket = l.idPaket
            WHERE l.idLangganan = ?
            FOR UPDATE
            """;
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idLangganan);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? mapTargetLangganan(rs) : null;
            }
        }
    }

    private TargetLangganan resolveLanggananForUpdate(
        Connection conn, int idMember, Integer idLangganan, double jumlahBayar
    ) throws SQLException {
        String baseSelect = """
            SELECT l.idLangganan, pk.durasiHari, l.statusLangganan
            FROM langganan l
            JOIN paket_membership pk ON l.idPaket = pk.idPaket
            """;

        if (idLangganan != null) {
            String sql = baseSelect + " WHERE l.idLangganan = ? AND l.idMember = ? LIMIT 1 FOR UPDATE";
            try (PreparedStatement stmt = conn.prepareStatement(sql)) {
                stmt.setInt(1, idLangganan);
                stmt.setInt(2, idMember);
                try (ResultSet rs = stmt.executeQuery()) {
                    if (rs.next()) return mapTargetLangganan(rs);
                }
            }
        }

        String byPriceSql = baseSelect + """
             WHERE l.idMember = ? AND pk.harga = ? AND l.statusLangganan = 'PENDING'
             ORDER BY l.idLangganan ASC LIMIT 1 FOR UPDATE
            """;
        try (PreparedStatement stmt = conn.prepareStatement(byPriceSql)) {
            stmt.setInt(1, idMember);
            stmt.setDouble(2, jumlahBayar);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) return mapTargetLangganan(rs);
            }
        }

        String fallbackSql = baseSelect + """
             WHERE l.idMember = ? AND l.statusLangganan = 'PENDING'
             ORDER BY l.idLangganan DESC LIMIT 1 FOR UPDATE
            """;
        try (PreparedStatement stmt = conn.prepareStatement(fallbackSql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) return mapTargetLangganan(rs);
            }
        }

        return null;
    }

    private TargetLangganan mapTargetLangganan(ResultSet rs) throws SQLException {
        return new TargetLangganan(
            rs.getInt("idLangganan"),
            rs.getInt("durasiHari"),
            StatusLangganan.valueOf(rs.getString("statusLangganan"))
        );
    }

    private PembayaranDetail mapDetail(ResultSet rs) throws SQLException {
        int rawAdmin = rs.getInt("idAdmin");
        Integer idAdmin = rs.wasNull() ? null : rawAdmin;
        int rawLangganan = rs.getInt("idLangganan");
        Integer idLangganan = rs.wasNull() ? null : rawLangganan;
        int rawPaket = rs.getInt("idPaket");
        Integer idPaket = rs.wasNull() ? null : rawPaket;
        Timestamp ts = rs.getTimestamp("tanggalBayar");
        String rawStatusLangganan = rs.getString("statusLangganan");

        return new PembayaranDetail(
            rs.getInt("idPembayaran"),
            rs.getInt("idMember"),
            idAdmin,
            idLangganan,
            rs.getString("namaMember"),
            idPaket,
            rs.getString("namaPaket"),
            rs.getDouble("jumlahBayar"),
            ts == null ? null : ts.toLocalDateTime(),
            StatusPembayaran.valueOf(rs.getString("statusBayar")),
            rawStatusLangganan == null ? null : StatusLangganan.valueOf(rawStatusLangganan),
            rs.getString("buktiPembayaran")
        );
    }
}
