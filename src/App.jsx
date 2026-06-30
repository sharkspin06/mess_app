import { AppProvider, useApp } from './context/AppContext'
import AuthPage from './components/AuthPage'
import Sidebar from './components/Sidebar'
import ChatArea from './components/ChatArea'
import Modals from './components/Modals'

function AppContent() {
  const { state } = useApp()
  const { currentUser, isMobileChatOpen } = state

  if (!currentUser) return <AuthPage />

  return (
    <div className={`app-layout ${isMobileChatOpen ? 'chat-open' : ''}`}>
      <Sidebar />
      <ChatArea />
      <Modals />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
