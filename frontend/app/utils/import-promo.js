// The server rechecks the authenticated owner and final import state before issuing an offer.
export function getImportPromoSubject(session) {
  if (session?.status !== 'completed' || session.rollback_status || session.rollback?.status) return ''
  // Synchronous execution returns result counters; polling returns the session snapshot.
  const successful = Number(session.successful_rows ?? (Number(session.created_rows || 0) + Number(session.updated_rows || 0)))
  if (!Number.isFinite(successful) || successful <= 0) return ''
  const subject = String(session.id || session.session_id || '')
  return /^[A-Za-z0-9_-]{1,64}$/.test(subject) ? subject : ''
}
