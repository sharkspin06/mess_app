import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function AuthPage() {
  const { login, register } = useApp()
  const [tab, setTab]     = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [loginForm, setLoginForm]   = useState({ identifier: '', password: '' })
  const [regForm, setRegForm]       = useState({ username: '', phone: '', password: '' })

  async function handleLogin(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      login(loginForm.identifier.trim(), loginForm.password)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  async function handleRegister(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      register(regForm.username.trim(), regForm.phone.trim(), regForm.password)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  function switchTab(t) { setTab(t); setError('') }

  return (
    <div className="auth-page">
      <div className="auth-logo">
        <div className="auth-logo-icon">
          <MessageCircle size={42} color="#fff" strokeWidth={1.5} />
        </div>
        <h1>ZapChat</h1>
        <p>Connect instantly, share freely</p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => switchTab('login')}>Sign In</button>
          <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => switchTab('register')}>Sign Up</button>
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel" placeholder="e.g. 09123456789"
                value={loginForm.identifier}
                onChange={e => setLoginForm(f => ({ ...f, identifier: e.target.value }))}
                autoComplete="tel" required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password" placeholder="Enter your password"
                value={loginForm.password}
                onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="current-password" required
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
            {error && <div className="auth-error visible">{error}</div>}
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label>Display Name</label>
              <input
                type="text" placeholder="Your name (e.g. John Doe)"
                value={regForm.username}
                onChange={e => setRegForm(f => ({ ...f, username: e.target.value }))}
                autoComplete="name" required
              />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel" placeholder="e.g. 09123456789"
                value={regForm.phone}
                onChange={e => setRegForm(f => ({ ...f, phone: e.target.value }))}
                autoComplete="tel" required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password" placeholder="Minimum 6 characters"
                value={regForm.password}
                onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="new-password" required minLength={6}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
            {error && <div className="auth-error visible">{error}</div>}
          </form>
        )}
      </div>

      <p className="demo-hint">
        Try demo: phone <strong>09111111111</strong> / password <strong>alice123</strong>
      </p>
    </div>
  )
}
