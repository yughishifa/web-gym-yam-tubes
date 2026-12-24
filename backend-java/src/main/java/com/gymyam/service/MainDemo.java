package com.gymyam.service;

import com.gymyam.model.Admin;
import com.gymyam.model.BmiRecord;
import com.gymyam.model.Langganan;
import com.gymyam.model.Member;
import com.gymyam.model.PaketMembership;
import com.gymyam.model.Pembayaran;
import com.gymyam.model.PersonalCoach;
import com.gymyam.model.SesiBimbingan;
import java.time.LocalDateTime;

public class MainDemo {

    public static void main(String[] args) {
        GymService service = new GymService();

        // Master paket membership (tanpa flag aktif)
        service.tambahPaket(new PaketMembership(1, "Bronze", 150000, 30));
        service.tambahPaket(new PaketMembership(2, "Silver", 275000, 60));
        service.tambahPaket(new PaketMembership(3, "Gold", 400000, 90));

        // 1. Guest hitung BMI (tanpa riwayat)
        System.out.println(service.hitungBmiGuest(68.0, 170.0));

        // 2. Akun domain (Member, Coach, Admin)
        Member member = new Member(1, 101, "Rina", "rina@mail.com", "hash123", "08123456789", "F");
        PersonalCoach coach = new PersonalCoach(2, 201, "Coach Dika", "dika@mail.com", "hash123", "08129876543", "Strength & Conditioning");
        Admin admin = new Admin(3, 301, "Admin YAM", "admin@mail.com", "hash123", "08120000000");

        System.out.println("Login member: " + member.login("rina@mail.com", "hash123"));
        System.out.println(member.getInfoDashboard());

        // 3. Member hitung BMI & simpan riwayat
        BmiRecord bmi = service.hitungBmiMember(member, 1, 65.0, 170.0);
        System.out.println("BMI tersimpan: " + bmi.getNilaiBmi() + " (" + bmi.getKategori() + ")");

        // 4. Pilih paket -> Bayar -> Verifikasi Admin
        Langganan langganan = service.pilihPaketMembership(member, 1, 1);
        Pembayaran bayar = service.ajukanPembayaran(member, 1, langganan);
        System.out.println("Status bayar sebelum verifikasi: " + bayar.getStatusBayar());

        service.verifikasiPembayaran(admin, bayar, true);
        System.out.println("Status bayar sesudah verifikasi: " + bayar.getStatusBayar());
        System.out.println("Status langganan: " + langganan.getStatusLangganan() + " s/d " + langganan.getTanggalSelesai());

        // 5. Pilih coach & sesi bimbingan (tanpa status sesi)
        SesiBimbingan sesi = service.buatSesiBimbingan(1, member, coach, LocalDateTime.now().plusDays(1));
        service.catatProgressSesi(coach, member, sesi, "Fokus teknik squat & mobilitas pinggul.");
        System.out.println("Jadwal sesi: " + sesi.getTanggalSesi() + " | Catatan: " + sesi.getCatatanBimbingan());
    }
}