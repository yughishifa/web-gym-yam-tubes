// src/main/java/com/gymyam/model/PaketMembership.java
package com.gymyam.model;

import com.gymyam.interfaces.LayananBerbayar;

public class PaketMembership implements LayananBerbayar {
    private int idPaket;
    private String namaPaket; // Bronze, Silver, Gold
    private double harga;
    private int durasiHari;
    private boolean aktif;

    public PaketMembership(int idPaket, String namaPaket, double harga, int durasiHari, boolean aktif) {
        this.idPaket = idPaket;
        this.namaPaket = namaPaket;
        this.harga = harga;
        this.durasiHari = durasiHari;
        this.aktif = aktif;
    }

    @Override
    public double hitungBiaya() {
        return harga;
    }

    @Override
    public String getDeskripsiLayanan() {
        return namaPaket + " (" + durasiHari + " hari)";
    }

    public int getIdPaket() { return idPaket; }
    public String getNamaPaket() { return namaPaket; }
    public double getHarga() { return harga; }
    public int getDurasiHari() { return durasiHari; }
    public boolean isAktif() { return aktif; }
}