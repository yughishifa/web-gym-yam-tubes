export default function RoleGuard({ user, allowedRoles, children, onUseDevMember }) {
  const role = String(user?.role || '').toUpperCase()
  const isAllowed = Boolean(user && allowedRoles.includes(role))

  if (isAllowed) {
    return children
  }

  return (
    <div className="gy-state-box">
      <p className="gy-state-title">Akses Dibatasi</p>
      <p>
        {!user
          ? 'Silakan login terlebih dahulu untuk membuka halaman ini.'
          : `Role "${role}" tidak memiliki akses ke halaman ini.`}
      </p>
      {import.meta.env.DEV && onUseDevMember && (
        <div className="gy-state-actions">
          <button
            type="button"
            className="gy-btn gy-btn--primary gy-btn--small"
            onClick={onUseDevMember}
          >
            Pratinjau sebagai Member (Mode Dev)
          </button>
        </div>
      )}
    </div>
  )
}