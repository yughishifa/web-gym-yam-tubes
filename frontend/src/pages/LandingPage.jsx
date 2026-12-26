const FEATURES = [
  {
    number: '01',
    title: 'Membership lebih mudah',
    description: 'Lihat pilihan paket dan kelola langganan dalam satu tempat.',
  },
  {
    number: '02',
    title: 'Bimbingan personal',
    description: 'Terhubung dengan coach dan pantau jadwal latihanmu.',
  },
  {
    number: '03',
    title: 'Progres terpantau',
    description: 'Kelola aktivitas gym dan langkah kebugaranmu dengan praktis.',
  },
]

export default function LandingPage({ onShowLogin, onShowRegister }) {
  return (
    <main className="gy-landing">
      <header className="gy-landing-header">
        <a className="gy-landing-brand" href="#home" aria-label="GYM YAM beranda">
          <span className="gy-landing-mark">GY</span>
          <span>GYM YAM</span>
        </a>
        <nav className="gy-landing-nav" aria-label="Navigasi utama">
          <button type="button" className="gy-landing-login" onClick={onShowLogin}>
            Login
          </button>
          <button type="button" className="gy-btn gy-btn--primary" onClick={onShowRegister}>
            Register
          </button>
        </nav>
      </header>

      <section id="home" className="gy-landing-hero">
        <div className="gy-landing-copy">
          <p className="gy-landing-eyebrow">YOUR FITNESS, YOUR WAY</p>
          <h1 className="gy-landing-title">
            Mulai perjalanan fitmu <span>dari sini.</span>
          </h1>
          <p className="gy-landing-description">
            Pilih membership, temukan coach, dan jaga progres latihanmu bersama GYM YAM.
          </p>
          <div className="gy-landing-actions">
            <button type="button" className="gy-btn gy-btn--primary" onClick={onShowRegister}>
              Gabung sekarang
            </button>
            <button type="button" className="gy-landing-text-button" onClick={onShowLogin}>
              Sudah punya akun? Login
            </button>
          </div>
          <p className="gy-landing-note">Pendaftaran akun baru tersedia untuk member.</p>
        </div>

        <div className="gy-landing-visual" aria-label="Ringkasan layanan Gym YAM">
          <div className="gy-landing-visual-glow" />
          <div className="gy-landing-visual-label">TRAIN WITH PURPOSE</div>
          <div className="gy-landing-orbit gy-landing-orbit--outer" />
          <div className="gy-landing-orbit gy-landing-orbit--inner" />
          <div className="gy-landing-visual-center">
            <span className="gy-landing-center-mark">GY</span>
            <span>MOVE BETTER</span>
          </div>
          <div className="gy-landing-float gy-landing-float--top">
            <span className="gy-landing-float-dot" />
            Membership
          </div>
          <div className="gy-landing-float gy-landing-float--bottom">
            <span className="gy-landing-float-dot gy-landing-float-dot--green" />
            Personal coach
          </div>
        </div>
      </section>

      <section className="gy-landing-features" aria-labelledby="landing-features-title">
        <div className="gy-landing-section-heading">
          <p className="gy-landing-eyebrow">SEMUA YANG KAMU BUTUHKAN</p>
          <h2 id="landing-features-title">Latihan jadi lebih terarah</h2>
        </div>
        <div className="gy-landing-feature-grid">
          {FEATURES.map((feature) => (
            <article className="gy-landing-feature" key={feature.number}>
              <span className="gy-landing-feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="gy-landing-footer">
        <span>GYM YAM</span>
        <span>Bangun kebiasaan sehat, satu latihan dalam satu waktu.</span>
      </footer>
    </main>
  )
}
