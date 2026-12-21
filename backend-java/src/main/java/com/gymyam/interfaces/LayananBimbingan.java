// src/main/java/com/gymyam/interfaces/LayananBimbingan.java
package com.gymyam.interfaces;

import com.gymyam.model.BmiRecord;
import com.gymyam.model.Member;
import com.gymyam.model.SesiBimbingan;
import java.util.List;

public interface LayananBimbingan {
    void bimbingMember(Member member, SesiBimbingan sesi, String catatan);
    List<BmiRecord> pantauProgress(Member member);
    void updateKetersediaan(boolean tersedia, String infoJadwal);
}