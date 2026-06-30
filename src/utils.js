import { AVATAR_COLORS } from './data/mockData'

export function getAvatarColor(username = '') {
  const idx = (username.charCodeAt(0) || 0) % AVATAR_COLORS.length
  return AVATAR_COLORS[idx]
}

export function formatTime(dt) {
  if (!dt) return ''
  const d   = new Date(dt)
  const now = new Date()
  const diffMs   = now - d
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0 && d.getDate() === now.getDate())
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7)  return d.toLocaleDateString([], { weekday: 'short' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function formatDate(dt) {
  if (!dt) return ''
  const d   = new Date(dt)
  const now = new Date()
  const diffDays = Math.floor((now - d) / 86400000)
  if (diffDays === 0 && d.getDate() === now.getDate()) return 'Today'
  if (diffDays <= 1) return 'Yesterday'
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
}

export function formatRelativeTime(dt) {
  if (!dt) return 'a while ago'
  const diff = Date.now() - new Date(dt)
  const mins = Math.floor(diff / 60000)
  if (mins < 1)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)   return `${hrs}h ago`
  return formatDate(dt)
}

export function convKey(a, b) { return [a, b].sort().join('|') }
