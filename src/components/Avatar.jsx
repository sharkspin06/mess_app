import { getAvatarColor } from '../utils'

export default function Avatar({ user, size = 48, onClick }) {
  const color   = getAvatarColor(user?.username)
  const initial = (user?.username || '?').charAt(0).toUpperCase()
  const style   = { width: size, height: size, fontSize: size * 0.38, cursor: onClick ? 'pointer' : 'default' }

  return (
    <div className="avatar" style={{ ...style, background: color }} onClick={onClick}>
      {user?.avatar
        ? <img src={user.avatar} alt={user.username} />
        : initial
      }
    </div>
  )
}
