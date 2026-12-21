// src/main/java/com/gymyam/model/SesiBimbingan.java
package com.gymyam.model;

import com.gymyam.enums.StatusSesi;
import java.time.LocalDateTime;

public class SesiBimbingan {
    private int idSesi;
    private Member member;
    private PersonalCoach coach;
    private LocalDateTime tanggalSesi;
    private String catatanBimbingan;
    private StatusSesi status;

    public SesiBimbingan(int idSesi, Member member, PersonalCoach coach, LocalDateTime tanggalSesi) {
        this.idSesi = idSesi;
        this.member = member;
        this.coach = coach;
        this.tanggalSesi = tanggalSesi;
        this.status = StatusSesi.SCHEDULED;
    }

    public void catatProgress(String catatan) {
        this.catatanBimbingan = catatan;
        this.status = StatusSesi.COMPLETED;
    }

    public int getIdSesi() { return idSesi; }
    public Member getMember() { return member; }
    public PersonalCoach getCoach() { return coach; }
    public LocalDateTime getTanggalSesi() { return tanggalSesi; }
    public String getCatatanBimbingan() { return catatanBimbingan; }
    public StatusSesi getStatus() { return status; }
}