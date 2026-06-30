import { useState, useEffect, useRef } from 'react'
import { X, Camera, LogOut, MessageCircle, Moon, Sun } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatRelativeTime } from '../utils'
import Avatar from './Avatar'

/* ══════════════════════════════════════
   My Profile Modal
══════════════════════════════════════ */
function ProfileModal() {
  const { state, hideProfile, updateProfile, logout, toggleDark } = useApp()
  const { currentUser, darkMode } = state

  const [username, setUsername]   = useState(currentUser.username)
  const [statusText, setStatus]   = useState(currentUser.statusText || '')
  const avatarInputRef = useRef(null)

  useEffect(() => {
    setUsername(currentUser.username)
    setStatus(currentUser.statusText || '')
  }, [currentUser])

  function handleSave() {
    if (!username.trim()) return
    updateProfile({ username: username.trim(), statusText: statusText.trim() })
    hideProfile()
  }

  function handleAvatarChange(e) {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return
    if (file.size > 5 * 1024 * 1024) { alert('Max 5MB'); return }
    const reader = new FileReader()
    reader.onload = ev => updateProfile({ avatar: ev.target.result })
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && hideProfile()}>
      <div className="modal-card">
        <div className="modal-header">
          <button className="modal-close" onClick={hideProfile}><X size={15} /></button>
          <div className="modal-avatar-big" onClick={() => avatarInputRef.current?.click()}>
            {currentUser.avatar
              ? <img src={currentUser.avatar} alt="" />
              : currentUser.username.charAt(0).toUpperCase()
            }
            <div className="avatar-edit-overlay"><Camera size={22} color="#fff" /></div>
          </div>
          <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
          <h3>{currentUser.username}</h3>
          <p>{currentUser.phone ? `📱 ${currentUser.phone}` : ''}</p>
        </div>

        <div className="modal-body">
          <div className="modal-field">
            <label>Display Name</label>
            <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Your name" />
          </div>
          <div className="modal-field">
            <label>Status</label>
            <input value={statusText} onChange={e => setStatus(e.target.value)} placeholder="What's on your mind?" />
          </div>
          <div className="dark-mode-row">
            <span className="dark-mode-label">
              {darkMode ? <Moon size={15} style={{ display:'inline', marginRight:6 }} /> : <Sun size={15} style={{ display:'inline', marginRight:6 }} />}
              {darkMode ? 'Dark Mode' : 'Light Mode'}
            </span>
            <label className="toggle-switch">
              <input type="checkbox" checked={darkMode} onChange={toggleDark} />
              <span className="slider" />
            </label>
          </div>
          <button className="btn-save" onClick={handleSave}>Save Changes</button>
          <button className="btn-logout" onClick={() => { hideProfile(); logout() }}>
            <LogOut size={14} style={{ display: 'inline', marginRight: 6 }} />Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════
   Contact Profile Modal
══════════════════════════════════════ */
function ContactModal() {
  const { state, hideContact, setCurrentChat, addContact, removeContact } = useApp()
  const { contactModalUser, contacts } = state
  if (!contactModalUser) return null

  const u = contactModalUser
  const isContact = contacts.includes(u.id)

  function startChat() {
    hideContact()
    setCurrentChat(u.id)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && hideContact()}>
      <div className="modal-card contact-modal-card">
        <div className="modal-header">
          <button className="modal-close" onClick={hideContact}><X size={15} /></button>
          <div className="modal-avatar-big" style={{ cursor: 'default' }}>
            {u.avatar ? <img src={u.avatar} alt="" /> : u.username.charAt(0).toUpperCase()}
          </div>
          <h3>{u.username}</h3>
          <p>{u.isOnline ? '🟢 Online' : `Last seen ${formatRelativeTime(u.lastSeen)}`}</p>
        </div>

        <div className="modal-body">
          {u.statusText && (
            <div className="contact-info-row">
              <span style={{ color: 'var(--text-2)', fontSize: '.8rem', fontStyle: 'italic' }}>"{u.statusText}"</span>
            </div>
          )}

          <button className="btn-save" onClick={startChat}>
            <MessageCircle size={15} style={{ display: 'inline', marginRight: 6 }} />
            Send Message
          </button>

          <button
            className="btn-logout"
            style={{ background: isContact ? '#fff5f5' : 'var(--primary-light)', color: isContact ? 'var(--danger)' : 'var(--primary)' }}
            onClick={() => { isContact ? removeContact(u.id) : addContact(u.id) }}
          >
            {isContact ? '✕ Remove Contact' : '+ Add to Contacts'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════
   Image Lightbox
══════════════════════════════════════ */
function Lightbox() {
  const { state, hideLightbox } = useApp()
  const { lightboxImage } = state
  if (!lightboxImage) return null

  return (
    <div className="lightbox-overlay" onClick={hideLightbox}>
      <img src={lightboxImage} alt="Preview" onClick={e => e.stopPropagation()} />
      <button className="lightbox-close" onClick={hideLightbox}><X size={18} /></button>
    </div>
  )
}

/* ══════════════════════════════════════
   Toast notification
══════════════════════════════════════ */
function Toast() {
  const { state } = useApp()
  const { toast } = state
  if (!toast) return null
  return <div className="toast">{toast}</div>
}

/* ══════════════════════════════════════
   Root Modals component
══════════════════════════════════════ */
export default function Modals() {
  const { state } = useApp()
  const { showProfileModal, contactModalUser, lightboxImage } = state

  return (
    <>
      {showProfileModal  && <ProfileModal />}
      {contactModalUser  && <ContactModal />}
      {lightboxImage     && <Lightbox />}
      <Toast />
    </>
  )
}
