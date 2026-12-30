    package com.gymyam.model;

    import java.time.LocalDateTime;

    public class SesiBimbingan {
        private int idSesi;
        private Member member;
        private PersonalCoach coach;
        private LocalDateTime tanggalSesi;
        private String catatanBimbingan;

        public SesiBimbingan(int idSesi, Member member, PersonalCoach coach, LocalDateTime tanggalSesi) {
            this.idSesi = idSesi;
            this.member = member;
            this.coach = coach;
            this.tanggalSesi = tanggalSesi;
        }

        public void catatProgress(String catatan) {
            this.catatanBimbingan = catatan;
        }

        public int getIdSesi() { return idSesi; }
        public Member getMember() { return member; }
        public PersonalCoach getCoach() { return coach; }
        public LocalDateTime getTanggalSesi() { return tanggalSesi; }
        public String getCatatanBimbingan() { return catatanBimbingan; }
    }