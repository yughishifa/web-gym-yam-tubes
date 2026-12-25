export default function RoleGuard({
  user,
  allowedRoles,
  children,
  onUseDevMember,
  onUseDevAccount,
  devActionLabel = 'Pratinjau sebagai Member (Mode Dev)',
}) {
  const role = String(user?.role || '').toUpperCase()
  const isAllowed = Boolean(user && allowedRoles.includes(role))

  if (isAllowed) {
    return children
  }

  const devHandler = onUseDevAccount || onUseDevMember

  return (
    <div className="gy-state-box">
      <p className="gy-state-title">Akses Dibatasi</p>
      <p>
        {!user
          ? 'Silakan login terlebih dahulu untuk membuka halaman ini.'
          : `Role "${role}" tidak memiliki akses ke halaman ini.`}
      </p>
      {import.meta.env.DEV && devHandler && (
        <div className="gy-state-actions">
          <button
            type="button"
            className="gy-btn gy-btn--primary gy-btn--small"
            onClick={devHandler}
          >
            {devActionLabel}
          </button>
        </div>
      )}
    </div>
  )
}