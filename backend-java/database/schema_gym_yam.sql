CREATE TABLE pengguna (
    id_pengguna INT PRIMARY KEY AUTO_INCREMENT,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    no_hp VARCHAR(20),
    role ENUM('MEMBER', 'COACH', 'ADMIN') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE member (
    id_member INT PRIMARY KEY AUTO_INCREMENT,
    id_pengguna INT NOT NULL UNIQUE,
    jenis_kelamin VARCHAR(15),
    id_coach_terpilih INT NULL,
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna)
);

CREATE TABLE personal_coach (
    id_coach INT PRIMARY KEY AUTO_INCREMENT,
    id_pengguna INT NOT NULL UNIQUE,
    spesialisasi VARCHAR(100) NOT NULL,
    bio TEXT,
    info_ketersediaan VARCHAR(150),
    tersedia BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna)
);

ALTER TABLE member
    ADD CONSTRAINT fk_member_coach FOREIGN KEY (id_coach_terpilih) REFERENCES personal_coach(id_coach);

CREATE TABLE admin (
    id_admin INT PRIMARY KEY AUTO_INCREMENT,
    id_pengguna INT NOT NULL UNIQUE,
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna)
);

CREATE TABLE bmi_record (
    id_bmi INT PRIMARY KEY AUTO_INCREMENT,
    id_member INT NOT NULL,
    berat_kg DECIMAL(5,2) NOT NULL,
    tinggi_cm DECIMAL(5,2) NOT NULL,
    nilai_bmi DECIMAL(4,2) NOT NULL,
    kategori VARCHAR(30) NOT NULL,
    tanggal_hitung TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_member) REFERENCES member(id_member)
);

CREATE TABLE paket_membership (
    id_paket INT PRIMARY KEY AUTO_INCREMENT,
    nama_paket VARCHAR(50) NOT NULL,
    harga DECIMAL(12,2) NOT NULL,
    durasi_hari INT NOT NULL,
    aktif BOOLEAN DEFAULT TRUE
);

CREATE TABLE langganan (
    id_langganan INT PRIMARY KEY AUTO_INCREMENT,
    id_member INT NOT NULL,
    id_paket INT NOT NULL,
    tanggal_mulai DATE NULL,
    tanggal_selesai DATE NULL,
    status_langganan ENUM('PENDING', 'ACTIVE', 'EXPIRED') DEFAULT 'PENDING',
    FOREIGN KEY (id_member) REFERENCES member(id_member),
    FOREIGN KEY (id_paket) REFERENCES paket_membership(id_paket)
);

CREATE TABLE pembayaran (
    id_pembayaran INT PRIMARY KEY AUTO_INCREMENT,
    id_langganan INT NOT NULL,
    id_admin_verifikator INT NULL,
    jumlah_bayar DECIMAL(12,2) NOT NULL,
    metode_pembayaran VARCHAR(40) NOT NULL,
    tanggal_bayar TIMESTAMP NULL,
    status_bayar ENUM('UNPAID', 'WAITING_VERIFICATION', 'VERIFIED', 'REJECTED') DEFAULT 'UNPAID',
    FOREIGN KEY (id_langganan) REFERENCES langganan(id_langganan),
    FOREIGN KEY (id_admin_verifikator) REFERENCES admin(id_admin)
);

CREATE TABLE sesi_bimbingan (
    id_sesi INT PRIMARY KEY AUTO_INCREMENT,
    id_member INT NOT NULL,
    id_coach INT NOT NULL,
    tanggal_sesi DATETIME NOT NULL,
    catatan_bimbingan TEXT,
    status ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED') DEFAULT 'SCHEDULED',
    FOREIGN KEY (id_member) REFERENCES member(id_member),
    FOREIGN KEY (id_coach) REFERENCES personal_coach(id_coach)
);