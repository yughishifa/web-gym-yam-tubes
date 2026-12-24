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
  - Response data: { "token": "...", "user": { "idPengguna": 101, "nama": "Rina", "role": "MEMBER" } }
- POST /api/auth/register
  - Request: { "nama": "...", "email": "...", "password": "...", "noHp": "...", "jenisKelamin": "F" }

### 3. BMI Member & Riwayat
- POST /api/member/bmi
  - Request: { "beratKg": 65.0, "tinggiCm": 170.0 }
- GET /api/member/bmi/history
  - Response data: [{ "idBmi": 1, "beratKg": 65.0, "tinggiCm": 170.0, "nilaiBmi": 22.49, "kategori": "Normal", "tanggalHitung": "2026-12-21T22:00:00" }]

### 4. Paket Membership, Langganan & Pembayaran
- GET /api/packages -> List paket (Bronze, Silver, Gold) dengan idPaket, namaPaket, harga, durasiHari, aktif.
- POST /api/subscriptions -> Request: { "idPaket": 1 } -> Status awal PENDING.
- POST /api/payments -> Request: { "idLangganan": 1, "metodePembayaran": "QRIS", "buktiUrl": "..." } -> Status WAITING_VERIFICATION.

### 5. Personal Coach & Sesi Bimbingan
- GET /api/coaches -> List coach (idCoach, nama, spesialisasi, tersedia, infoKetersediaan).
- POST /api/member/coach -> Request: { "idCoach": 2 }
- POST /api/coaching-sessions -> Request: { "idCoach": 2, "tanggalSesi": "2026-12-23T10:00:00" }
- PATCH /api/coaching-sessions/{id}/progress (Coach) -> Request: { "status": "COMPLETED", "catatanBimbingan": "..." }

### 6. Verifikasi Pembayaran & Master Data (Admin)
- GET /api/admin/payments?status=WAITING_VERIFICATION
- PATCH /api/admin/payments/{id}/verify -> Request: { "approved": true } (jika true, pembayaran jadi VERIFIED dan langganan aktif).
