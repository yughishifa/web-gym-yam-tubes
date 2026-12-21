// src/main/java/com/gymyam/model/BmiRecord.java
package com.gymyam.model;

import java.time.LocalDateTime;

public class BmiRecord {
    private int idBmi;
    private int idMember;
    private double beratKg;
    private double tinggiCm;
    private double nilaiBmi;
    private String kategori;
    private LocalDateTime tanggalHitung;

    public BmiRecord(int idBmi, int idMember, double beratKg, double tinggiCm, LocalDateTime tanggalHitung) {
        this.idBmi = idBmi;
        this.idMember = idMember;
        this.beratKg = beratKg;
        this.tinggiCm = tinggiCm;
        this.nilaiBmi = BmiCalculator.hitungNilai(beratKg, tinggiCm);
        this.kategori = BmiCalculator.tentukanKategori(this.nilaiBmi);
        this.tanggalHitung = tanggalHitung;
    }

    public int getIdBmi() { return idBmi; }
    public int getIdMember() { return idMember; }
    public double getBeratKg() { return beratKg; }
    public double getTinggiCm() { return tinggiCm; }
    public double getNilaiBmi() { return nilaiBmi; }
    public String getKategori() { return kategori; }
    public LocalDateTime getTanggalHitung() { return tanggalHitung; }
}