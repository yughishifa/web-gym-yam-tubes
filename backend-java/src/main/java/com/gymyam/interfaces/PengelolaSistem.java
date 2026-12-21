// src/main/java/com/gymyam/interfaces/PengelolaSistem.java
package com.gymyam.interfaces;

import com.gymyam.model.Pembayaran;

public interface PengelolaSistem {
    void kelolaMember();
    void kelolaCoach();
    void kelolaPaket();
    boolean verifikasiPembayaran(Pembayaran pembayaran, boolean disetujui);
}