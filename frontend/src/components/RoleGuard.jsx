export default function RoleGuard({
  user,
  allowedRoles,
  children,
}) {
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
    </div>
  )
}