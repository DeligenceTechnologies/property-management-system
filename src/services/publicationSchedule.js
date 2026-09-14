// Store UTC in Supabase; the form explicitly labels the browser's local timezone.
export function publicationForm(row) {
  const date = row.scheduled_at ? new Date(row.scheduled_at) : null
  const localDate = date
    ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : ''
  return {
    deliveryMode: row.scheduled_at ? 'later' : 'now',
    scheduledAt: localDate,
    visibleToTenant: row.scheduled_at ? true : row.visible_to_tenant,
  }
}

export function publicationValues(form) {
  if (form.deliveryMode === 'later') {
    const date = new Date(form.scheduledAt)
    if (!form.scheduledAt || !Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      return { error: new Error('Choose a future delivery date and time, or select Publish now.') }
    }
    return { values: { scheduled_at: date.toISOString(), visible_to_tenant: false } }
  }
  return { values: { scheduled_at: null, visible_to_tenant: form.visibleToTenant ?? true } }
}

export function publicationLabel(row) {
  return row.scheduled_at
    ? `Scheduled: ${new Date(row.scheduled_at).toLocaleString(undefined, { timeZoneName: 'short' })}`
    : row.visible_to_tenant ? 'Published' : 'Hidden'
}
