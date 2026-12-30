package com.gymyam.service;

import com.gymyam.dao.MemberBmiDao;
import com.gymyam.dao.PersonalCoachDao;
import com.gymyam.dao.SesiBimbinganDao;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

public class BimbinganService {

    private static final Set<String> STATUS_SESI_VALID = Set.of("SCHEDULED", "COMPLETED", "CANCELLED");

    private final PersonalCoachDao coachDao;
    private final SesiBimbinganDao sesiDao;
    private final MemberBmiDao memberBmiDao;

    public BimbinganService() {
        this(new PersonalCoachDao(), new SesiBimbinganDao(), new MemberBmiDao());
    }

    public BimbinganService(PersonalCoachDao coachDao, SesiBimbinganDao sesiDao) {
        this(coachDao, sesiDao, new MemberBmiDao());
    }

    public BimbinganService(PersonalCoachDao coachDao, SesiBimbinganDao sesiDao, MemberBmiDao memberBmiDao) {
        this.coachDao = coachDao;
        this.sesiDao = sesiDao;
        this.memberBmiDao = memberBmiDao;
    }

    public List<PersonalCoachDao.CoachRow> getDaftarCoach() throws SQLException {
        return coachDao.findAll();
    }

    public PersonalCoachDao.CoachRow getProfilCoach(int idCoach) throws SQLException {
        if (idCoach <= 0) {
            throw new IllegalArgumentException("idCoach tidak valid.");
        }
        return coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan."));
    }

    public boolean updateKetersediaanCoach(int idCoach, boolean tersedia) throws SQLException {
        return coachDao.updateKetersediaan(idCoach, tersedia);
    }

    public PersonalCoachDao.CoachRow updateProfilCoach(
        int idCoach,
        String spesialisasi,
        String bio,
        boolean ketersediaan
    ) throws SQLException {
        if (idCoach <= 0) {
            throw new IllegalArgumentException("idCoach tidak valid.");
        }
        if (spesialisasi == null || spesialisasi.isBlank()) {
            throw new IllegalArgumentException("Spesialisasi tidak boleh kosong.");
        }

        coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan."));

        String cleanSpesialisasi = spesialisasi.trim();
        String cleanBio = (bio == null || bio.isBlank()) ? null : bio.trim();

        boolean updated = coachDao.updateProfil(idCoach, cleanSpesialisasi, cleanBio, ketersediaan);
        if (!updated) {
            throw new IllegalStateException("Gagal memperbarui profil coach.");
        }

        return coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan setelah update."));
    }

    public List<SesiBimbinganDao.MemberBimbinganRow> getMemberBimbingan(int idCoach) throws SQLException {
        if (idCoach <= 0) {
            throw new IllegalArgumentException("idCoach tidak valid.");
        }
        coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan."));
        return sesiDao.findMembersByCoach(idCoach);
    }

    public List<SesiBimbinganDao.SesiRow> getSesiByCoach(int idCoach) throws SQLException {
        if (idCoach <= 0) {
            throw new IllegalArgumentException("idCoach tidak valid.");
        }
        coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan."));
        return sesiDao.findByCoach(idCoach);
    }

    public SesiBimbinganDao.SesiRow buatSesi(
        int idMember,
        int idCoach,
        LocalDateTime tanggalSesi,
        String catatanAwal
    ) throws SQLException {
        if (tanggalSesi == null) {
            throw new IllegalArgumentException("Tanggal sesi tidak boleh kosong.");
        }
        ensureMemberExists(idMember);

        PersonalCoachDao.CoachRow coach = coachDao.findById(idCoach)
            .orElseThrow(() -> new IllegalArgumentException("Coach tidak ditemukan."));

        if (!coach.ketersediaan()) {
            throw new IllegalStateException("Coach sedang tidak tersedia.");
        }

        String cleanCatatanAwal = (catatanAwal == null || catatanAwal.isBlank()) ? null : catatanAwal.trim();
        int idSesi = sesiDao.insertSesi(idMember, idCoach, tanggalSesi, cleanCatatanAwal);
        return sesiDao.findById(idSesi)
            .orElseThrow(() -> new SQLException("Gagal mengambil sesi yang baru dibuat."));
    }

    public boolean catatProgress(int idSesi, String catatanBimbingan) throws SQLException {
        if (catatanBimbingan == null || catatanBimbingan.isBlank()) {
            throw new IllegalArgumentException("Catatan bimbingan tidak boleh kosong.");
        }
        return sesiDao.updateProgress(idSesi, catatanBimbingan.trim(), "COMPLETED");
    }

    public SesiBimbinganDao.SesiRow perbaruiSesi(
        int idSesi,
        String statusSesi,
        String catatanBimbingan,
        Integer requesterMemberId
    ) throws SQLException {
        SesiBimbinganDao.SesiRow existing = sesiDao.findById(idSesi)
            .orElseThrow(() -> new IllegalArgumentException("Sesi bimbingan tidak ditemukan."));

        boolean hasStatusInput = statusSesi != null && !statusSesi.isBlank();
        String targetStatus = normalizeStatus(statusSesi);
        String cleanCatatan = (catatanBimbingan == null || catatanBimbingan.isBlank())
            ? null
            : catatanBimbingan.trim();

        if (!hasStatusInput && cleanCatatan == null) {
            throw new IllegalArgumentException("statusSesi atau catatanBimbingan wajib diisi.");
        }

        if (targetStatus == null) {
            targetStatus = existing.statusSesi();
        }

        if ("CANCELLED".equals(existing.statusSesi())) {
            if (!"CANCELLED".equals(targetStatus) || cleanCatatan != null) {
                throw new IllegalStateException("Sesi yang sudah dibatalkan tidak dapat diberi catatan atau diubah statusnya.");
            }
            throw new IllegalStateException("Sesi ini sudah dibatalkan sebelumnya.");
        }

        if ("CANCELLED".equals(targetStatus)) {
            if (requesterMemberId != null && !requesterMemberId.equals(existing.idMember())) {
                throw new IllegalStateException("Member tidak berhak membatalkan sesi ini.");
            }
            if ("COMPLETED".equals(existing.statusSesi())) {
                throw new IllegalStateException("Sesi yang sudah selesai tidak dapat dibatalkan.");
            }
        }

        boolean updated = cleanCatatan != null
            ? sesiDao.updateProgress(idSesi, cleanCatatan, targetStatus)
            : sesiDao.updateStatus(idSesi, targetStatus);

        if (!updated) {
            throw new IllegalStateException("Gagal memperbarui sesi bimbingan.");
        }

        return sesiDao.findById(idSesi)
            .orElseThrow(() -> new IllegalStateException("Sesi tidak ditemukan setelah update."));
    }

    public Optional<PersonalCoachDao.CoachRow> getCoachSesiTerdekat(int idMember) throws SQLException {
        ensureMemberExists(idMember);
        return coachDao.findCoachSesiTerdekatByMember(idMember);
    }

    public List<SesiBimbinganDao.SesiRow> getRiwayatMember(int idMember) throws SQLException {
        return sesiDao.findByMember(idMember);
    }

    public List<SesiBimbinganDao.SesiRow> getRiwayatMember(int idMember, Integer idCoach) throws SQLException {
        if (idCoach == null) {
            return getRiwayatMember(idMember);
        }
        return sesiDao.findByMemberAndCoach(idMember, idCoach);
    }

    private void ensureMemberExists(int idMember) throws SQLException {
        if (idMember <= 0 || memberBmiDao.findById(idMember).isEmpty()) {
            throw new IllegalArgumentException("Member tidak ditemukan.");
        }
    }

    private static String normalizeStatus(String statusSesi) {
        if (statusSesi == null || statusSesi.isBlank()) {
            return null;
        }
        String normalized = statusSesi.trim().toUpperCase(Locale.ROOT);
        if (!STATUS_SESI_VALID.contains(normalized)) {
            throw new IllegalArgumentException("statusSesi tidak valid. Pilihan: SCHEDULED, COMPLETED, CANCELLED.");
        }
        return normalized;
    }
}
