# Kontrak API & Data — Web Gym YAM

Dokumen ini menyamakan nama field, enum, dan alur status antara Java Backend (com.gymyam.*), Database (schema_gym_yam.sql), dan React Frontend.

## Role & Enum Acuan
- role: "GUEST" (UI saja) | "MEMBER" | "COACH" | "ADMIN"
- statusLangganan: "PENDING" | "ACTIVE" | "EXPIRED" | "CANCELLED"
- statusPembayaran: "PENDING" | "WAITING_VERIFICATION" | "VERIFIED" | "REJECTED"
- statusSesi: "SCHEDULED" | "COMPLETED" | "CANCELLED"

## Format Standar Respons
- Sukses:
{
  "success": true,
  "message": "OK",
  "data": {}
}
- Error:
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Pesan error yang jelas untuk UI"
}

## Header Auth (Setelah API Aktif)
- Endpoint publik: POST /api/bmi/guest, POST /api/auth/*, GET /api/packages
- Endpoint terproteksi: Authorization: Bearer <token>

## Endpoint & Payload Inti

### 1. Kalkulator BMI Guest (Tanpa Simpan Riwayat)
- POST /api/bmi/guest
  - Request: { "beratKg": 68.0, "tinggiCm": 170.0 }
  - Response data: { "nilaiBmi": 23.53, "kategori": "Normal", "saved": false }

### 2. Auth (Login / Register)
- POST /api/auth/login
  - Request: { "email": "...", "password": "..." }
  - Response data: { "idPengguna": 101, "idProfil": 21, "nama": "Rina", "email": "...", "role": "MEMBER", "noHp": "..." }
- POST /api/auth/register
  - Request: { "nama": "...", "email": "...", "password": "...", "noHp": "...", "jenisKelamin": "F" }
- Registrasi publik hanya membuat akun MEMBER; akun COACH dan ADMIN dibuat melalui pengelolaan internal/seeder.
- Logout saat ini menghapus sesi pengguna pada frontend; backend belum menyediakan endpoint logout atau token.

#### Akun demo lokal
- Role: ADMIN
- Email: `admin@gymyam.local`
- Password: `GymYam123!`
- Jalankan dari PowerShell di root repository:
  ```powershell
  Set-Location backend-java
  $sources = Get-ChildItem -Recurse src\main\java -Filter *.java | ForEach-Object { $_.FullName }
  javac -cp "lib\mysql-connector-j-26.10.0.jar" -d dist $sources
  java -cp "dist;lib\mysql-connector-j-26.10.0.jar" com.gymyam.config.SeedDemoAccount
  ```
- Akun ini hanya untuk demo lokal/tugas; jangan gunakan kredensial tersebut pada deployment publik.

### 3. BMI Member & Riwayat
- GET /api/member/bmi?memberId=1 -> BMI aktif member (dari tabel `member.beratKg/tinggiCm`): `{ "idMember": 1, "beratKg": 65.0, "tinggiCm": 170.0, "nilaiBmi": 22.49, "kategori": "Normal", "jenisKelamin": "L" }`.
- PATCH (atau PUT) /api/member/bmi -> Request: `{ "memberId": 1, "beratKg": 65.0, "tinggiCm": 170.0 }` -> Menetapkan BMI aktif member di tabel `member` dan otomatis memasukkannya ke `bmi_record` hanya jika ukuran berat & tinggi tersebut belum pernah tersimpan (tidak menduplikat baris yang baru disimpan ke riwayat). Response: `BmiSummary` terbaru (dipakai ulang oleh Dashboard Member).
- GET /api/bmi/riwayat?memberId=1 -> Daftar riwayat dari tabel `bmi_record` (terbaru dulu), field: `idBmi, idMember, beratKg, tinggiCm, nilaiBmi, kategori, tanggalHitung`.
- POST /api/bmi/riwayat -> Request: `{ "memberId": 1, "beratKg": 65.0, "tinggiCm": 170.0 }` -> Menyimpan hasil ke `bmi_record` saja (dedup terhadap baris riwayat terakhir dengan ukuran sama) tanpa mengubah BMI aktif di tabel `member`.
- DELETE /api/bmi/riwayat?idBmi=1&memberId=1 -> Menghapus baris riwayat BMI milik member tersebut.

### 4. Paket Membership, Langganan & Pembayaran
- GET /api/packages -> List paket (Bronze, Silver, Gold) dengan idPaket, namaPaket, harga, durasiHari, aktif.
- POST /api/memberships/subscribe -> Request: { "memberId": 1, "paketId": 1 } -> Membuat langganan PENDING dan pembayaran WAITING_VERIFICATION secara transaksional (ditolak jika masih ada pembayaran WAITING_VERIFICATION).
- GET /api/memberships/active?memberId=1 -> Langganan aktif member.
- GET /api/memberships/history?memberId=1 -> Riwayat seluruh langganan member dari tabel langganan (terbaru dulu), field: idLangganan, idMember, idPaket, namaPaket, harga, durasiHari, tanggalMulai, tanggalSelesai, statusLangganan.
- GET /api/payments?memberId=1&status=WAITING_VERIFICATION -> Daftar pembayaran dari database (tanpa memberId untuk semua pembayaran, status opsional). Field: idPembayaran, idMember, idAdmin, idLangganan, namaMember, idPaket, namaPaket, jumlahBayar, tanggalBayar, statusBayar, statusLangganan.

### 5. Personal Coach & Sesi Bimbingan
- GET /api/coaches -> List coach dari database (`idCoach, idPengguna, nama, spesialisasi, bio, ketersediaan`), nama diambil dari `pengguna.nama`.
- GET /api/member/coach?memberId=1 -> Coach dari sesi bimbingan milik member pada tabel `sesi_bimbingan` yang **hanya berstatus `SCHEDULED`** (sesi `COMPLETED` dan `CANCELLED` tidak pernah ditampilkan sebagai Coach Saya). Aturan pemilihan: (1) prioritas sesi `SCHEDULED` yang belum lewat (`tanggalSesi >= NOW()`) yang paling dekat dengan waktu sekarang (`ORDER BY tanggalSesi ASC, idSesi ASC LIMIT 1`); (2) bila tidak ada sesi `SCHEDULED` mendatang, fallback ke sesi `SCHEDULED` yang sudah lewat (`tanggalSesi < NOW()`) yang paling baru (`ORDER BY tanggalSesi DESC, idSesi DESC LIMIT 1`) untuk sesi lewat yang belum ditandai selesai. Response `data`: `CoachRow` atau `null` bila member tidak punya sesi `SCHEDULED` sama sekali (frontend menampilkan `"Belum dipilih"`). Endpoint ini juga dipakai untuk prefill default coach di halaman Jadwal Sesi. Kolom `member.idCoach` sudah dihapus; `PUT` / `PATCH` / `POST` ke endpoint ini mengembalikan HTTP 405.
- GET /api/coach/profile?coachId=2 -> Profil coach.
- PATCH / PUT /api/coach/profile -> Request: `{ "coachId": 2, "spesialisasi": "...", "bio": "...", "ketersediaan": true }`.
- PATCH / PUT /api/coach/availability -> Request: `{ "coachId": 2, "ketersediaan": true }`.
- GET /api/coach/members?coachId=2 -> Daftar member yang memiliki sesi bimbingan dengan coach tersebut (`idMember, idPengguna, nama, email, noHp, jenisKelamin, beratKg, tinggiCm, totalSesi, sesiTerakhir`).
- GET /api/bimbingan/riwayat?memberId=1&coachId=2 -> Daftar sesi bimbingan milik member (urut `tanggalSesi DESC, idSesi DESC`). Parameter `coachId` opsional: bila diisi hanya sesi milik pasangan `memberId` dan `coachId` tersebut yang dikembalikan (dipakai Riwayat Catatan di sisi coach agar tidak membocorkan catatan sesi dengan coach lain), sedangkan tanpa `coachId` tetap mengembalikan semua sesi milik member (dipakai Jadwal Sesi sisi member). `coachId` non-positif/tidak valid ditolak HTTP 400. Field: `idSesi, idMember, idCoach, tanggalSesi, catatanBimbingan, statusSesi, catatanAwal, namaCoach`.
- POST /api/bimbingan/sesi -> Request: `{ "memberId": 1, "coachId": 2, "tanggalSesi": "2026-12-23T10:00:00", "catatanAwal": "Target latihan" }` -> Membuat sesi baru berstatus `SCHEDULED` (`catatanAwal` disimpan terpisah dari `catatanBimbingan`). `tanggalSesi` wajib format ISO lokal (`yyyy-MM-ddTHH:mm` atau `yyyy-MM-ddTHH:mm:ss`). Ditolak jika coach tidak tersedia. Response HTTP 201 berisi `SesiRow`.
- PATCH / PUT /api/bimbingan/sesi -> Simpan catatan coach tanpa mengubah status: `{ "idSesi": 1, "catatanBimbingan": "..." }` (mempertahankan `statusSesi` saat ini; sesi `SCHEDULED` tetap `SCHEDULED` dan `catatanAwal` tetap utuh). Menandai sesi selesai hanya lewat permintaan eksplisit: `{ "idSesi": 1, "statusSesi": "COMPLETED" }` (opsional disertai `catatanBimbingan`; tanpa `catatanBimbingan` catatan coach sebelumnya tetap tersimpan). Pembatalan oleh member: `{ "idSesi": 1, "memberId": 1, "statusSesi": "CANCELLED" }` (menerima `status` sebagai alias `statusSesi`; member hanya boleh membatalkan sesi `SCHEDULED` miliknya sendiri; `CANCELLED` tidak mewajibkan catatan). Sesi yang sudah `CANCELLED` tidak dapat diberi catatan atau diubah ke status lain (HTTP 400), dan request kosong tanpa `statusSesi` maupun `catatanBimbingan` ditolak HTTP 400. Response: `SesiRow` terbaru.

### 6. Verifikasi Pembayaran & Master Data (Admin)
- GET /api/payments atau GET /api/admin/payments?status=WAITING_VERIFICATION -> Daftar pembayaran dari tabel pembayaran.
- PATCH /api/payments/verify -> Request: { "pembayaranId": 12, "adminId": 1, "disetujui": true } -> Mengubah statusBayar menjadi VERIFIED atau REJECTED dan mengisi tanggalVerifikasi. Jika disetujui, langganan dari pembelian terverifikasi terbaru (berdasarkan tanggalBayar, lalu idPembayaran terbesar) menjadi ACTIVE dengan durasi penuh mulai hari ini dan langganan ACTIVE lain menjadi EXPIRED; pembayaran lama yang disetujui setelah ada pembelian lebih baru tidak menggantikan paket aktif. Jika ditolak, langganan PENDING terkait menjadi CANCELLED. Juga mendukung PATCH /api/admin/payments/{id}/verify dengan { "adminId": 1, "approved": true }.
