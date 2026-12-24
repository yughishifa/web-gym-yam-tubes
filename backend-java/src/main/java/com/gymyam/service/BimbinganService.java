package com.gymyam.service;

import com.gymyam.dao.PersonalCoachDao;
import com.gymyam.dao.SesiBimbinganDao;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;

public class BimbinganService {

    private final PersonalCoachDao coachDao;
    private final SesiBimbinganDao sesiDao;

    public BimbinganService() {
        this(new PersonalCoachDao(), new SesiBimbinganDao());
    }

    public BimbinganService(PersonalCoachDao coachDao, SesiBimbinganDao sesiDao) {
        this.coachDao = coachDao;
        this.sesiDao = sesiDao;
    }

    public List<PersonalCoachDao.CoachRow> getDaftarCoach() throws SQLException {
        return coachDao.findAll();
    }

    public boolean updateKetersediaanCoach(int idCoach, boolean tersedia) throws SQLException {
        return coachDao.updateKetersediaan(idCoach, tersedia);
    }

    public SesiBimbinganDao.SesiRow buatSesi(
        int idMember,
        int idCoach,
        LocalDateTime tanggalSesi,
        String catatanAwal
    ) throws SQLException {
        PersonalCoachDao.CoachRow coach = coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan."));

        if (!coach.ketersediaan()) {
            throw new IllegalStateException("Coach sedang tidak tersedia.");
        }

        int idSesi = sesiDao.insertSesi(idMember, idCoach, tanggalSesi, catatanAwal);
        return new SesiBimbinganDao.SesiRow(idSesi, idMember, idCoach, tanggalSesi, catatanAwal);
    }

    public boolean catatProgress(int idSesi, String catatanBimbingan) throws SQLException {
        if (catatanBimbingan == null || catatanBimbingan.isBlank()) {
            throw new IllegalArgumentException("Catatan bimbingan tidak boleh kosong.");
        }
        return sesiDao.updateCatatan(idSesi, catatanBimbingan);
    }

    public List<SesiBimbinganDao.SesiRow> getRiwayatMember(int idMember) throws SQLException {
        return sesiDao.findByMember(idMember);
    }
}