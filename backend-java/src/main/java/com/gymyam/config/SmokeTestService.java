package com.gymyam.config;

import com.gymyam.dao.BmiRecordDao;
import com.gymyam.dao.PersonalCoachDao;
import com.gymyam.dao.SesiBimbinganDao;
import com.gymyam.model.PaketMembership;
import com.gymyam.service.AuthService;
import com.gymyam.service.BimbinganService;
import com.gymyam.service.BmiService;
import com.gymyam.service.MembershipService;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDateTime;
import java.util.List;

public class SmokeTestService {

    public static void main(String[] args) throws Exception {
        AuthService authService = new AuthService();
        MembershipService membershipService = new MembershipService();
        BmiService bmiService = new BmiService();
        BimbinganService bimbinganService = new BimbinganService();

        String testEmail = "smoke.member." + System.currentTimeMillis() + "@gymyam.local";
        String plainPass = "Rahasia123!";

        Integer idPengguna = null;
        Integer idMember = null;
        Integer idLangganan = null;
        Integer idPembayaran = null;
        Integer idSesi = null;

        try {
            // 1. Register & Login
            AuthService.AuthResult reg = authService.registerMember(
                "Smoke Member", testEmail, plainPass, "081234567890", "P", 60.0, 165.0
            );
            idPengguna = reg.idPengguna();
            idMember = reg.idProfil();
            System.out.println("[OK] Register member: idPengguna=" + idPengguna + ", idMember=" + idMember);

            AuthService.AuthResult login = authService.login(testEmail, plainPass);
            System.out.println("[OK] Login sukses: role=" + login.role());

            // 2. Paket -> Langganan -> Pembayaran -> Verifikasi Admin
            List<PaketMembership> paketList = membershipService.getDaftarPaket();
            if (paketList.isEmpty()) {
                throw new IllegalStateException("Tabel paket_membership masih kosong.");
            }
            int idPaket = paketList.get(0).getIdPaket();

            MembershipService.LanggananInfo langganan = membershipService.pilihPaket(idMember, idPaket);
            idLangganan = langganan.idLangganan();
            System.out.println("[OK] Pilih paket: idLangganan=" + idLangganan + ", status=" + langganan.statusLangganan());

            MembershipService.PembayaranInfo bayar = membershipService.ajukanPembayaran(idMember, idLangganan);
            idPembayaran = bayar.idPembayaran();
            System.out.println("[OK] Ajukan bayar: idPembayaran=" + idPembayaran + ", status=" + bayar.statusBayar());

            Integer idAdmin = findFirstAdminId();
            if (idAdmin != null) {
                boolean approved = membershipService.verifikasiPembayaran(idPembayaran, idAdmin, true);
                System.out.println("[OK] Verifikasi admin #" + idAdmin + ": approved=" + approved);
                membershipService.findLanggananAktif(idMember)
                    .ifPresent(l -> System.out.println("[OK] Langganan aktif: " + l.namaPaket() + " s/d " + l.tanggalSelesai()));
            } else {
                System.out.println("[SKIP] Belum ada data di tabel admin; lewati verifikasiPembayaran.");
            }

            // 3. BMI
            BmiRecordDao.BmiRecordRow bmi = bmiService.hitungDanSimpan(idMember, 58.5, 165.0);
            System.out.println("[OK] BMI tersimpan: id=" + bmi.idBmi() + ", nilai=" + bmi.nilaiBmi() + ", kategori=" + bmi.kategori());
            System.out.println("[OK] Total riwayat BMI: " + bmiService.getRiwayat(idMember).size());

            // 4. Bimbingan (jika ada coach)
            List<PersonalCoachDao.CoachRow> coaches = bimbinganService.getDaftarCoach();
            if (!coaches.isEmpty()) {
                int idCoach = coaches.get(0).idCoach();
                SesiBimbinganDao.SesiRow sesi = bimbinganService.buatSesi(
                    idMember, idCoach, LocalDateTime.now().plusDays(1), "Sesi awal smoke test"
                );
                idSesi = sesi.idSesi();
                bimbinganService.catatProgress(idSesi, "Evaluasi postur dan pemanasan");
                System.out.println("[OK] Bimbingan: idSesi=" + idSesi + ", riwayat=" + bimbinganService.getRiwayatMember(idMember).size());
            } else {
                System.out.println("[SKIP] Belum ada data di tabel personal_coach.");
            }
        } finally {
            cleanup(idSesi, idPembayaran, idLangganan, idMember, idPengguna);
            System.out.println("[OK] Cleanup data uji selesai.");
        }
    }

    private static Integer findFirstAdminId() throws Exception {
        String sql = "SELECT idAdmin FROM admin ORDER BY idAdmin ASC LIMIT 1";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            return rs.next() ? rs.getInt("idAdmin") : null;
        }
    }

    private static void cleanup(
        Integer idSesi, Integer idPembayaran, Integer idLangganan, Integer idMember, Integer idPengguna
    ) {
        try (Connection conn = DatabaseConfig.getConnection()) {
            if (idSesi != null) exec(conn, "DELETE FROM sesi_bimbingan WHERE idSesi = ?", idSesi);
            if (idPembayaran != null) exec(conn, "DELETE FROM pembayaran WHERE idPembayaran = ?", idPembayaran);
            if (idLangganan != null) exec(conn, "DELETE FROM langganan WHERE idLangganan = ?", idLangganan);
            if (idMember != null) {
                exec(conn, "DELETE FROM bmi_record WHERE idMember = ?", idMember);
                exec(conn, "DELETE FROM member WHERE idMember = ?", idMember);
            }
            if (idPengguna != null) exec(conn, "DELETE FROM pengguna WHERE idPengguna = ?", idPengguna);
        } catch (Exception e) {
            System.err.println("[WARN] Cleanup gagal: " + e.getMessage());
        }
    }

    private static void exec(Connection conn, String sql, int id) throws Exception {
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, id);
            stmt.executeUpdate();
        }
    }
}