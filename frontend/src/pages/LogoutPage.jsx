export default function LogoutPage({ onReturnHome }) {
  return (
    <main className="gy-auth-page">
      <section className="gy-auth-card gy-auth-card--message" aria-labelledby="logout-title">
        <p className="gy-auth-brand">GYM YAM</p>
        <h1 id="logout-title" className="gy-auth-title">Kamu sudah keluar</h1>
        <p className="gy-auth-subtitle">Sesi akunmu sudah berakhir. Masuk kembali untuk melanjutkan.</p>
        <button className="gy-btn gy-btn--primary gy-btn--full" type="button" onClick={onReturnHome}>
          Kembali ke beranda
        </button>
      </section>
    </main>
  )
}
