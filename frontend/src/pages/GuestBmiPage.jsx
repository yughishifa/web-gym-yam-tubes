import React, { useState } from "react";
import "../styles/gymYamPages.css";

function hitungKategoriBmi(beratKg, tinggiCm) {
  const tinggiM = tinggiCm / 100;
  const nilai = beratKg / (tinggiM * tinggiM);
  const bmi = Number(nilai.toFixed(1));

  if (bmi < 18.5) {
    return { bmi: bmi.toFixed(1), kategori: "Kurang", badgeClass: "gy-badge-kurang" };
  }
  if (bmi < 25) {
    return { bmi: bmi.toFixed(1), kategori: "Normal", badgeClass: "gy-badge-normal" };
  }
  if (bmi < 30) {
    return { bmi: bmi.toFixed(1), kategori: "Gemuk", badgeClass: "gy-badge-gemuk" };
  }
  return { bmi: bmi.toFixed(1), kategori: "Obesitas", badgeClass: "gy-badge-obesitas" };
}

export default function GuestBmiPage({ onNavigate }) {
  const [beratKg, setBeratKg] = useState("70");
  const [tinggiCm, setTinggiCm] = useState("175");
  const [hasil, setHasil] = useState(() => hitungKategoriBmi(70, 175));
  const [error, setError] = useState("");

  const handleNavigate = (path) => {
    if (typeof onNavigate === "function") {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const berat = parseFloat(beratKg);
    const tinggi = parseFloat(tinggiCm);

    if (Number.isNaN(berat) || Number.isNaN(tinggi) || berat <= 0 || tinggi <= 0) {
      setError("Masukkan berat badan dan tinggi badan yang valid (lebih dari 0).");
      return;
    }

    setError("");
    setHasil(hitungKategoriBmi(berat, tinggi));
  };

  return (
    <div className="gy-guest-page">
      <header className="gy-navbar">
        <span className="gy-brand" onClick={() => handleNavigate("/")}>
          GYM YAM
        </span>
        <div className="gy-nav-actions">
          <button
            type="button"
            className="gy-btn gy-btn-outline"
            onClick={() => handleNavigate("/login")}
          >
            Masuk
          </button>
          <button
            type="button"
            className="gy-btn gy-btn-primary"
            onClick={() => handleNavigate("/register")}
          >
            Daftar
          </button>
        </div>
      </header>

      <main className="gy-guest-container">
        <h1 className="gy-page-title">Kalkulator BMI</h1>
        <p className="gy-page-subtitle">
          Hitung BMI kamu secara cepat. Hasil tidak disimpan. Daftar untuk menyimpan riwayat.
        </p>

        <section className="gy-bmi-grid">
          <div className="gy-card">
            <h2 className="gy-card-title">Input Data</h2>
            <form onSubmit={handleSubmit}>
              <div className="gy-field">
                <label htmlFor="guest-berat" className="gy-label">
                  Berat Badan (kg)
                </label>
                <input
                  id="guest-berat"
                  type="number"
                  step="any"
                  min="1"
                  className="gy-input"
                  value={beratKg}
                  onChange={(e) => setBeratKg(e.target.value)}
                  placeholder="Contoh: 70"
                />
              </div>

              <div className="gy-field">
                <label htmlFor="guest-tinggi" className="gy-label">
                  Tinggi Badan (cm)
                </label>
                <input
                  id="guest-tinggi"
                  type="number"
                  step="any"
                  min="1"
                  className="gy-input"
                  value={tinggiCm}
                  onChange={(e) => setTinggiCm(e.target.value)}
                  placeholder="Contoh: 175"
                />
              </div>

              {error && <p className="gy-form-error">{error}</p>}

              <button type="submit" className="gy-btn gy-btn-primary gy-btn-full">
                Hitung BMI
              </button>
            </form>
          </div>

          <div className="gy-card">
            <h2 className="gy-card-title">Hasil</h2>
            <div className="gy-result-value">{hasil.bmi}</div>
            <span className={`gy-badge ${hasil.badgeClass}`}>{hasil.kategori}</span>
            <p className="gy-meta-text">
              Kategori BMI: Kurang &lt; 18.5 | Normal 18.5-24.9 | Gemuk 25-29.9 | Obesitas &gt;= 30
            </p>
            <p className="gy-meta-text">
              Rumus: berat (kg) / (tinggi (m) x tinggi (m))
            </p>
          </div>
        </section>

        <section className="gy-cta-banner">
          <div>
            <h2 className="gy-cta-title">Ingin menyimpan riwayat BMI?</h2>
            <p className="gy-cta-subtitle">
              Daftar sebagai member untuk melihat riwayat perhitungan kamu.
            </p>
          </div>
          <button
            type="button"
            className="gy-btn gy-btn-primary gy-cta-btn"
            onClick={() => handleNavigate("/register")}
          >
            Daftar Sekarang
          </button>
        </section>
      </main>
    </div>
  );
}