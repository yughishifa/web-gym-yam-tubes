// src/main/java/com/gymyam/model/Pembayaran.java
package com.gymyam.model;

import com.gymyam.enums.StatusPembayaran;
import java.time.LocalDateTime;

public class Pembayaran {
    private int idPembayaran;
    private Langganan langganan;
    private Admin diverifikasiOleh;
    private double jumlahBayar;
    private String metodePembayaran;
    private LocalDateTime tanggalBayar;
    private StatusPembayaran statusBayar;

    public Pembayaran(int idPembayaran, Langganan langganan, String metodePembayaran) {
        this.idPembayaran = idPembayaran;
        this.langganan = langganan;
        this.jumlahBayar = langganan.getPaket().hitungBiaya();
        this.metodePembayaran = metodePembayaran;
        this.statusBayar = StatusPembayaran.UNPAID;
    }

    public void ajukanPembayaran() {
        this.tanggalBayar = LocalDateTime.now();
        this.statusBayar = StatusPembayaran.WAITING_VERIFICATION;
    }

    public void verifikasi(Admin admin, boolean disetujui) {
        this.diverifikasiOleh = admin;
        if (disetujui) {
            this.statusBayar = StatusPembayaran.VERIFIED;
            this.langganan.aktifkan();
        } else {
            this.statusBayar = StatusPembayaran.REJECTED;
        }
    }

    public int getIdPembayaran() { return idPembayaran; }
    public Langganan getLangganan() { return langganan; }
    public Admin getDiverifikasiOleh() { return diverifikasiOleh; }
    public double getJumlahBayar() { return jumlahBayar; }
    public String getMetodePembayaran() { return metodePembayaran; }
    public LocalDateTime getTanggalBayar() { return tanggalBayar; }
    public StatusPembayaran getStatusBayar() { return statusBayar; }
}