CREATE TABLE pengguna (
    idPengguna INT PRIMARY KEY AUTO_INCREMENT,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    no_hp VARCHAR(20),
    role ENUM('MEMBER', 'COACH', 'ADMIN') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE member (
    idMember INT PRIMARY KEY AUTO_INCREMENT,
    idPengguna INT NOT NULL UNIQUE,
    beratKg DECIMAL(5,2) NULL,
    tinggiCm DECIMAL(5,2) NULL,
    jenisKelamin VARCHAR(15),
    FOREIGN KEY (idPengguna) REFERENCES pengguna(idPengguna)
);

CREATE TABLE personal_coach (
    idCoach INT PRIMARY KEY AUTO_INCREMENT,
    idPengguna INT NOT NULL UNIQUE,
    spesialisasi VARCHAR(100) NOT NULL,
    bio TEXT,
    ketersediaan BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (idPengguna) REFERENCES pengguna(idPengguna)
);

CREATE TABLE admin (
    idAdmin INT PRIMARY KEY AUTO_INCREMENT,
    idPengguna INT NOT NULL UNIQUE,
    FOREIGN KEY (idPengguna) REFERENCES pengguna(idPengguna)
);

CREATE TABLE bmi_record (
    idBmi INT PRIMARY KEY AUTO_INCREMENT,
    idMember INT NOT NULL,
    beratKg DECIMAL(5,2) NOT NULL,
    tinggiCm DECIMAL(5,2) NOT NULL,
    nilaiBmi DECIMAL(4,2) NOT NULL,
    kategori VARCHAR(30) NOT NULL,
    tanggalHitung TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (idMember) REFERENCES member(idMember)
);

CREATE TABLE paket_membership (
    idPaket INT PRIMARY KEY AUTO_INCREMENT,
    namaPaket VARCHAR(50) NOT NULL,
    harga DECIMAL(12,2) NOT NULL,
    durasiHari INT NOT NULL
);

CREATE TABLE langganan (
    idLangganan INT PRIMARY KEY AUTO_INCREMENT,
    idMember INT NOT NULL,
    idPaket INT NOT NULL,
    tanggalMulai DATE NULL,
    tanggalSelesai DATE NULL,
    statusLangganan ENUM('PENDING', 'ACTIVE', 'EXPIRED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    FOREIGN KEY (idMember) REFERENCES member(idMember),
    FOREIGN KEY (idPaket) REFERENCES paket_membership(idPaket)
);

CREATE TABLE pembayaran (
    idPembayaran INT PRIMARY KEY AUTO_INCREMENT,
    idMember INT NOT NULL,
    idLangganan INT NULL,
    idAdmin INT NULL,
    jumlahBayar DECIMAL(12,2) NOT NULL,
    tanggalBayar TIMESTAMP NULL,
    tanggalVerifikasi TIMESTAMP NULL,
    statusBayar ENUM('UNPAID', 'WAITING_VERIFICATION', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'UNPAID',
    buktiPembayaran VARCHAR(255) NULL,
    FOREIGN KEY (idMember) REFERENCES member(idMember),
    FOREIGN KEY (idLangganan) REFERENCES langganan(idLangganan),
    FOREIGN KEY (idAdmin) REFERENCES admin(idAdmin)
);

CREATE TABLE sesi_bimbingan (
    idSesi INT PRIMARY KEY AUTO_INCREMENT,
    idMember INT NOT NULL,
    idCoach INT NOT NULL,
    tanggalSesi DATETIME NOT NULL,
    catatanBimbingan TEXT,
    statusSesi ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    catatanAwal TEXT NULL,
    FOREIGN KEY (idMember) REFERENCES member(idMember),
    FOREIGN KEY (idCoach) REFERENCES personal_coach(idCoach)
);