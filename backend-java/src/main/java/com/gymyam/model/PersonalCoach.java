// src/main/java/com/gymyam/model/PersonalCoach.java
package com.gymyam.model;

import com.gymyam.enums.Role;
import com.gymyam.interfaces.LayananBimbingan;
import java.util.ArrayList;
import java.util.List;

public class PersonalCoach extends Pengguna implements LayananBimbingan {
    private int idCoach;
    private String spesialisasi;
    private String bio;
    private String infoKetersediaan;
    private boolean tersedia;

    public PersonalCoach(int idPengguna, int idCoach, String nama, String email, String passwordHash, String noHp, String spesialisasi) {
        super(idPengguna, nama, email, passwordHash, noHp, Role.COACH);
        this.idCoach = idCoach;
        this.spesialisasi = spesialisasi;
        this.tersedia = true;
    }

    @Override
    public void bimbingMember(Member member, SesiBimbingan sesi, String catatan) {
        if (sesi != null && sesi.getCoach() == this && sesi.getMember() == member) {
            sesi.catatProgress(catatan);
        }
    }

    @Override
    public List<BmiRecord> pantauProgress(Member member) {
        return member != null ? new ArrayList<>(member.getRiwayatBmi()) : List.of();
    }

    @Override
    public void updateKetersediaan(boolean tersedia, String infoJadwal) {
        this.tersedia = tersedia;
        this.infoKetersediaan = infoJadwal;
    }

    @Override
    public String getInfoDashboard() {
        return "Dashboard Coach: " + nama + " (" + spesialisasi + ")";
    }

    public int getIdCoach() { return idCoach; }
    public String getSpesialisasi() { return spesialisasi; }
    public String getBio() { return bio; }
    public String getInfoKetersediaan() { return infoKetersediaan; }
    public boolean isTersedia() { return tersedia; }
    public void setProfil(String spesialisasi, String bio) {
        this.spesialisasi = spesialisasi;
        this.bio = bio;
    }
}