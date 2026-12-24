package com.gymyam.config;

import com.gymyam.service.AuthService;
import com.gymyam.service.BimbinganService;
import com.gymyam.service.BmiService;
import com.gymyam.service.MembershipService;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDateTime;

public class SmokeTestNegative {

    public static void main(String[] args) throws Exception {
        AuthService auth = new AuthService();
        MembershipService membership = new MembershipService();
        BmiService bmi = new BmiService();
        BimbinganService bimbingan = new BimbinganService();

        String email = "neg.member." + System.currentTimeMillis() + "@gymyam.local";
        Integer idPengguna = null;
        Integer idMember = null;
        Integer idLangganan = null;
        Integer idPembayaran = null;

        try {
            var reg = auth.registerMember("Neg Member", email, "Pass123!", "081200000000", "L", 70.0, 170.0);
            idPengguna = reg.idPengguna();
            idMember = reg.idProfil();
            final int memberId = idMember;

            // 1. Duplikat email
            expectThrow("Duplicate email", () ->
                auth.registerMember("Dup", email, "Pass123!", "081200000000", "L", 70.0, 170.0)
            );

            // 2. Password salah
            expectThrow("Wrong password", () -> auth.login(email, "SalahPass!"));

            // 3. Reject pembayaran -> langganan tidak boleh aktif
            int idPaket = membership.getDaftarPaket().get(0).getIdPaket();
            var lang = membership.pilihPaket(memberId, idPaket);
            idLangganan = lang.idLangganan();
            var bayar = membership.ajukanPembayaran(memberId, idLangganan);
            idPembayaran = bayar.idPembayaran();

            Integer idAdminObj = findFirstAdminId();
            int idAdmin = (idAdminObj != null) ? idAdminObj : 1;

            membership.verifikasiPembayaran(idPembayaran, idAdmin, false);
            boolean masihAktif = membership.findLanggananAktif(memberId).isPresent();
            if (masihAktif) {
                throw new AssertionError("Langganan tidak boleh aktif setelah pembayaran di-REJECT.");
            }
            System.out.println("[OK] Reject pembayaran tidak mengaktifkan langganan");

            // 4. BMI invalid
            expectThrow("Invalid BMI", () -> bmi.hitungDanSimpan(memberId, 0, 170.0));

            // 5. Coach tidak tersedia
            var coaches = bimbingan.getDaftarCoach();
            if (!coaches.isEmpty()) {
                int idCoach = coaches.get(0).idCoach();
                boolean prev = coaches.get(0).ketersediaan();
                try {
                    bimbingan.updateKetersediaanCoach(idCoach, false);
                    expectThrow("Coach unavailable", () ->
                        bimbingan.buatSesi(memberId, idCoach, LocalDateTime.now().plusDays(1), "Test")
                    );
                } finally {
                    bimbingan.updateKetersediaanCoach(idCoach, prev);
                }
            }

            // 6. Catatan kosong
            expectThrow("Blank progress note", () -> bimbingan.catatProgress(999999, "   "));
        } finally {
            cleanup(idPembayaran, idLangganan, idMember, idPengguna);
            System.out.println("[OK] Cleanup negative test selesai.");
        }
    }

    @FunctionalInterface
    interface ThrowingRunnable {
        void run() throws Exception;
    }

    private static void expectThrow(String label, ThrowingRunnable action) {
        try {
            action.run();
            throw new AssertionError("Expected exception for: " + label);
        } catch (AssertionError ae) {
            throw ae;
        } catch (Exception e) {
            System.out.println("[OK] " + label + " -> " + e.getClass().getSimpleName() + ": " + e.getMessage());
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

    private static void cleanup(Integer idPembayaran, Integer idLangganan, Integer idMember, Integer idPengguna) {
        try (Connection conn = DatabaseConfig.getConnection()) {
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