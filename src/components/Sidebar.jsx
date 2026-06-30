import { useState, useMemo } from 'react'
import { Search, Users, MessageSquare, Moon, Sun, Phone, Settings, Bell, Building2, Camera, LogOut, Shield, Star, HelpCircle, ChevronRight, Pencil, MessageCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { convKey, formatTime } from '../utils'
import Avatar from './Avatar'

export default function Sidebar() {
  const { state, setCurrentChat, showProfile, addContact, removeContact, showContact, toggleDark, logout } = useApp()
  const { currentUser, allUsers, contacts, messages, currentChatId, darkMode } = state

  const [tab, setTab]         = useState('chats')
  const [query, setQuery]     = useState('')

  /* ── Total unread count across all conversations ── */
  const totalUnread = useMemo(() => {
    return Object.values(messages).reduce((sum, msgs) =>
      sum + msgs.filter(m => m.receiverId === currentUser.id && m.status !== 'read').length, 0)
  }, [messages, currentUser.id])

  /* ── Build conversation list from messages ── */
  const conversations = useMemo(() => {
    const seen = new Map()
    Object.entries(messages).forEach(([key, msgs]) => {
      if (!msgs.length) return
      const [a, b] = key.split('|')
      const otherId = a === currentUser.id ? b : a
      if (otherId === currentUser.id) return
      const lastMsg = msgs[msgs.length - 1]
      const unread  = msgs.filter(m => m.senderId !== currentUser.id && m.status !== 'read').length
      if (!seen.has(otherId) || new Date(lastMsg.createdAt) > new Date(seen.get(otherId).lastMsg.createdAt)) {
        seen.set(otherId, { otherId, lastMsg, unread })
      }
    })
    return [...seen.values()]
      .map(c => ({ ...c, user: allUsers.find(u => u.id === c.otherId) }))
      .filter(c => c.user)
      .sort((a, b) => new Date(b.lastMsg.createdAt) - new Date(a.lastMsg.createdAt))
  }, [messages, allUsers, currentUser.id])

  /* ── Contact list ── */
  const contactUsers = useMemo(
    () => contacts.map(id => allUsers.find(u => u.id === id)).filter(Boolean)
             .sort((a, b) => a.username.localeCompare(b.username)),
    [contacts, allUsers]
  )

  /* ── Search ── */
  const searchResults = useMemo(() => {
    if (!query.trim() || query.length < 2) return []
    const q = query.toLowerCase()
    return allUsers.filter(u =>
      u.id !== currentUser.id &&
      (u.username.toLowerCase().includes(q) || (u.phone || '').includes(q))
    )
  }, [query, allUsers, currentUser.id])

  const isSearching = query.length >= 2

  function openChat(user) {
    setCurrentChat(user.id)
  }

  function previewText(msg) {
    if (!msg) return ''
    if (msg.type === 'image') return '📷 Photo'
    return msg.content.length > 45 ? msg.content.slice(0, 45) + '…' : msg.content
  }

  return (
    <div className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <Avatar user={currentUser} size={40} onClick={showProfile} />
        <span className="app-title">ZapChat</span>
        <button className="icon-btn" onClick={toggleDark} title={darkMode ? 'Light mode' : 'Dark mode'}>
          {darkMode ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>

      {/* Search bar */}
      <div className="search-wrap">
        <div className="search-inner">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search or find users…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
      </div>


      {/* Content */}
      <div className="list-area">

        {/* ─ Search Results ─ */}
        {isSearching && (
          searchResults.length === 0
            ? <div className="empty-state"><Search size={44} /><p>No users found for "{query}"</p></div>
            : searchResults.map(u => {
                const isContact = contacts.includes(u.id)
                return (
                  <div key={u.id} className="search-item" onClick={() => openChat(u)}>
                    <div className="avatar-wrap">
                      <Avatar user={u} size={46} />
                      {u.isOnline && <div className="online-badge" />}
                    </div>
                    <div className="search-item-info">
                      <div className="search-item-name">{u.username}</div>
                      <div className="search-item-sub">{u.statusText}</div>
                    </div>
                    <button
                      className={`tag-btn ${isContact ? 'added' : 'add'}`}
                      onClick={e => { e.stopPropagation(); isContact ? removeContact(u.id) : addContact(u.id) }}
                    >
                      {isContact ? 'Added ✓' : '+ Add'}
                    </button>
                  </div>
                )
              })
        )}

        {/* ─ Chats Tab ─ */}
        {!isSearching && tab === 'chats' && (
          conversations.length === 0
            ? <div className="empty-state">
                <MessageSquare size={48} />
                <p>No chats yet.<br/>Search for users to start talking!</p>
              </div>
            : conversations.map(({ user, lastMsg, unread }) => (
                <div
                  key={user.id}
                  className={`conv-item ${currentChatId === user.id ? 'active' : ''}`}
                  onClick={() => openChat(user)}
                >
                  <div className="avatar-wrap">
                    <Avatar user={user} size={50} />
                    {user.isOnline && <div className="online-badge" />}
                  </div>
                  <div className="conv-info">
                    <div className="conv-top">
                      <span className="conv-name">{user.username}</span>
                      <span className="conv-time">{formatTime(lastMsg?.createdAt)}</span>
                    </div>
                    <div className="conv-bottom">
                      <span className="conv-preview">{previewText(lastMsg)}</span>
                      {unread > 0 && <span className="unread-badge">{unread}</span>}
                    </div>
                  </div>
                </div>
              ))
        )}

        {/* ─ Communities (Contacts) Tab ─ */}
        {!isSearching && tab === 'communities' && (
          contactUsers.length === 0
            ? <div className="empty-state">
                <Users size={48} />
                <p>No contacts yet.<br/>Search for users and add them.</p>
              </div>
            : contactUsers.map(u => (
                <div key={u.id} className="conv-item" onClick={() => openChat(u)}>
                  <div className="avatar-wrap">
                    <Avatar user={u} size={50} />
                    {u.isOnline && <div className="online-badge" />}
                  </div>
                  <div className="conv-info">
                    <div className="conv-top"><span className="conv-name">{u.username}</span></div>
                    <div className="conv-preview">{u.statusText}</div>
                  </div>
                  <button
                    className="tag-btn added"
                    style={{ fontSize: '.72rem' }}
                    onClick={e => { e.stopPropagation(); showContact(u) }}
                  >
                    View
                  </button>
                </div>
              ))
        )}

        {/* ─ Updates Tab ─ */}
        {!isSearching && tab === 'updates' && (
          <div className="empty-state">
            <Bell size={48} />
            <p style={{ fontWeight: 700, marginBottom: 6 }}>Updates</p>
            <p style={{ fontSize: '.82rem' }}>Status updates from your contacts will appear here.</p>
          </div>
        )}

        {/* ─ Calls Tab ─ */}
        {!isSearching && tab === 'calls' && (
          <div className="empty-state">
            <Phone size={48} />
            <p style={{ fontWeight: 700, marginBottom: 6 }}>Calls</p>
            <p style={{ fontSize: '.82rem' }}>Your recent calls will show up here.</p>
          </div>
        )}

        {/* ─ Settings Tab ─ */}
        {!isSearching && tab === 'settings' && (
          <div className="settings-view">

            {/* Profile hero */}
            <div className="sv-profile">
              <div className="sv-avatar" onClick={showProfile}>
                {currentUser.avatar
                  ? <img src={currentUser.avatar} alt="" />
                  : currentUser.username.charAt(0).toUpperCase()
                }
                <div className="sv-avatar-edit"><Camera size={13} /></div>
              </div>
              <h2 className="sv-name">{currentUser.username}</h2>
              {currentUser.phone && <p className="sv-phone">+{currentUser.phone}</p>}
            </div>

            {/* Quick action buttons */}
            <div className="sv-actions">
              <button className="sv-action-btn" onClick={showProfile}>
                <Pencil size={20} /><span>Edit</span>
              </button>
              <button className="sv-action-btn" onClick={toggleDark}>
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                <span>{darkMode ? 'Light' : 'Dark'}</span>
              </button>
              <button className="sv-action-btn" onClick={() => setTab('chats')}>
                <MessageCircle size={20} /><span>Chats</span>
              </button>
              <button className="sv-action-btn sv-logout" onClick={logout}>
                <LogOut size={20} /><span>Sign Out</span>
              </button>
            </div>

            {/* Status bio */}
            <div className="sv-bio-section">
              <p className="sv-bio-label">Status</p>
              <p className="sv-bio">{currentUser.statusText || 'No status set'}</p>
            </div>

            {/* Options */}
            <div className="sv-options">
              <div className="sv-option">
                <Bell size={20} />
                <span>Notifications</span>
                <ChevronRight size={16} className="sv-chevron" />
              </div>
              <div className="sv-option">
                <Shield size={20} />
                <span>Privacy &amp; Security</span>
                <ChevronRight size={16} className="sv-chevron" />
              </div>
              <div className="sv-option">
                <Star size={20} />
                <span>Starred Messages</span>
                <span className="sv-opt-val">None</span>
                <ChevronRight size={16} className="sv-chevron" />
              </div>
              <div className="sv-option">
                <Search size={20} />
                <span>Chat Search</span>
                <ChevronRight size={16} className="sv-chevron" />
              </div>
              <div className="sv-option">
                <HelpCircle size={20} />
                <span>Help &amp; Support</span>
                <ChevronRight size={16} className="sv-chevron" />
              </div>
            </div>

            <p className="sv-version">ZapChat v1.0.0</p>
          </div>
        )}

      </div>

      {/* ── Bottom Navigation ── */}
      <nav className="bottom-nav">
        {[
          { key: 'updates',     icon: <Bell size={22} />,         label: 'Updates' },
          { key: 'calls',       icon: <Phone size={22} />,        label: 'Calls' },
          { key: 'communities', icon: <Building2 size={22} />,    label: 'Contacts' },
          { key: 'chats',       icon: <MessageSquare size={22} />,label: 'Chats',   badge: totalUnread },
          { key: 'settings',    icon: <Settings size={22} />,     label: 'Settings' },
        ].map(({ key, icon, label, badge }) => (
          <button
            key={key}
            className={`bottom-nav-item ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            <span className="bnav-icon-wrap">
              {icon}
              {badge > 0 && <span className="bnav-badge">{badge > 99 ? '99+' : badge}</span>}
            </span>
            <span className="bnav-label">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
