import { useState } from 'react'

const MEMBER_MENUS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'bmi', label: 'Hitung BMI' },
  { key: 'paket', label: 'Paket Membership' },
  { key: 'langganan', label: 'Langganan Saya' },
  { key: 'pembayaran', label: 'Pembayaran' },
  { key: 'coach', label: 'Pilih Coach' },
  { key: 'jadwal', label: 'Jadwal Sesi' },
]

export default function MemberLayout({
  activeMenu,
  pageTitle,
  roleLabel = 'Member',
  onNavigate,
  onLogout,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleSelect(key) {
    setSidebarOpen(false)
    if (onNavigate) onNavigate(key)
  }

  return (
    <div className="gy-app">
      <aside className={`gy-sidebar ${sidebarOpen ? 'gy-sidebar--open' : ''}`}>
        <div className="gy-brand">GYM YAM</div>
        <nav className="gy-nav" aria-label="Menu Member">
          {MEMBER_MENUS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`gy-nav-item ${activeMenu === item.key ? 'gy-nav-item--active' : ''}`}
              onClick={() => handleSelect(item.key)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="gy-nav-item gy-nav-item--logout"
            onClick={() => {
              setSidebarOpen(false)
              if (onLogout) onLogout()
            }}
          >
            Keluar
          </button>
        </nav>
      </aside>

      <div className="gy-main">
        <header className="gy-topbar">
          <div className="gy-topbar-left">
            <button
              type="button"
              className="gy-menu-toggle"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Buka atau tutup menu"
            >
              Menu
            </button>
            <h1 className="gy-topbar-title">{pageTitle}</h1>
          </div>
          <span className="gy-role-pill">{roleLabel}</span>
        </header>

        <main className="gy-content">{children}</main>
      </div>
    </div>
  )
}