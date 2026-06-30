import { useState, useRef, useEffect, useMemo } from 'react'
import { Paperclip, Send, ArrowLeft, Check, CheckCheck, ImageIcon, MessageCircle, Smile } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { convKey, formatDate, formatTime, formatRelativeTime } from '../utils'
import Avatar from './Avatar'

/* ── Status tick icon ── */
function StatusIcon({ status }) {
  if (status === 'read')      return <CheckCheck size={13} color="#53bdeb" />
  if (status === 'delivered') return <CheckCheck size={13} color="#aaa" />
  return <Check size={13} color="#aaa" />
}

/* ── Single message bubble ── */
function MessageBubble({ msg, isSent, onImageClick }) {
  const time = msg.createdAt ? msg.createdAt.substring(11, 16) : ''

  if (msg.type === 'image') {
    return (
      <div className={`msg-row ${isSent ? 'sent' : 'recv'}`}>
        <div className="bubble-img" onClick={() => onImageClick(msg.content)}>
          <img src={msg.content} alt="Sent image" loading="lazy" />
          <div className="img-meta">
            <span className="msg-time">{time}</span>
            {isSent && <StatusIcon status={msg.status} />}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`msg-row ${isSent ? 'sent' : 'recv'}`}>
      <div className="bubble">
        {msg.content}
        <div className="msg-meta">
          <span className="msg-time">{time}</span>
          {isSent && <StatusIcon status={msg.status} />}
        </div>
      </div>
    </div>
  )
}

const EMOJI_CATS = [
  { icon: '😊', list: ['😀','😁','😂','🤣','😊','😍','🥰','😘','😎','🤩','😏','😒','😢','😭','😡','🤔','😴','🤗','🥳','😬','🥺','😇','🤑','😤','🫡','🥴','😵','🤯','😩','😫'] },
  { icon: '👋', list: ['👍','👎','👏','🙌','🤝','✌️','🤞','👋','🫶','💪','🙏','🫂','✊','🤙','🤘','🖖','✋','🤚','🖐️','👐','🤲','🫵','💅','🦶','🦵','🦾','🦿','🤜','🤛','👊'] },
  { icon: '❤️', list: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','💕','💞','💓','💗','💖','💘','💝','❤️‍🔥','💔','❣️','💟','🫀','❤️‍🩹','🩷','🩵','🩶'] },
  { icon: '🎉', list: ['🎉','🎊','🎈','🔥','✨','⭐','🌟','💫','🎯','🏆','🥇','🎁','🎶','🎵','💯','🚀','⚡','🌈','🎮','👑','💎','🏅','🪄','🎨','🎭','📸','🎬','🎤','🎧','🎸'] },
  { icon: '🐱', list: ['🐶','🐱','🦋','🐝','🌸','🌹','🌻','🍀','☀️','🌙','🌊','🦄','🐧','🦊','🐼','🦁','🐯','🐮','🐸','🐙','🦈','🐳','🦅','🦚','🌴','🌵','🍄','🌺','🌍','⛄'] },
  { icon: '🍕', list: ['🍕','🍔','🍣','🍜','🍰','🎂','☕','🧋','🍺','🥂','🍎','🍓','🫐','🥑','🍩','🍦','🌮','🥗','🍱','🍛','🧁','🍫','🍿','🥤','🍷','🥐','🥞','🍳','🥩','🍙'] },
]

export default function ChatArea() {
  const { state, sendMessage, closeChat, showContact, showLightbox } = useApp()
  const { currentUser, allUsers, messages, currentChatId, isMobileChatOpen } = state

  const [text, setText]         = useState('')
  const [pendingImg, setPendingImg] = useState(null) // { dataUrl, fileName }
  const [isTyping, setIsTyping]   = useState(false)
  const [showEmoji, setShowEmoji] = useState(false)
  const [emojiCat, setEmojiCat]   = useState(0)

  const messagesEndRef  = useRef(null)
  const textareaRef     = useRef(null)
  const fileInputRef    = useRef(null)
  const emojiPickerRef  = useRef(null)

  const contactUser = useMemo(
    () => allUsers.find(u => u.id === currentChatId),
    [allUsers, currentChatId]
  )

  const chatMessages = useMemo(() => {
    if (!currentChatId) return []
    const key = convKey(currentUser.id, currentChatId)
    return messages[key] || []
  }, [messages, currentUser.id, currentChatId])

  /* Group messages by date for separators */
  const groupedMessages = useMemo(() => {
    const groups = []
    let lastDate = null
    chatMessages.forEach(msg => {
      const msgDate = msg.createdAt ? msg.createdAt.substring(0, 10) : ''
      if (msgDate !== lastDate) {
        groups.push({ type: 'date', date: msg.createdAt, key: 'sep_' + msgDate })
        lastDate = msgDate
      }
      groups.push({ type: 'msg', msg, key: msg.id })
    })
    return groups
  }, [chatMessages])

  /* Scroll to bottom when new messages arrive */
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages.length])

  /* Simulate typing indicator when mock user is about to reply */
  useEffect(() => {
    if (!currentChatId || !contactUser?.isMock) return
    const lastMsg = chatMessages[chatMessages.length - 1]
    if (!lastMsg || lastMsg.senderId !== currentUser.id) { setIsTyping(false); return }
    if (lastMsg.status === 'read') {
      setIsTyping(true)
      const t = setTimeout(() => setIsTyping(false), 3500)
      return () => clearTimeout(t)
    }
    setIsTyping(false)
  }, [chatMessages, currentChatId, contactUser, currentUser.id])

  /* Reset on chat change */
  useEffect(() => {
    setText(''); setPendingImg(null); setIsTyping(false); setShowEmoji(false)
    if (textareaRef.current) { textareaRef.current.style.height = '' }
  }, [currentChatId])

  /* Close emoji picker on outside click */
  useEffect(() => {
    if (!showEmoji) return
    function onDown(e) {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target)) setShowEmoji(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [showEmoji])

  function insertEmoji(emoji) {
    const ta = textareaRef.current
    if (!ta) { setText(t => t + emoji); return }
    const start = ta.selectionStart
    const end   = ta.selectionEnd
    const next  = text.slice(0, start) + emoji + text.slice(end)
    setText(next)
    setTimeout(() => {
      ta.focus()
      ta.setSelectionRange(start + emoji.length, start + emoji.length)
    }, 0)
  }

  function handleSend() {
    if (pendingImg) {
      sendMessage(currentChatId, pendingImg.dataUrl, 'image')
      setPendingImg(null)
      return
    }
    const msg = text.trim()
    if (!msg || !currentChatId) return
    sendMessage(currentChatId, msg, 'text')
    setText('')
    if (textareaRef.current) textareaRef.current.style.height = ''
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  function autoGrow(e) {
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
  }

  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    if (!file.type.startsWith('image/')) {
      alert('Only images are supported in this version.')
      return
    }
    if (file.size > 10 * 1024 * 1024) { alert('Image must be under 10MB'); return }
    const reader = new FileReader()
    reader.onload = ev => setPendingImg({ dataUrl: ev.target.result, fileName: file.name })
    reader.readAsDataURL(file)
  }

  /* ── Welcome screen ── */
  if (!currentChatId) {
    return (
      <div className="chat-area" style={{ display: 'flex' }}>
        <div className="chat-welcome">
          <div className="welcome-icon">
            <MessageCircle size={52} color="#fff" strokeWidth={1.5} />
          </div>
          <h2>Welcome to ZapChat</h2>
          <p>Search for users or select a chat from the list to get started.</p>
        </div>
      </div>
    )
  }

  const isOnline = contactUser?.isOnline
  const statusText = isOnline ? 'Online' : `Last seen ${formatRelativeTime(contactUser?.lastSeen || new Date(Date.now() - 3600000).toISOString())}`

  return (
    <div className="chat-area" style={{ display: 'flex' }}>

      {/* Header */}
      <div className="chat-header">
        <button className="back-btn icon-btn" onClick={closeChat}>
          <ArrowLeft size={22} />
        </button>
        <div className="avatar-wrap">
          <Avatar user={contactUser} size={40} onClick={() => showContact(contactUser)} />
          {isOnline && <div className="online-badge" />}
        </div>
        <div className="chat-contact" onClick={() => showContact(contactUser)}>
          <div className="c-name">{contactUser?.username}</div>
          <div className={`c-status ${isOnline ? 'online' : ''}`}>{statusText}</div>
        </div>
      </div>

      {/* File preview bar */}
      {pendingImg && (
        <div className="file-preview-bar">
          <img src={pendingImg.dataUrl} alt="" />
          <span className="file-preview-name">Ready to send</span>
          <button className="cancel-preview-btn" onClick={() => setPendingImg(null)}>✕</button>
        </div>
      )}

      {/* Messages */}
      <div className="messages-area">
        {groupedMessages.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-2)', margin: 'auto', padding: '40px 20px' }}>
            <p style={{ fontSize: '.88rem' }}>Say hello to <strong>{contactUser?.username}</strong>! 👋</p>
          </div>
        )}

        {groupedMessages.map(item => {
          if (item.type === 'date') {
            return (
              <div className="date-sep" key={item.key}>
                <span>{formatDate(item.date)}</span>
              </div>
            )
          }
          const isSent = item.msg.senderId === currentUser.id
          return (
            <MessageBubble
              key={item.key}
              msg={item.msg}
              isSent={isSent}
              onImageClick={showLightbox}
            />
          )
        })}

        {/* Typing indicator */}
        {isTyping && (
          <div className="msg-row recv typing-row">
            <div className="typing-dots">
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chat-input-wrap" ref={emojiPickerRef}>
        {/* Emoji picker panel */}
        {showEmoji && (
          <div className="emoji-picker">
            <div className="emoji-cat-tabs">
              {EMOJI_CATS.map((cat, i) => (
                <button key={i} className={`emoji-cat-tab ${emojiCat === i ? 'active' : ''}`}
                  onClick={() => setEmojiCat(i)}>{cat.icon}
                </button>
              ))}
            </div>
            <div className="emoji-grid">
              {EMOJI_CATS[emojiCat].list.map((em, i) => (
                <button key={i} className="emoji-btn" onClick={() => insertEmoji(em)}>{em}</button>
              ))}
            </div>
          </div>
        )}

        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button className="attach-btn" onClick={() => fileInputRef.current?.click()} title="Send image">
          {pendingImg ? <ImageIcon size={20} color="var(--primary)" /> : <Paperclip size={20} />}
        </button>
        <button className={`attach-btn ${showEmoji ? 'active' : ''}`} onClick={() => setShowEmoji(v => !v)} title="Emoji">
          <Smile size={20} color={showEmoji ? 'var(--primary)' : undefined} />
        </button>

        <div className="msg-input-box">
          <textarea
            ref={textareaRef}
            className="msg-textarea"
            rows={1}
            placeholder="Type a message…"
            value={text}
            onChange={e => setText(e.target.value)}
            onInput={autoGrow}
            onKeyDown={handleKeyDown}
          />
        </div>

        <button className="send-btn" onClick={handleSend}>
          <Send size={20} />
        </button>
      </div>
    </div>
  )
}
