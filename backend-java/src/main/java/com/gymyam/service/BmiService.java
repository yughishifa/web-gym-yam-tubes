package com.gymyam.service;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.dao.BmiRecordDao;
import com.gymyam.dao.MemberBmiDao;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class BmiService {

    public record BmiSummary(
        int idMember,
        Double beratKg,
        Double tinggiCm,
        Double nilaiBmi,
        String kategori,
        String jenisKelamin
    ) {}

    private final BmiRecordDao bmiRecordDao;
    private final MemberBmiDao memberBmiDao;

    public BmiService() {
        this(new BmiRecordDao(), new MemberBmiDao());
    }

    public BmiService(BmiRecordDao bmiRecordDao, MemberBmiDao memberBmiDao) {
        this.bmiRecordDao = bmiRecordDao;
        this.memberBmiDao = memberBmiDao;
    }

    public static double hitungNilaiBmi(double beratKg, double tinggiCm) {
        if (beratKg <= 0 || tinggiCm <= 0) {
            throw new IllegalArgumentException("Berat badan dan tinggi badan harus lebih dari 0.");
        }
        double tinggiM = tinggiCm / 100.0;
        double bmi = beratKg / (tinggiM * tinggiM);
        return Math.round(bmi * 100.0) / 100.0;
    }

    public static String tentukanKategori(double nilaiBmi) {
        if (nilaiBmi < 18.5) return "Kurus";
        if (nilaiBmi < 25.0) return "Normal";
        if (nilaiBmi < 30.0) return "Gemuk";
        return "Obesitas";
    }

    public BmiSummary getCurrentMemberBmi(int idMember) throws SQLException {
        if (idMember <= 0) {
            throw new IllegalArgumentException("idMember tidak valid.");
        }
        MemberBmiDao.MemberProfileBmiRow row = memberBmiDao.findById(idMember)
            .orElseThrow(() -> new IllegalArgumentException("Member tidak ditemukan."));

        Double nilaiBmi = null;
        String kategori = null;
        if (row.beratKg() != null && row.tinggiCm() != null && row.beratKg() > 0 && row.tinggiCm() > 0) {
            nilaiBmi = hitungNilaiBmi(row.beratKg(), row.tinggiCm());
            kategori = tentukanKategori(nilaiBmi);
        }

        return new BmiSummary(
            row.idMember(),
            row.beratKg(),
            row.tinggiCm(),
            nilaiBmi,
            kategori,
            row.jenisKelamin()
        );
    }

    public List<BmiRecordDao.BmiRecordRow> getRiwayat(int idMember) throws SQLException {
        if (idMember <= 0) {
            throw new IllegalArgumentException("idMember tidak valid.");
        }
        memberBmiDao.findById(idMember)
            .orElseThrow(() -> new IllegalArgumentException("Member tidak ditemukan."));
        return bmiRecordDao.findByMember(idMember);
    }

    public BmiRecordDao.BmiRecordRow simpanRiwayat(int idMember, double beratKg, double tinggiCm) throws SQLException {
        if (idMember <= 0) {
            throw new IllegalArgumentException("idMember tidak valid.");
        }
        memberBmiDao.findById(idMember)
            .orElseThrow(() -> new IllegalArgumentException("Member tidak ditemukan."));

        double nilaiBmi = hitungNilaiBmi(beratKg, tinggiCm);
        String kategori = tentukanKategori(nilaiBmi);

        Optional<BmiRecordDao.BmiRecordRow> latest = bmiRecordDao.findLatestByMember(idMember);
        if (latest.isPresent()
                && BmiRecordDao.isSameMeasurement(latest.get().beratKg(), beratKg)
                && BmiRecordDao.isSameMeasurement(latest.get().tinggiCm(), tinggiCm)) {
            return latest.get();
        }

        int idBmi = bmiRecordDao.insertBmiRecord(idMember, beratKg, tinggiCm, nilaiBmi, kategori);
        return new BmiRecordDao.BmiRecordRow(
            idBmi, idMember, beratKg, tinggiCm, nilaiBmi, kategori, LocalDateTime.now()
        );
    }

    public BmiRecordDao.BmiRecordRow hitungDanSimpan(int idMember, double beratKg, double tinggiCm)
            throws SQLException {
        return simpanRiwayat(idMember, beratKg, tinggiCm);
    }

    public BmiSummary tetapkanBmiAktif(int idMember, double beratKg, double tinggiCm)
            throws SQLException {
        if (idMember <= 0) {
            throw new IllegalArgumentException("idMember tidak valid.");
        }

        double nilaiBmi = hitungNilaiBmi(beratKg, tinggiCm);
        String kategori = tentukanKategori(nilaiBmi);

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                MemberBmiDao.MemberProfileBmiRow existing = memberBmiDao.findById(conn, idMember)
                    .orElseThrow(() -> new IllegalArgumentException("Member tidak ditemukan."));

                boolean updated = memberBmiDao.updateMeasurements(conn, idMember, beratKg, tinggiCm);
                if (!updated) {
                    throw new IllegalStateException("Gagal memperbarui data BMI member.");
                }

                if (!bmiRecordDao.existsByMeasurements(conn, idMember, beratKg, tinggiCm)) {
                    bmiRecordDao.insertBmiRecord(conn, idMember, beratKg, tinggiCm, nilaiBmi, kategori);
                }

                conn.commit();
                return new BmiSummary(
                    idMember, beratKg, tinggiCm, nilaiBmi, kategori, existing.jenisKelamin()
                );
            } catch (SQLException | RuntimeException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public boolean hapusRiwayat(int idBmi, int idMember) throws SQLException {
        if (idBmi <= 0 || idMember <= 0) {
            throw new IllegalArgumentException("idBmi atau idMember tidak valid.");
        }
        return bmiRecordDao.deleteByIdAndMember(idBmi, idMember);
    }
}