import React, { useEffect, useState } from "react";
import { fetchBmiRiwayat, fetchMemberBmi } from "../services/bmiApi";
import { fetchMemberCoach, fetchMemberRiwayat } from "../services/coachApi";
import {
  fetchActiveSubscription,
  fetchMemberPayments,
  fetchSubscriptionHistory,
} from "../services/membershipApi";
import { formatJam, formatTanggalIndo } from "../utils/format";
import "../styles/gymYamPages.css";

const MOCK_DASHBOARD_DATA = {
  nama: "Budi",
  statusLangganan: "Aktif",
  berlakuSampai: "s/d 12 Jan 2027",
  bmiTerakhir: "22.4",
  kategoriBmi: "Normal",
  namaCoach: "Rudi S.",
  spesialisasiCoach: "Kardio & Kekuatan",
  aktivitasTerbaru: [
    "Pembayaran paket bulanan berhasil",
    "Sesi bimbingan dengan Coach Rudi selesai",
    "BMI diperbarui: 22.4 (Normal)",
  ],
};

const EMPTY_SNAPSHOT = {
  bmi: null,
  aktif: null,
  riwayatLangganan: [],
  coach: null,
  pembayaran: [],
  bmiRiwayat: [],
  sesi: [],
};

function getStatusColorClass(status) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "AKTIF" || normalized === "ACTIVE") return "gy-kpi-green";
  if (normalized === "PENDING" || normalized === "MENUNGGU") return "gy-kpi-amber";
  return "gy-kpi-muted";
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function toTimestamp(value) {
  if (!value) return 0;
  const raw = String(value).trim().replace(" ", "T");
  const normalized = raw.length <= 10 ? `${raw}T00:00:00` : raw;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

function formatTanggalJam(value) {
  if (!value) return "-";
  const raw = String(value).trim();
  const hasTime = /[T\s]\d{2}:\d{2}/.test(raw);
  return hasTime
    ? `${formatTanggalIndo(raw)} ${formatJam(raw)}`.trim()
    : formatTanggalIndo(raw);
}

function resolveSubscriptionDisplay(aktif, riwayatLangganan) {
  if (aktif && aktif.statusLangganan === "ACTIVE") {
    return {
      statusLangganan: "Aktif",
      berlakuSampai: aktif.tanggalSelesai
        ? `s/d ${formatTanggalIndo(aktif.tanggalSelesai)}`
        : "Paket sedang aktif",
    };
  }

  const history = [...toArray(riwayatLangganan)].sort(
    (a, b) => Number(b.idLangganan || 0) - Number(a.idLangganan || 0)
  );
  const pending = history.find((item) => item.statusLangganan === "PENDING");
  if (pending) {
    return {
      statusLangganan: "Menunggu",
      berlakuSampai: `Menunggu verifikasi paket ${pending.namaPaket || ""}`.trim(),
    };
  }

  const latest = history[0];
  if (latest) {
    const detail =
      latest.statusLangganan === "EXPIRED"
        ? `Paket ${latest.namaPaket || ""} telah berakhir`.trim()
        : latest.statusLangganan === "CANCELLED"
          ? `Pengajuan paket ${latest.namaPaket || ""} dibatalkan/ditolak`.trim()
          : "Belum ada paket aktif";
    return { statusLangganan: "Tidak Aktif", berlakuSampai: detail };
  }

  return { statusLangganan: "Tidak Aktif", berlakuSampai: "Belum ada paket aktif" };
}

function resolvePaymentStatusLabel(statusBayar) {
  switch (String(statusBayar || "").toUpperCase()) {
    case "VERIFIED":
      return "berhasil diverifikasi";
    case "REJECTED":
      return "ditolak";
    case "WAITING_VERIFICATION":
      return "menunggu verifikasi";
    default:
      return "dicatat";
  }
}

function resolveSessionStatusLabel(statusSesi) {
  switch (String(statusSesi || "SCHEDULED").toUpperCase()) {
    case "COMPLETED":
      return "Selesai";
    case "CANCELLED":
      return "Dibatalkan";
    default:
      return "Terjadwal";
  }
}

function buildActivities(snapshot) {
  const items = [];

  snapshot.bmiRiwayat.forEach((row) => {
    if (row?.nilaiBmi == null) return;
    items.push({
      key: `bmi-${row.idBmi ?? items.length}`,
      ts: toTimestamp(row.tanggalHitung),
      text: `BMI ${row.nilaiBmi} (${row.kategori || "-"}) tercatat`,
      waktu: formatTanggalJam(row.tanggalHitung),
    });
  });

  snapshot.pembayaran.forEach((row) => {
    const namaPaket = row?.namaPaket || "membership";
    items.push({
      key: `pay-${row.idPembayaran ?? items.length}`,
      ts: toTimestamp(row.tanggalBayar),
      text: `Pembayaran paket ${namaPaket} ${resolvePaymentStatusLabel(row.statusBayar)}`,
      waktu: row.tanggalBayar ? formatTanggalJam(row.tanggalBayar) : "-",
    });
  });

  snapshot.sesi.forEach((row) => {
    const coachName = row?.namaCoach || `Coach #${row.idCoach}`;
    items.push({
      key: `sesi-${row.idSesi ?? items.length}`,
      ts: toTimestamp(row.tanggalSesi),
      text: `Sesi bimbingan dengan ${coachName} (${resolveSessionStatusLabel(row.statusSesi)})`,
      waktu: formatTanggalJam(row.tanggalSesi),
    });
  });

  return items
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 5);
}

export default function MemberDashboardPage({
  user,
  dashboardData,
  onNavigate,
  memberId,
  useMock = false,
  bmiRefreshKey = 0,
}) {
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(false);
  const [partialError, setPartialError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const isBackendMode = !useMock && Boolean(memberId);

  useEffect(() => {
    if (useMock) return undefined;
    const handleFocus = () => setRefreshTick((prev) => prev + 1);
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [useMock]);

  useEffect(() => {
    let cancelled = false;

    if (!isBackendMode) {
      setSnapshot(EMPTY_SNAPSHOT);
      setPartialError("");
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    Promise.allSettled([
      fetchMemberBmi(memberId),
      fetchActiveSubscription(memberId),
      fetchSubscriptionHistory(memberId),
      fetchMemberCoach(memberId),
      fetchMemberPayments(memberId),
      fetchBmiRiwayat(memberId),
      fetchMemberRiwayat(memberId),
    ]).then((results) => {
      if (cancelled) return;

      const valueAt = (index, fallback) =>
        results[index].status === "fulfilled" ? results[index].value : fallback;
      const failedCount = results.filter((r) => r.status === "rejected").length;

      setSnapshot({
        bmi: valueAt(0, null),
        aktif: valueAt(1, null),
        riwayatLangganan: toArray(valueAt(2, [])),
        coach: valueAt(3, null),
        pembayaran: toArray(valueAt(4, [])),
        bmiRiwayat: toArray(valueAt(5, [])),
        sesi: toArray(valueAt(6, [])),
      });
      setPartialError(
        failedCount > 0
          ? "Sebagian data dashboard belum berhasil dimuat. Klik Muat Ulang untuk mencoba lagi."
          : ""
      );
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [isBackendMode, memberId, bmiRefreshKey, refreshTick]);

  const currentBmi =
    isBackendMode && Number(snapshot.bmi?.idMember) === Number(memberId) && snapshot.bmi?.nilaiBmi != null
      ? snapshot.bmi
      : null;

  const data = useMock
    ? { ...MOCK_DASHBOARD_DATA, ...(dashboardData || {}) }
    : {
        ...resolveSubscriptionDisplay(snapshot.aktif, snapshot.riwayatLangganan),
        bmiTerakhir: currentBmi ? String(currentBmi.nilaiBmi) : "-",
        kategoriBmi: currentBmi
          ? currentBmi.kategori || "-"
          : loading
            ? "Memuat..."
            : "Belum ada BMI aktif",
        namaCoach: snapshot.coach?.nama || "Belum dipilih",
        spesialisasiCoach: snapshot.coach
          ? snapshot.coach.spesialisasi || "Personal Coach"
          : "Pilih coach & buat jadwal sesi terlebih dahulu",
        aktivitasTerbaru: null,
      };

  const backendActivities = !useMock ? buildActivities(snapshot) : null;

  const handleNavigate = (path) => {
    if (typeof onNavigate === "function") {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  return (
    <div className="gy-dash">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "8px" }}>
        <div>
          <h2 className="gy-dash-greeting">Halo, {dashboardData?.nama || user?.nama || "Member"}</h2>
          <p className="gy-dash-subtitle">Selamat datang kembali di GYM YAM</p>
        </div>
        {!useMock && (
          <button
            type="button"
            className="gy-btn gy-btn-outline gy-quick-btn"
            style={{ padding: "6px 14px", fontSize: "13px" }}
            onClick={() => setRefreshTick((prev) => prev + 1)}
            disabled={loading}
          >
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        )}
      </div>

      {partialError && (
        <p className="gy-kpi-note" style={{ color: "#b45309", marginBottom: "12px" }}>
          {partialError}
        </p>
      )}

      <section className="gy-kpi-grid">
        <article
          className="gy-kpi-card"
          style={{ cursor: !useMock ? "pointer" : "default" }}
          onClick={() => handleNavigate("/member/packages")}
        >
          <p className="gy-kpi-label">Status Langganan</p>
          <p className={`gy-kpi-value ${getStatusColorClass(data.statusLangganan)}`}>
            {data.statusLangganan}
          </p>
          <p className="gy-kpi-note">{data.berlakuSampai}</p>
        </article>

        <article
          className="gy-kpi-card"
          style={{ cursor: !useMock ? "pointer" : "default" }}
          onClick={() => handleNavigate("/member/bmi")}
        >
          <p className="gy-kpi-label">BMI Terakhir</p>
          <p className="gy-kpi-value gy-kpi-blue">{data.bmiTerakhir}</p>
          <p className="gy-kpi-note">Kategori: {data.kategoriBmi}</p>
        </article>

        <article
          className="gy-kpi-card"
          style={{ cursor: !useMock ? "pointer" : "default" }}
          onClick={() => handleNavigate("/member/coach")}
        >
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
        {useMock ? (
          Array.isArray(data.aktivitasTerbaru) && data.aktivitasTerbaru.length > 0 ? (
            <ul className="gy-activity-list">
              {data.aktivitasTerbaru.map((item, idx) => (
                <li key={idx}>- {item}</li>
              ))}
            </ul>
          ) : (
            <p className="gy-activity-empty">Belum ada aktivitas terbaru.</p>
          )
        ) : backendActivities.length > 0 ? (
          <ul className="gy-activity-list">
            {backendActivities.map((item) => (
              <li key={item.key}>
                - {item.text} {item.waktu !== "-" ? `(${item.waktu})` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="gy-activity-empty">
            {loading ? "Memuat aktivitas..." : "Belum ada aktivitas tercatat."}
          </p>
        )}
      </section>
    </div>
  );
}
