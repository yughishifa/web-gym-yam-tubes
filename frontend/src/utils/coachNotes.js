export function buildPairNotes(rows, activeCoachId) {
  if (activeCoachId == null || activeCoachId === '') return []

  const list = Array.isArray(rows) ? rows : []
  const targetCoachId = Number(activeCoachId)
  if (!Number.isFinite(targetCoachId) || targetCoachId <= 0) return []

  const result = []

  for (const row of list) {
    if (!row || Number(row.idCoach) !== targetCoachId) continue
    const status = row.statusSesi || 'SCHEDULED'
    if (status === 'CANCELLED') continue

    const memberText = row.catatanAwal != null ? String(row.catatanAwal).trim() : ''
    if (memberText) {
      result.push({
        key: `member-${row.idSesi}`,
        idSesi: row.idSesi,
        jenis: 'MEMBER',
        label: 'Catatan Member',
        badgeClass: 'gy-badge--soft-waiting',
        teks: memberText,
        tanggal: row.tanggalSesi || '',
      })
    }

    const coachText = row.catatanBimbingan != null ? String(row.catatanBimbingan).trim() : ''
    if (coachText) {
      result.push({
        key: `coach-${row.idSesi}`,
        idSesi: row.idSesi,
        jenis: 'COACH',
        label: 'Catatan Coach',
        badgeClass: 'gy-badge--soft-scheduled',
        teks: coachText,
        tanggal: row.tanggalSesi || '',
      })
    }
  }

  return result
}
