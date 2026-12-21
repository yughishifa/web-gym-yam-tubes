// src/main/java/com/gymyam/model/Admin.java
package com.gymyam.model;

import com.gymyam.enums.Role;
import com.gymyam.interfaces.PengelolaSistem;

public class Admin extends Pengguna implements PengelolaSistem {
    private int idAdmin;

    public Admin(int idPengguna, int idAdmin, String nama, String email, String passwordHash, String noHp) {
        super(idPengguna, nama, email, passwordHash, noHp, Role.ADMIN);
        this.idAdmin = idAdmin;
    }

    @Override
    public void kelolaMember() {}

    @Override
    public void kelolaCoach() {}

    @Override
    public void kelolaPaket() {}

    @Override
    public boolean verifikasiPembayaran(Pembayaran pembayaran, boolean disetujui) {
        if (pembayaran == null) return false;
        pembayaran.verifikasi(this, disetujui);
        return disetujui;
    }

    @Override
    public String getInfoDashboard() {
        return "Dashboard Admin: " + nama;
    }

    public int getIdAdmin() { return idAdmin; }
}