const SHORT_MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

export function formatRupiah(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 'Rp 0'
  return `Rp ${Math.round(num).toLocaleString('id-ID')}`
}

export function formatTanggalIndo(dateValue) {
  if (!dateValue) return '-'
  const raw = String(dateValue).trim()
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    const [, year, month, day] = match
    const monthLabel = SHORT_MONTHS_ID[Number(month) - 1]
    if (monthLabel) return `${day} ${monthLabel} ${year}`
  }

  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return raw
  return `${String(parsed.getDate()).padStart(2, '0')} ${SHORT_MONTHS_ID[parsed.getMonth()]} ${parsed.getFullYear()}`
}

export function formatPaymentCode(id) {
  if (typeof id === 'string' && id.startsWith('PAY-')) return id
  const num = Number(id)
  if (Number.isFinite(num)) return `PAY-${String(num).padStart(3, '0')}`
  return id ? `PAY-${id}` : '-'
}

function parseLocalDate(dateValue) {
  if (!dateValue) return null
  const match = String(dateValue).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  const parsed = new Date(dateValue)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function hitungProgressLangganan(tanggalMulai, tanggalSelesai, durasiHari) {
  const start = parseLocalDate(tanggalMulai)
  const end = parseLocalDate(tanggalSelesai)
  if (!start || !end) {
    return { totalHari: durasiHari || 0, sisaHari: 0, persentase: 0 }
  }

  const MS_PER_DAY = 1000 * 60 * 60 * 24
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const totalDariTanggal = Math.max(1, Math.round((end - start) / MS_PER_DAY))
  const totalHari = durasiHari > 0 ? durasiHari : totalDariTanggal
  const sisaHari = Math.max(0, Math.round((end - today) / MS_PER_DAY))
  const terpakai = Math.min(totalHari, Math.max(0, totalHari - sisaHari))
  const persentase = Math.min(100, Math.max(0, Math.round((terpakai / totalHari) * 100)))

  return { totalHari, sisaHari, persentase }
}

export function formatSessionCode(id) {
  if (typeof id === 'string' && id.startsWith('#SB-')) return id
  const num = Number(id)
  if (Number.isFinite(num)) return `#SB-${String(num).padStart(4, '0')}`
  return id ? `#SB-${id}` : '-'
}

export function formatJam(dateValue) {
  if (!dateValue) return '-'
  const raw = String(dateValue).trim()
  const match = raw.match(/T(\d{2}:\d{2})/) || raw.match(/\s(\d{2}:\d{2})/)
  if (match) return match[1]
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return '-'
  return `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`
}