package com.gymyam.model;

import com.gymyam.enums.Role;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Member extends Pengguna {
    private int idMember;
    private String jenisKelamin;
    private PersonalCoach coachTerpilih;
    private final List<BmiRecord> riwayatBmi = new ArrayList<>();
    private final List<Langganan> daftarLangganan = new ArrayList<>();

    public Member(int idPengguna, int idMember, String nama, String email, String passwordHash, String noHp, String jenisKelamin) {
        super(idPengguna, nama, email, passwordHash, noHp, Role.MEMBER);
        this.idMember = idMember;
        this.jenisKelamin = jenisKelamin;
    }

    public BmiRecord hitungDanSimpanBmi(int idBmi, double beratKg, double tinggiCm) {
        BmiRecord record = new BmiRecord(idBmi, this.idMember, beratKg, tinggiCm, LocalDateTime.now());
        riwayatBmi.add(record);
        return record;
    }

    public Langganan pilihPaket(int idLangganan, PaketMembership paket) {
        Langganan langganan = new Langganan(idLangganan, this.idMember, paket);
        daftarLangganan.add(langganan);
        return langganan;
    }

    public Pembayaran buatPembayaran(int idPembayaran, Langganan langganan) {
        Pembayaran pembayaran = new Pembayaran(idPembayaran, langganan);
        pembayaran.ajukanPembayaran();
        return pembayaran;
    }

    @Deprecated
    public Pembayaran buatPembayaran(int idPembayaran, Langganan langganan, String metode) {
        return buatPembayaran(idPembayaran, langganan);
    }

    public void pilihCoach(PersonalCoach coach) {
        if (coach == null || !coach.isTersedia()) {
            throw new IllegalStateException("Coach tidak tersedia.");
        }
        this.coachTerpilih = coach;
    }

    @Override
    public String getInfoDashboard() {
        return "Dashboard Member: " + nama + " | Riwayat BMI: " + riwayatBmi.size();
    }

    public int getIdMember() { return idMember; }
    public String getJenisKelamin() { return jenisKelamin; }
    public PersonalCoach getCoachTerpilih() { return coachTerpilih; }
    public List<BmiRecord> getRiwayatBmi() { return riwayatBmi; }
    public List<Langganan> getDaftarLangganan() { return daftarLangganan; }
}