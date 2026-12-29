import React from "react";
import "../styles/gymYamPages.css";

const DEFAULT_DASHBOARD_DATA = {
  nama: "Budi",
  statusLangganan: "Aktif",
  berlakuSampai: "s/d 12 Jan 2027",
  bmiTerakhir: "22.4",
  kategoriBmi: "Normal",
  namaCoach: "Rudi S.",
  spesialisasiCoach: "Kardio & Kekuatan",
  aktivitasTerbaru: [
    "Pembayaran paket Premium diverifikasi (2 hari lalu)",
    "Sesi bimbingan dengan Rudi S. (5 hari lalu)",
    "BMI diperbarui: 22.4 (Normal) (1 minggu lalu)",
  ],
};

function getStatusColorClass(status) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "AKTIF" || normalized === "ACTIVE") return "gy-kpi-green";
  if (normalized === "PENDING" || normalized === "MENUNGGU") return "gy-kpi-amber";
  return "gy-kpi-muted";
}

export default function MemberDashboardPage({ user, dashboardData, onNavigate }) {
  const data = {
    ...DEFAULT_DASHBOARD_DATA,
    ...(dashboardData || {}),
    nama: dashboardData?.nama || user?.nama || DEFAULT_DASHBOARD_DATA.nama,
  };

  const handleNavigate = (path) => {
    if (typeof onNavigate === "function") {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  return (
    <div className="gy-dash">
      <h2 className="gy-dash-greeting">Halo, {data.nama}</h2>
      <p className="gy-dash-subtitle">Selamat datang kembali di GYM YAM</p>

      <section className="gy-kpi-grid">
        <article className="gy-kpi-card">
          <p className="gy-kpi-label">Status Langganan</p>
          <p className={`gy-kpi-value ${getStatusColorClass(data.statusLangganan)}`}>
            {data.statusLangganan}
          </p>
          <p className="gy-kpi-note">{data.berlakuSampai}</p>
        </article>

        <article className="gy-kpi-card">
          <p className="gy-kpi-label">BMI Terakhir</p>
          <p className="gy-kpi-value gy-kpi-blue">{data.bmiTerakhir}</p>
          <p className="gy-kpi-note">Kategori: {data.kategoriBmi}</p>
        </article>

        <article className="gy-kpi-card">
          <p className="gy-kpi-label">Coach Saya</p>
          <p className="gy-kpi-value gy-kpi-blue">{data.namaCoach}</p>
          <p className="gy-kpi-note">{data.spesialisasiCoach}</p>
        </article>
      </section>

      <section>
        <h3 className="gy-section-title">Aksi Cepat</h3>
        <div className="gy-quick-actions">
          <button
            type="button"
            className="gy-btn gy-btn-primary gy-quick-btn"
            onClick={() => handleNavigate("/member/bmi")}
          >
            Hitung BMI
          </button>
          <button
            type="button"
            className="gy-btn gy-btn-outline gy-quick-btn"
            onClick={() => handleNavigate("/member/packages")}
          >
            Pilih Paket
          </button>
          <button
            type="button"
            className="gy-btn gy-btn-outline gy-quick-btn"
            onClick={() => handleNavigate("/member/payments")}
          >
            Bayar Sekarang
          </button>
        </div>
      </section>

      <section className="gy-activity-card">
        <h3 className="gy-section-title">Riwayat Aktivitas Terbaru</h3>
        {data.aktivitasTerbaru.length > 0 ? (
          <ul className="gy-activity-list">
            {data.aktivitasTerbaru.map((item, idx) => (
              <li key={idx}>- {item}</li>
            ))}
          </ul>
        ) : (
          <p className="gy-activity-empty">Belum ada aktivitas terbaru.</p>
        )}
      </section>
    </div>
  );
}