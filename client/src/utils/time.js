// Tomorrow at 9:00, formatted for <input type="datetime-local">
export function defaultTime() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
  d.setHours(9, 0, 0, 0)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}