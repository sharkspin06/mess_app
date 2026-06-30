import { useState, useMemo } from 'react'
import { Search, Users, MessageSquare, Moon, Sun, Phone, Settings, Bell, Building2, LogOut, Star, HelpCircle, ChevronRight, List, Megaphone, Monitor, Lock, Database, UserPlus, QrCode, Key, UserCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { convKey, formatTime } from '../utils'
import Avatar from './Avatar'

export default function Sidebar() {
  const { state, setCurrentChat, showProfile, addContact, removeContact, showContact, toggleDark, logout } = useApp()
  const { currentUser, allUsers, contacts, messages, currentChatId, darkMode } = state

  const [tab, setTab]           = useState('chats')
  const [query, setQuery]       = useState('')
  const [settingsQuery, setSettingsQuery] = useState('')

  /* settings search helper – true if any label matches current query */
  const show = (...labels) => !settingsQuery.trim() ||
    labels.some(l => l.toLowerCase().includes(settingsQuery.trim().toLowerCase()))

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

            {/* Title */}
            <div className="sv-titlebar"><h3>Settings</h3></div>

            {/* Search bar */}
            <div className="sv-searchbar">
              <Search size={14} />
              <input type="text" placeholder="Search" value={settingsQuery}
                onChange={e => setSettingsQuery(e.target.value)} />
              {settingsQuery && (
                <button className="sv-search-clear" onClick={() => setSettingsQuery('')}>✕</button>
              )}
            </div>

            {/* Profile card */}
            {show('profile', currentUser.username, currentUser.phone || '') && (
              <div className="sv-profile-card" onClick={showProfile}>
                <div className="sv-pc-avatar">
                  {currentUser.avatar
                    ? <img src={currentUser.avatar} alt="" />
                    : currentUser.username.charAt(0).toUpperCase()}
                </div>
                <div className="sv-pc-info">
                  <strong>{currentUser.username}</strong>
                  <p>{currentUser.statusText || 'Hey there! I am using ZapChat'}</p>
                </div>
                <span className="sv-pc-qr"><QrCode size={18} /></span>
              </div>
            )}

            {/* Section 1 – Avatar */}
            {show('avatar') && (
              <div className="sv-section">
                <div className="sv-row" onClick={showProfile}>
                  <span className="sv-row-icon"><UserCircle size={20} /></span>
                  <span className="sv-row-label">Avatar</span>
                  <ChevronRight size={15} className="sv-chevron" />
                </div>
              </div>
            )}

            {/* Section 2 – Messaging tools */}
            {['list','broadcast messages','starred messages','linked devices'].some(l => show(l)) && (
              <div className="sv-section">
                {show('list') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><List size={20} /></span>
                    <span className="sv-row-label">List</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('broadcast messages') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><Megaphone size={20} /></span>
                    <span className="sv-row-label">Broadcast messages</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('starred messages') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><Star size={20} /></span>
                    <span className="sv-row-label">Starred messages</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('linked devices') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><Monitor size={20} /></span>
                    <span className="sv-row-label">Linked devices</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
              </div>
            )}

            {/* Section 3 – App settings */}
            {['account','privacy','chats','notifications','storage and data'].some(l => show(l)) && (
              <div className="sv-section">
                {show('account') && (
                  <div className="sv-row" onClick={showProfile}>
                    <span className="sv-row-icon"><Key size={20} /></span>
                    <span className="sv-row-label">Account</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('privacy') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><Lock size={20} /></span>
                    <span className="sv-row-label">Privacy</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('chats') && (
                  <div className="sv-row" onClick={() => setTab('chats')}>
                    <span className="sv-row-icon"><MessageSquare size={20} /></span>
                    <span className="sv-row-label">Chats</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('notifications') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><Bell size={20} /></span>
                    <span className="sv-row-label">Notifications</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('storage and data') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><Database size={20} /></span>
                    <span className="sv-row-label">Storage and data</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
              </div>
            )}

            {/* Section 4 – Help */}
            {['help','invite a friend'].some(l => show(l)) && (
              <div className="sv-section">
                {show('help') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><HelpCircle size={20} /></span>
                    <span className="sv-row-label">Help</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('invite a friend') && (
                  <div className="sv-row">
                    <span className="sv-row-icon"><UserPlus size={20} /></span>
                    <span className="sv-row-label">Invite a friend</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
              </div>
            )}

            {/* Also from Meta */}
            {['open instagram','open facebook','open threads'].some(l => show(l)) && (
              <div className="sv-section">
                <p className="sv-section-label">Also from Meta</p>
                {show('open instagram') && (
                  <div className="sv-row">
                    <span className="sv-brand-ic sv-instagram">IG</span>
                    <span className="sv-row-label">Open Instagram</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('open facebook') && (
                  <div className="sv-row">
                    <span className="sv-brand-ic sv-facebook">f</span>
                    <span className="sv-row-label">Open Facebook</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
                {show('open threads') && (
                  <div className="sv-row">
                    <span className="sv-brand-ic sv-threads">@</span>
                    <span className="sv-row-label">Open Threads</span>
                    <ChevronRight size={15} className="sv-chevron" />
                  </div>
                )}
              </div>
            )}

            {/* Log out */}
            {show('log out') && (
              <div className="sv-section">
                <div className="sv-row sv-row-logout" onClick={logout}>
                  <span className="sv-row-icon"><LogOut size={20} /></span>
                  <span className="sv-row-label">Log out</span>
                </div>
              </div>
            )}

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
