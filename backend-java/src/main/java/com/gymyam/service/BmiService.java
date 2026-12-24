package com.gymyam.service;

import com.gymyam.config.DatabaseConfig;
import com.gymyam.dao.BmiRecordDao;
import com.gymyam.dao.MemberDao;
import com.gymyam.model.BmiCalculator;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;

public class BmiService {

    private final BmiRecordDao bmiRecordDao;
    private final MemberDao memberDao;

    public BmiService() {
        this(new BmiRecordDao(), new MemberDao());
    }

    public BmiService(BmiRecordDao bmiRecordDao, MemberDao memberDao) {
        this.bmiRecordDao = bmiRecordDao;
        this.memberDao = memberDao;
    }

    public BmiRecordDao.BmiRecordRow hitungDanSimpan(
    int idMember,
    double beratKg,
    double tinggiCm
    ) throws SQLException {
        if (!Double.isFinite(beratKg) || beratKg <= 0 || !Double.isFinite(tinggiCm) || tinggiCm <= 0) {
            throw new IllegalArgumentException("Berat dan tinggi harus lebih dari 0.");
        }

        double nilaiBmi = BmiCalculator.hitungNilai(beratKg, tinggiCm);
        String kategori = BmiCalculator.tentukanKategori(nilaiBmi);

        try (Connection conn = DatabaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int idBmi = bmiRecordDao.insertBmiRecord(conn, idMember, beratKg, tinggiCm, nilaiBmi, kategori);
                boolean updated = memberDao.updateFisik(conn, idMember, beratKg, tinggiCm);
                if (!updated) {
                    throw new IllegalArgumentException("Member dengan ID " + idMember + " tidak ditemukan.");
                }
                conn.commit();

                return new BmiRecordDao.BmiRecordRow(
                    idBmi, idMember, beratKg, tinggiCm, nilaiBmi, kategori, LocalDateTime.now()
                );
            } catch (SQLException | RuntimeException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public List<BmiRecordDao.BmiRecordRow> getRiwayat(int idMember) throws SQLException {
        return bmiRecordDao.findByMember(idMember);
    }
}