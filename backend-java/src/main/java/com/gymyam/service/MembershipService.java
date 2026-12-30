package com.gymyam.service;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.dao.AdminDao;
import com.gymyam.dao.LanggananDao;
import com.gymyam.dao.MemberDao;
import com.gymyam.dao.PaketMembershipDao;
import com.gymyam.dao.PembayaranDao;
import com.gymyam.enums.StatusLangganan;
import com.gymyam.enums.StatusPembayaran;
import com.gymyam.model.BmiCalculator;
import com.gymyam.model.PaketMembership;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class MembershipService {

    public record LanggananInfo(
        int idLangganan,
        int idMember,
        int idPaket,
        String namaPaket,
        double harga,
        int durasiHari,
        LocalDate tanggalMulai,
        LocalDate tanggalSelesai,
        StatusLangganan statusLangganan
    ) {}

    public record PembayaranInfo(
        int idPembayaran,
        int idMember,
        Integer idAdmin,
        double jumlahBayar,
        LocalDateTime tanggalBayar,
        StatusPembayaran statusBayar,
        String buktiPembayaran
    ) {}

    private final PaketMembershipDao paketDao;
    private final LanggananDao langgananDao;
    private final PembayaranDao pembayaranDao;
    private final MemberDao memberDao;
    private final AdminDao adminDao;

    public MembershipService() {
        this(
            new PaketMembershipDao(),
            new LanggananDao(),
            new PembayaranDao(),
            new MemberDao(),
            new AdminDao()
        );
    }

    public MembershipService(
        PaketMembershipDao paketDao,
        LanggananDao langgananDao,
        PembayaranDao pembayaranDao,
        MemberDao memberDao,
        AdminDao adminDao
    ) {
        this.paketDao = paketDao;
        this.langgananDao = langgananDao;
        this.pembayaranDao = pembayaranDao;
        this.memberDao = memberDao;
        this.adminDao = adminDao;
    }

    public List<PaketMembership> getDaftarPaket() throws SQLException {
        return paketDao.findAll();
    }

    public String hitungBmiGuest(double beratKg, double tinggiCm) {
        double nilai = BmiCalculator.hitungNilai(beratKg, tinggiCm);
        String kategori = BmiCalculator.tentukanKategori(nilai);
        return "BMI Guest: " + nilai + " (" + kategori + ") [Tidak disimpan]";
    }

    public LanggananInfo pilihPaket(int idMember, int idPaket) throws SQLException {
        PaketMembership paket = paketDao.findById(idPaket)
            .orElseThrow(() -> new IllegalArgumentException("Paket membership tidak ditemukan."));

        if (!memberExistsById(idMember)) {
            throw new IllegalArgumentException("Member tidak ditemukan.");
        }

        LocalDate mulai = LocalDate.now();
        LocalDate selesai = mulai.plusDays(paket.getDurasiHari());

        int idLangganan = langgananDao.insertLangganan(
            idMember,
            idPaket,
            mulai,
            selesai,
            StatusLangganan.PENDING
        );

        return new LanggananInfo(
            idLangganan,
            idMember,
            idPaket,
            paket.getNamaPaket(),
            paket.getHarga(),
            paket.getDurasiHari(),
            mulai,
            selesai,
            StatusLangganan.PENDING
        );
    }

    public PembayaranInfo ajukanPembayaran(int idMember, int idLangganan) throws SQLException {
        LanggananMeta langganan = findLanggananForMember(idLangganan, idMember);
        if (langganan.status() == StatusLangganan.ACTIVE) {
            throw new IllegalStateException("Langganan sudah aktif.");
        }

        LocalDateTime waktuBayar = LocalDateTime.now();
        int idPembayaran = pembayaranDao.insertWaitingVerification(
            idMember,
            idLangganan,
            langganan.harga()
        );

        return new PembayaranInfo(
            idPembayaran,
            idMember,
            null,
            langganan.harga(),
            waktuBayar,
            StatusPembayaran.WAITING_VERIFICATION,
            null
        );
    }

    public boolean verifikasiPembayaran(int idPembayaran, int idAdmin, boolean disetujui) throws SQLException {
        if (!adminExistsById(idAdmin)) {
            throw new IllegalArgumentException("Admin tidak ditemukan.");
        }
        return pembayaranDao.verifikasiPembayaranTransaksional(idPembayaran, idAdmin, disetujui);
    }

    public record SubscribeResult(LanggananInfo langganan, PembayaranInfo pembayaran) {}

    public SubscribeResult pilihDanAjukanPaket(int idMember, int idPaket) throws SQLException {
        return pilihDanAjukanPaket(idMember, idPaket, null);
    }

    public SubscribeResult pilihDanAjukanPaket(int idMember, int idPaket, String buktiPembayaran) throws SQLException {
        String cleanBukti = (buktiPembayaran == null || buktiPembayaran.isBlank()) ? null : buktiPembayaran.trim();
        if (cleanBukti != null && cleanBukti.length() > 255) {
            throw new IllegalArgumentException("Path bukti pembayaran terlalu panjang.");
        }
        PaketMembership paket = paketDao.findById(idPaket)
            .orElseThrow(() -> new IllegalArgumentException("Paket membership tidak ditemukan."));

        LocalDate mulai = LocalDate.now();
        LocalDate selesai = mulai.plusDays(paket.getDurasiHari());
        LocalDateTime waktuBayar = LocalDateTime.now();

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement lockStmt = conn.prepareStatement(
                    "SELECT idMember FROM member WHERE idMember = ? FOR UPDATE")) {
                    lockStmt.setInt(1, idMember);
                    try (ResultSet rs = lockStmt.executeQuery()) {
                        if (!rs.next()) {
                            throw new IllegalArgumentException("Member tidak ditemukan.");
                        }
                    }
                }

                try (PreparedStatement pendingStmt = conn.prepareStatement(
                    "SELECT 1 FROM pembayaran WHERE idMember = ? AND statusBayar = 'WAITING_VERIFICATION' LIMIT 1")) {
                    pendingStmt.setInt(1, idMember);
                    try (ResultSet rs = pendingStmt.executeQuery()) {
                        if (rs.next()) {
                            throw new IllegalStateException(
                                "Masih ada pembayaran berstatus Menunggu Verifikasi. Tunggu verifikasi admin terlebih dahulu."
                            );
                        }
                    }
                }

                int idLangganan;
                String insertLanggananSql = """
                    INSERT INTO langganan (idMember, idPaket, tanggalMulai, tanggalSelesai, statusLangganan)
                    VALUES (?, ?, ?, ?, ?)
                    """;
                try (PreparedStatement langStmt = conn.prepareStatement(insertLanggananSql, Statement.RETURN_GENERATED_KEYS)) {
                    langStmt.setInt(1, idMember);
                    langStmt.setInt(2, idPaket);
                    langStmt.setDate(3, Date.valueOf(mulai));
                    langStmt.setDate(4, Date.valueOf(selesai));
                    langStmt.setString(5, StatusLangganan.PENDING.name());
                    langStmt.executeUpdate();
                    try (ResultSet keys = langStmt.getGeneratedKeys()) {
                        if (!keys.next()) throw new SQLException("Gagal mengambil idLangganan.");
                        idLangganan = keys.getInt(1);
                    }
                }

                int idPembayaran;
                String insertPembayaranSql = """
                    INSERT INTO pembayaran (idMember, idLangganan, jumlahBayar, tanggalBayar, statusBayar, buktiPembayaran)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """;
                try (PreparedStatement payStmt = conn.prepareStatement(insertPembayaranSql, Statement.RETURN_GENERATED_KEYS)) {
                    payStmt.setInt(1, idMember);
                    payStmt.setInt(2, idLangganan);
                    payStmt.setDouble(3, paket.getHarga());
                    payStmt.setTimestamp(4, Timestamp.valueOf(waktuBayar));
                    payStmt.setString(5, StatusPembayaran.WAITING_VERIFICATION.name());
                    if (cleanBukti != null) {
                        payStmt.setString(6, cleanBukti);
                    } else {
                        payStmt.setNull(6, java.sql.Types.VARCHAR);
                    }
                    payStmt.executeUpdate();
                    try (ResultSet keys = payStmt.getGeneratedKeys()) {
                        if (!keys.next()) throw new SQLException("Gagal mengambil idPembayaran.");
                        idPembayaran = keys.getInt(1);
                    }
                }

                conn.commit();

                LanggananInfo langgananInfo = new LanggananInfo(
                    idLangganan, idMember, idPaket, paket.getNamaPaket(), paket.getHarga(), paket.getDurasiHari(),
                    mulai, selesai, StatusLangganan.PENDING
                );
                PembayaranInfo pembayaranInfo = new PembayaranInfo(
                    idPembayaran, idMember, null, paket.getHarga(), waktuBayar, StatusPembayaran.WAITING_VERIFICATION, cleanBukti
                );
                return new SubscribeResult(langgananInfo, pembayaranInfo);
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public List<PembayaranDao.PembayaranDetail> getDaftarPembayaran(Integer idMember, String statusBayar) throws SQLException {
        if (idMember != null && !memberExistsById(idMember)) {
            throw new IllegalArgumentException("Member tidak ditemukan.");
        }
        return pembayaranDao.findPembayaran(idMember, statusBayar);
    }

    public PembayaranDao.PembayaranDetail getDetailPembayaran(int idPembayaran) throws SQLException {
        return pembayaranDao.findDetailById(idPembayaran);
    }

    public Optional<LanggananInfo> findLanggananAktif(int idMember) throws SQLException {
        expirePastLangganan(idMember);
        String sql = """
            SELECT l.idLangganan, l.idMember, l.idPaket, p.namaPaket, p.harga, p.durasiHari,
                   l.tanggalMulai, l.tanggalSelesai, l.statusLangganan
            FROM langganan l
            JOIN paket_membership p ON p.idPaket = l.idPaket
            WHERE l.idMember = ?
              AND l.statusLangganan = 'ACTIVE'
              AND (l.tanggalSelesai IS NULL OR l.tanggalSelesai >= CURRENT_DATE)
            ORDER BY l.tanggalSelesai DESC, l.idLangganan DESC
            LIMIT 1
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return Optional.empty();
                return Optional.of(mapLanggananInfo(rs));
            }
        }
    }

    public List<LanggananInfo> getRiwayatLangganan(int idMember) throws SQLException {
        if (!memberExistsById(idMember)) {
            throw new IllegalArgumentException("Member tidak ditemukan.");
        }
        expirePastLangganan(idMember);

        String sql = """
            SELECT l.idLangganan, l.idMember, l.idPaket, p.namaPaket, p.harga, p.durasiHari,
                   l.tanggalMulai, l.tanggalSelesai, l.statusLangganan
            FROM langganan l
            JOIN paket_membership p ON p.idPaket = l.idPaket
            WHERE l.idMember = ?
            ORDER BY l.idLangganan DESC
            """;
        List<LanggananInfo> result = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    result.add(mapLanggananInfo(rs));
                }
            }
        }
        return result;
    }

    private void expirePastLangganan(int idMember) throws SQLException {
        String sql = """
            UPDATE langganan
            SET statusLangganan = 'EXPIRED'
            WHERE idMember = ?
              AND statusLangganan = 'ACTIVE'
              AND tanggalSelesai IS NOT NULL
              AND tanggalSelesai < CURRENT_DATE
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            stmt.executeUpdate();
        }
    }

    private LanggananInfo mapLanggananInfo(ResultSet rs) throws SQLException {
        Date mulai = rs.getDate("tanggalMulai");
        Date selesai = rs.getDate("tanggalSelesai");
        return new LanggananInfo(
            rs.getInt("idLangganan"),
            rs.getInt("idMember"),
            rs.getInt("idPaket"),
            rs.getString("namaPaket"),
            rs.getDouble("harga"),
            rs.getInt("durasiHari"),
            mulai == null ? null : mulai.toLocalDate(),
            selesai == null ? null : selesai.toLocalDate(),
            StatusLangganan.valueOf(rs.getString("statusLangganan"))
        );
    }

    private record LanggananMeta(int idLangganan, int idMember, double harga, StatusLangganan status) {}

    private boolean memberExistsById(int idMember) throws SQLException {
        String sql = "SELECT 1 FROM member WHERE idMember = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next();
            }
        }
    }

    private boolean adminExistsById(int idAdmin) throws SQLException {
        String sql = "SELECT 1 FROM admin WHERE idAdmin = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idAdmin);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next();
            }
        }
    }

    private LanggananMeta findLanggananForMember(int idLangganan, int idMember) throws SQLException {
        String sql = """
            SELECT l.idLangganan, l.idMember, p.harga, l.statusLangganan
            FROM langganan l
            JOIN paket_membership p ON p.idPaket = l.idPaket
            WHERE l.idLangganan = ? AND l.idMember = ?
            """;
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, idLangganan);
            stmt.setInt(2, idMember);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    throw new IllegalArgumentException("Langganan tidak ditemukan untuk member tersebut.");
                }
                return new LanggananMeta(
                    rs.getInt("idLangganan"),
                    rs.getInt("idMember"),
                    rs.getDouble("harga"),
                    StatusLangganan.valueOf(rs.getString("statusLangganan"))
                );
            }
        }
    }
}