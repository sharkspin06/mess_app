import { createContext, useContext, useReducer, useRef, useMemo, useEffect } from 'react'
import { MOCK_USERS, AUTO_REPLIES, createSeedMessages } from '../data/mockData'
import { convKey } from '../utils'

/* ─── localStorage helpers ─── */
const LS = {
  get: (k, fb = null) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb } catch { return fb } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
}

/* ─── Initial state ─── */
function applyTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
}

function init() {
  const currentUser    = LS.get('zc_user')
  const registeredUsers = LS.get('zc_reg_users', [])
  const messages       = LS.get('zc_messages', {})
  const contacts       = currentUser ? LS.get(`zc_contacts_${currentUser.id}`, []) : []
  const darkMode       = LS.get('zc_dark', false)
  applyTheme(darkMode)
  return {
    currentUser,
    registeredUsers,
    allUsers: [...MOCK_USERS, ...registeredUsers],
    contacts,
    messages,
    darkMode,
    currentChatId:    null,
    isMobileChatOpen: false,
    showProfileModal: false,
    contactModalUser: null,
    lightboxImage:    null,
    toast:            null,
  }
}

/* ─── Reducer ─── */
function reducer(state, action) {
  switch (action.type) {

    case 'LOGIN': {
      const user     = action.user
      const saved    = LS.get(`zc_contacts_${user.id}`, [])
      const contacts = action.seedContacts
        ? [...new Set([...saved, ...action.seedContacts])]
        : saved
      if (action.seedContacts) LS.set(`zc_contacts_${user.id}`, contacts)
      LS.set('zc_user', user)
      const messages = action.seedMessages
        ? { ...state.messages, ...action.seedMessages }
        : state.messages
      if (action.seedMessages) LS.set('zc_messages', messages)
      return { ...state, currentUser: user, contacts, messages }
    }

    case 'LOGOUT':
      LS.set('zc_user', null)
      return { ...init(), currentUser: null }

    case 'REGISTER': {
      const user     = action.user
      const newReg   = [...state.registeredUsers, user]
      const msgs     = { ...state.messages, ...action.seedMessages }
      const contacts = action.seedContacts || []
      LS.set('zc_reg_users', newReg)
      LS.set('zc_user', user)
      LS.set('zc_messages', msgs)
      LS.set(`zc_contacts_${user.id}`, contacts)
      return {
        ...state,
        currentUser: user,
        registeredUsers: newReg,
        allUsers: [...MOCK_USERS, ...newReg],
        contacts,
        messages: msgs,
      }
    }

    case 'ADD_MSG': {
      const { msg } = action
      const key   = convKey(msg.senderId, msg.receiverId)
      const prev  = state.messages[key] || []
      // If this is an incoming message and the chat with the sender is open → mark as read instantly
      const isIncoming = msg.receiverId === state.currentUser?.id
      const chatIsOpen = state.currentChatId === msg.senderId
      const finalMsg   = isIncoming && chatIsOpen ? { ...msg, status: 'read' } : msg
      const updated = { ...state.messages, [key]: [...prev, finalMsg] }
      LS.set('zc_messages', updated)
      return { ...state, messages: updated }
    }

    case 'UPDATE_MSG': {
      const { key, msgId, updates } = action
      const msgs    = (state.messages[key] || []).map(m => m.id === msgId ? { ...m, ...updates } : m)
      const updated = { ...state.messages, [key]: msgs }
      LS.set('zc_messages', updated)
      return { ...state, messages: updated }
    }

    case 'ADD_CONTACT': {
      const c = [...new Set([...state.contacts, action.userId])]
      LS.set(`zc_contacts_${state.currentUser.id}`, c)
      return { ...state, contacts: c }
    }

    case 'REMOVE_CONTACT': {
      const c = state.contacts.filter(id => id !== action.userId)
      LS.set(`zc_contacts_${state.currentUser.id}`, c)
      return { ...state, contacts: c }
    }

    case 'UPDATE_PROFILE': {
      const updated = { ...state.currentUser, ...action.data }
      LS.set('zc_user', updated)
      const newReg = state.registeredUsers.map(u => u.id === updated.id ? updated : u)
      if (!updated.isMock) LS.set('zc_reg_users', newReg)
      const newAll = state.allUsers.map(u => u.id === updated.id ? updated : u)
      return { ...state, currentUser: updated, registeredUsers: newReg, allUsers: newAll }
    }

    case 'SET_CHAT': {
      const { id } = action
      const uid = state.currentUser?.id
      const key = uid ? convKey(uid, id) : null
      const conv = key ? (state.messages[key] || []) : []
      // Mark all unread messages from this contact as read
      const markedConv = conv.map(m =>
        m.receiverId === uid && m.status !== 'read' ? { ...m, status: 'read' } : m
      )
      const changed = markedConv.some((m, i) => m !== conv[i])
      const newMessages = changed ? { ...state.messages, [key]: markedConv } : state.messages
      if (changed) LS.set('zc_messages', newMessages)
      return { ...state, currentChatId: id, isMobileChatOpen: true, messages: newMessages }
    }
    case 'CLOSE_CHAT':
      return { ...state, isMobileChatOpen: false }

    case 'SHOW_PROFILE':  return { ...state, showProfileModal: true }
    case 'HIDE_PROFILE':  return { ...state, showProfileModal: false }
    case 'SHOW_LIGHTBOX': return { ...state, lightboxImage: action.src }
    case 'HIDE_LIGHTBOX': return { ...state, lightboxImage: null }
    case 'SHOW_CONTACT':  return { ...state, contactModalUser: action.user }
    case 'HIDE_CONTACT':  return { ...state, contactModalUser: null }
    case 'SET_TOAST':     return { ...state, toast: action.msg }
    case 'TOGGLE_DARK': {
      const dark = !state.darkMode
      LS.set('zc_dark', dark)
      applyTheme(dark)
      return { ...state, darkMode: dark }
    }

    default: return state
  }
}

/* ─── Context ─── */
const Ctx = createContext(null)

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, init)
  const ref = useRef(state)
  ref.current = state

  const actions = useMemo(() => {

    function toast(msg, ms = 2500) {
      dispatch({ type: 'SET_TOAST', msg })
      setTimeout(() => dispatch({ type: 'SET_TOAST', msg: null }), ms)
    }

    function makeMsg(senderId, receiverId, content, type = 'text') {
      return {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        senderId, receiverId, content, type,
        status: 'sent',
        createdAt: new Date().toISOString(),
      }
    }

    return {
      toast,

      login(identifier, password) {
        const user = ref.current.allUsers.find(
          u => (u.phone === identifier || u.username === identifier) && u.password === password
        )
        if (!user) throw new Error('Invalid phone number or password')
        // Seed any missing mock conversations (preserves real user chats)
        const allMsgs  = ref.current.messages
        const mockIds  = ['mock_alice', 'mock_bob', 'mock_carol', 'mock_dave']
        const missing  = mockIds.filter(mid => {
          const k = [user.id, mid].sort().join('|')
          return !allMsgs[k] || allMsgs[k].length < 2
        })
        let seedMessages = null
        if (missing.length > 0) {
          const full = createSeedMessages(user.id, user.username)
          seedMessages = {}
          missing.forEach(mid => {
            const k = [user.id, mid].sort().join('|')
            if (full[k]) seedMessages[k] = full[k]
          })
        }
        // Seed missing mock contacts
        const savedContacts  = LS.get(`zc_contacts_${user.id}`, [])
        const mockContacts   = ['mock_alice', 'mock_bob', 'mock_carol', 'mock_dave'].filter(id => id !== user.id)
        const missingContacts = mockContacts.filter(id => !savedContacts.includes(id))
        const seedContacts    = missingContacts.length > 0 ? mockContacts : null
        dispatch({ type: 'LOGIN', user, seedMessages, seedContacts })
      },

      register(username, phone, password) {
        const s = ref.current
        if (!username || !phone || !password) throw new Error('All fields are required')
        if (!/^[a-zA-Z0-9_ ]{2,30}$/.test(username)) throw new Error('Name must be 2-30 characters')
        const cleanPhone = phone.replace(/\D/g, '')
        if (cleanPhone.length < 7) throw new Error('Enter a valid phone number')
        if (s.allUsers.find(u => u.phone === cleanPhone)) throw new Error('Phone number already registered')
        if (s.allUsers.find(u => u.username.toLowerCase() === username.toLowerCase())) throw new Error('Name already taken')

        const user = {
          id: `u_${Date.now()}`,
          username, phone: cleanPhone, password,
          avatar: null,
          statusText: 'Hey there! I am using ZapChat.',
          isOnline: true,
          isMock: false,
        }

        // Seed full conversations + contacts with all mock users
        const seedMessages = createSeedMessages(user.id, user.username)
        const seedContacts = ['mock_alice', 'mock_bob', 'mock_carol', 'mock_dave']
        dispatch({ type: 'REGISTER', user, seedMessages, seedContacts })
      },

      logout() { dispatch({ type: 'LOGOUT' }) },

      sendMessage(toId, content, type = 'text') {
        const { currentUser, allUsers } = ref.current
        const key = convKey(currentUser.id, toId)
        const msg = makeMsg(currentUser.id, toId, content, type)
        dispatch({ type: 'ADD_MSG', msg })

        // Simulate delivered after 900ms
        setTimeout(() => dispatch({ type: 'UPDATE_MSG', key, msgId: msg.id, updates: { status: 'delivered' } }), 900)

        // If mock user → mark read + auto-reply
        const receiver = allUsers.find(u => u.id === toId)
        if (receiver?.isMock) {
          setTimeout(() => dispatch({ type: 'UPDATE_MSG', key, msgId: msg.id, updates: { status: 'read' } }), 2200)

          const delay = 2800 + Math.random() * 2000
          setTimeout(() => {
            const reply = makeMsg(toId, currentUser.id,
              AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)])
            dispatch({ type: 'ADD_MSG', msg: reply })
          }, delay)
        }
      },

      toggleDark()           { dispatch({ type: 'TOGGLE_DARK' }) },
      addContact(userId)     { dispatch({ type: 'ADD_CONTACT', userId }); toast('Contact added!') },
      removeContact(userId)  { dispatch({ type: 'REMOVE_CONTACT', userId }); toast('Contact removed') },
      updateProfile(data)    { dispatch({ type: 'UPDATE_PROFILE', data }); toast('Profile saved!') },
      setCurrentChat(id)     { dispatch({ type: 'SET_CHAT', id }) },
      closeChat()            { dispatch({ type: 'CLOSE_CHAT' }) },
      showProfile()          { dispatch({ type: 'SHOW_PROFILE' }) },
      hideProfile()          { dispatch({ type: 'HIDE_PROFILE' }) },
      showLightbox(src)      { dispatch({ type: 'SHOW_LIGHTBOX', src }) },
      hideLightbox()         { dispatch({ type: 'HIDE_LIGHTBOX' }) },
      showContact(user)      { dispatch({ type: 'SHOW_CONTACT', user }) },
      hideContact()          { dispatch({ type: 'HIDE_CONTACT' }) },
    }
  }, []) // dispatch is stable

  return <Ctx.Provider value={{ state, ...actions }}>{children}</Ctx.Provider>
}

export function useApp() { return useContext(Ctx) }
