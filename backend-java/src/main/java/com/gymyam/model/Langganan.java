// src/main/java/com/gymyam/model/Langganan.java
package com.gymyam.model;

import com.gymyam.enums.StatusLangganan;
import java.time.LocalDate;

public class Langganan {
    private int idLangganan;
    private int idMember;
    private PaketMembership paket;
    private LocalDate tanggalMulai;
    private LocalDate tanggalSelesai;
    private StatusLangganan statusLangganan;

    public Langganan(int idLangganan, int idMember, PaketMembership paket) {
        this.idLangganan = idLangganan;
        this.idMember = idMember;
        this.paket = paket;
        this.statusLangganan = StatusLangganan.PENDING;
    }

    public void aktifkan() {
        this.tanggalMulai = LocalDate.now();
        this.tanggalSelesai = this.tanggalMulai.plusDays(paket.getDurasiHari());
        this.statusLangganan = StatusLangganan.ACTIVE;
    }

    public void perpanjang(int tambahanHari) {
        LocalDate base = (tanggalSelesai != null && tanggalSelesai.isAfter(LocalDate.now()))
                ? tanggalSelesai : LocalDate.now();
        this.tanggalSelesai = base.plusDays(tambahanHari);
        this.statusLangganan = StatusLangganan.ACTIVE;
    }

    public int getIdLangganan() { return idLangganan; }
    public int getIdMember() { return idMember; }
    public PaketMembership getPaket() { return paket; }
    public LocalDate getTanggalMulai() { return tanggalMulai; }
    public LocalDate getTanggalSelesai() { return tanggalSelesai; }
    public StatusLangganan getStatusLangganan() { return statusLangganan; }
    public void setStatusLangganan(StatusLangganan status) { this.statusLangganan = status; }
}