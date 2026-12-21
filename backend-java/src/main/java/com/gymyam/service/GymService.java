package com.gymyam.service;

import com.gymyam.model.Admin;
import com.gymyam.model.BmiCalculator;
import com.gymyam.model.BmiRecord;
import com.gymyam.model.Langganan;
import com.gymyam.model.Member;
import com.gymyam.model.PaketMembership;
import com.gymyam.model.Pembayaran;
import com.gymyam.model.PersonalCoach;
import com.gymyam.model.SesiBimbingan;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class GymService {

    private final Map<Integer, PaketMembership> paketCatalog = new HashMap<>();
    private final List<Langganan> langgananList = new ArrayList<>();
    private final List<Pembayaran> pembayaranList = new ArrayList<>();
    private final List<SesiBimbingan> sesiList = new ArrayList<>();

    public void tambahPaket(PaketMembership paket) {
        paketCatalog.put(paket.getIdPaket(), paket);
    }

    public List<PaketMembership> getDaftarPaket() {
        return new ArrayList<>(paketCatalog.values());
    }

    // Mode Guest: hitung BMI tanpa menyimpan ke riwayat DB
    public String hitungBmiGuest(double beratKg, double tinggiCm) {
        double nilai = BmiCalculator.hitungNilai(beratKg, tinggiCm);
        String kategori = BmiCalculator.tentukanKategori(nilai);
        return "BMI Guest: " + nilai + " (" + kategori + ") [Tidak disimpan]";
    }

    // Mode Member: hitung BMI & simpan ke riwayat
    public BmiRecord hitungBmiMember(Member member, int idBmi, double beratKg, double tinggiCm) {
        return member.hitungDanSimpanBmi(idBmi, beratKg, tinggiCm);
    }

    // Alur berurutan: Pilih paket -> Langganan PENDING
    public Langganan pilihPaketMembership(Member member, int idLangganan, int idPaket) {
        PaketMembership paket = paketCatalog.get(idPaket);
        if (paket == null || !paket.isAktif()) {
            throw new IllegalArgumentException("Paket membership tidak tersedia.");
        }
        Langganan langganan = member.pilihPaket(idLangganan, paket);
        langgananList.add(langganan);
        return langganan;
    }

    // Ajukan pembayaran -> WAITING_VERIFICATION
    public Pembayaran ajukanPembayaran(Member member, int idPembayaran, Langganan langganan, String metode) {
        Pembayaran pembayaran = member.buatPembayaran(idPembayaran, langganan, metode);
        pembayaranList.add(pembayaran);
        return pembayaran;
    }

    // Verifikasi Admin -> aktifkan langganan jika disetujui
    public boolean verifikasiPembayaran(Admin admin, Pembayaran pembayaran, boolean disetujui) {
        boolean hasil = admin.verifikasiPembayaran(pembayaran, disetujui);
        return hasil;
    }

    public SesiBimbingan buatSesiBimbingan(int idSesi, Member member, PersonalCoach coach, LocalDateTime tanggalSesi) {
        member.pilihCoach(coach);
        SesiBimbingan sesi = new SesiBimbingan(idSesi, member, coach, tanggalSesi);
        sesiList.add(sesi);
        return sesi;
    }

    public void catatProgressSesi(PersonalCoach coach, Member member, SesiBimbingan sesi, String catatan) {
        coach.bimbingMember(member, sesi, catatan);
    }

    public List<Langganan> getLanggananList() {
        return langgananList;
    }

    public List<Pembayaran> getPembayaranList() {
        return pembayaranList;
    }

    public List<SesiBimbingan> getSesiList() {
        return sesiList;
    }
}