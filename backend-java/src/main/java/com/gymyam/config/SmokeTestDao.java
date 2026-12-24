package com.gymyam.config;

import com.gymyam.dao.PaketMembershipDao;
import com.gymyam.dao.PenggunaDao;
import com.gymyam.enums.Role;
import com.gymyam.model.PaketMembership;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;  

public class SmokeTestDao {

    public static void main(String[] args) {
        PaketMembershipDao paketDao = new PaketMembershipDao();
        PenggunaDao penggunaDao = new PenggunaDao();

        try {
            // 1. Cek PaketMembershipDao
            List<PaketMembership> paketList = paketDao.findAll();
            System.out.println("Total paket_membership: " + paketList.size());
            for (PaketMembership p : paketList) {
                System.out.println(" - #" + p.getIdPaket() + " | " + p.getNamaPaket()
                    + " | Rp" + p.getHarga() + " | " + p.getDurasiHari() + " hari");
            }

            // 2. Cek emailExists & findByEmail
            String targetEmail = "member.uji@gymyam.local";
            System.out.println("emailExists (" + targetEmail + "): " + penggunaDao.emailExists(targetEmail));

            Optional<PenggunaDao.AuthUser> found = penggunaDao.findByEmail(targetEmail);
            found.ifPresent(u -> System.out.println("Ditemukan: id=" + u.idPengguna()
                + ", nama=" + u.nama() + ", role=" + u.role() + ", noHp=" + u.noHp()));

            // 3. Cek insertPengguna (opsional, pakai email unik biar tidak bentrok)
            String testEmail = "smoke." + System.currentTimeMillis() + "@gymyam.local";
            int newId = penggunaDao.insertPengguna(
                "Smoke User",
                testEmail,
                "hash_test",
                Role.MEMBER,
                "089900011122"
            );
            System.out.println("Insert pengguna sukses, idPengguna baru: " + newId);

        } catch (SQLException e) {
            System.err.println("Smoke test GAGAL: " + e.getMessage());
            e.printStackTrace();
        }
    }
}