/**
 * ========================================================
 * PROJECT: GenAI Chat Workspace
 * ARCHITECT & DEVELOPER: Karan | B.Tech CSE 
 * PRODUCTION VERSION: 1.0.0 (Academic Submission 2026)
 * * NOTICE: This source code, layout structure, and system 
 * architecture are fully engineered and owned by Karan.
 * ========================================================
 */
import { useMemo, useState, useEffect, useRef } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import './App.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
const CHAT_API_URL = `${API_BASE_URL}/api/chat`

const aiProviders = {
  local: {
    label: 'Local Gemma',
    models: ['gemma3:1b'],
    defaultModel: 'gemma3:1b',
    thinkingText: 'Gemma is thinking...',
    placeholder: 'Message Gemma...',
  },
  groq: {
    label: 'Groq',
    models: ['openai/gpt-oss-20b'],
    defaultModel: 'openai/gpt-oss-20b',
    thinkingText: 'Groq is thinking...',
    placeholder: 'Message Groq...',
  },
}

const starterMessages = [
  {
    role: 'assistant',
    content: 'Welcome! Choose a provider and ask me questions, draft code, or test out the new multimodal features.',
    createdAt: new Date().toISOString(),
  },
]

const defaultChatSettings = {
  temperature: 0.7,
  topP: 1,
  maxTokens: 700,
  systemPrompt: '',
  stream: false,
}

const DAILY_CHAT_LIMIT = 200000
const DAY_IN_MS = 24 * 60 * 60 * 1000

function getFreshDailyCredits(savedCredits) {
  const now = Date.now()
  if (!savedCredits || typeof savedCredits.resetAt !== 'number' || savedCredits.resetAt <= now) {
    return { remaining: DAILY_CHAT_LIMIT, resetAt: now + DAY_IN_MS }
  }
  return {
    remaining: Math.min(DAILY_CHAT_LIMIT, Math.max(0, Number(savedCredits.remaining) || 0)),
    resetAt: savedCredits.resetAt,
  }
}

function formatResetTime(resetAt) {
  return new Date(resetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function estimateCreditCost(messages, reply = '') {
  const text = `${messages.map((message) => message.content).join(' ')} ${reply}`
  const tokenGuess = Math.ceil(text.length / 4)
  if (tokenGuess < 250) return 5000
  if (tokenGuess < 700) return 10000
  return Math.min(20000, Math.max(12000, tokenGuess * 18))
}

function getChatTitle(messages) {
  const firstUser = messages.find((message) => message.role === 'user')
  return firstUser?.content?.slice(0, 42) || 'New conversation'
}

function getWorkspaceAnalytics(email) {
  try {
    const saved = JSON.parse(localStorage.getItem(`genai-chat-workspace:${email}`) || 'null')
    const sessions = JSON.parse(localStorage.getItem(`genai-chat-sessions:${email}`) || '[]')
    const messages = [...(saved?.messages || []), ...sessions.flatMap((session) => session.messages || [])]
    const userMessages = messages.filter((message) => message.role === 'user')
    const assistantMessages = messages.filter((message) => message.role === 'assistant')
    return {
      chats: Math.max(sessions.length, userMessages.length > 0 ? 1 : 0),
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      credits: saved?.dailyCredits?.remaining ?? DAILY_CHAT_LIMIT,
      lastTopic: getChatTitle(messages),
    }
  } catch {
    return { chats: 0, userMessages: 0, assistantMessages: 0, credits: DAILY_CHAT_LIMIT, lastTopic: 'No chats yet' }
  }
}
function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [loadingUser, setLoadingUser] = useState(true)

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        })
        if (response.ok) {
          const data = await response.json()
          if (data?.data?.user) {
            setCurrentUser(data.data.user)
          }
        }
      } catch (err) {
        console.error('Failed to load user session:', err)
      } finally {
        setLoadingUser(false)
      }
    }
    checkSession()
  }, [])

  async function login(email, password) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include',
      })
      const resData = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(resData?.message || 'Login failed')
      }
      setCurrentUser(resData.data.user)
      return { success: true }
    } catch (err) {
      return { success: false, message: err.message }
    }
  }

  async function signUp(userDetails) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userDetails.name,
          email: userDetails.email,
          password: userDetails.password,
        }),
        credentials: 'include',
      })
      const resData = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(resData?.message || 'Registration failed')
      }
      setCurrentUser(resData.data.user)
      return { success: true }
    } catch (err) {
      return { success: false, message: err.message }
    }
  }

  async function logout() {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch (err) {
      console.error('Logout error:', err)
    }
    setCurrentUser(null)
  }

  if (loadingUser) {
    return (
      <div className="auth-loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading AI Workspace...</p>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<LoginPage onLogin={login} />} />
      <Route
        path="/signup"
        element={<SignUpPage onSignUp={signUp} />}
      />
      <Route
        path="/dashboard"
        element={
          currentUser ? (
            <DashboardPage user={currentUser} onLogout={logout} />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route
        path="/chat"
        element={
          currentUser ? (
            <ChatPage user={currentUser} onLogout={logout} />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  })
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isFormReady = useMemo(() => {
    return formData.email.trim() !== '' && formData.password.trim() !== '' && !isSubmitting
  }, [formData.email, formData.password, isSubmitting])

  function updateField(event) {
    const { name, type, checked, value } = event.target

    setFormData((currentData) => ({
      ...currentData,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setErrorMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const email = formData.email.trim().toLowerCase()
    const password = formData.password.trim()

    if (!email.includes('@')) {
      setErrorMessage('Please enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    const result = await onLogin(email, password)
    setIsSubmitting(false)

    if (!result.success) {
      setErrorMessage(result.message || 'Login failed. Please check credentials.')
      return
    }

    navigate('/dashboard')
  }

  return (
    <AuthShell
      eyebrow="GenAI Chat Workspace"
      title="Access your multimodal sandbox."
      subtitle="Sign in to chat with Local Gemma or Groq, with Sarvam voice tools, with integrated voice and translation."
    >
      <form onSubmit={handleSubmit} className="auth-form-card">
        <AuthHeader
          title="Welcome back"
          subtitle="Enter your credentials to enter the workspace."
        />

        <TextInput
          label="Email address"
          name="email"
          type="email"
          value={formData.email}
          onChange={updateField}
          placeholder="student@example.com"
        />
        <TextInput
          label="Password"
          name="password"
          type="password"
          value={formData.password}
          onChange={updateField}
          placeholder="Password123"
        />

        <div className="form-options-row">
          <label className="checkbox-container">
            <input
              type="checkbox"
              name="rememberMe"
              checked={formData.rememberMe}
              onChange={updateField}
              className="custom-checkbox"
            />
            Remember me
          </label>
          <Link to="/signup" className="auth-redirect-link">
            Create account
          </Link>
        </div>

        <FormError message={errorMessage} />

        <button
          type="submit"
          disabled={!isFormReady}
          className="submit-button"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>

        <p className="demo-credentials-notice">
          Demo account: student@example.com / Password123
        </p>

        {/* ⚡ SECURE UI OWNERSHIP STAMP */}
        <div style={{
          marginTop: '25px',
          paddingTop: '15px',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          textAlign: 'center',
          opacity: 0.4,
          fontSize: '11px',
          fontFamily: 'monospace',
          color: '#ffffff',
          letterSpacing: '0.5px'
        }}>
          GenAI Sandbox Platform v1.0.0 <br />
          <span style={{ color: '#818cf8', fontWeight: 'bold' }}>Secured & Engineered by Karan</span>
        </div>
      </form>
    </AuthShell>
  )
  }

function SignUpPage({ onSignUp }) {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isFormReady = useMemo(() => {
    return Object.values(formData).every((value) => value.trim() !== '') && !isSubmitting
  }, [formData, isSubmitting])

  function updateField(event) {
    const { name, value } = event.target

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }))
    setErrorMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const name = formData.name.trim()
    const email = formData.email.trim().toLowerCase()
    const password = formData.password.trim()
    const confirmPassword = formData.confirmPassword.trim()

    if (!email.includes('@')) {
      setErrorMessage('Please enter a valid email address.')
      return
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    const result = await onSignUp({ name, email, password })
    setIsSubmitting(false)

    if (!result.success) {
      setErrorMessage(result.message || 'Registration failed.')
      return
    }
    navigate('/dashboard')
  }

  return (
    <AuthShell
      eyebrow="Create Account"
      title="Initialize your profile."
      subtitle="Register below and secure your access credentials in our database."
    >
      <form onSubmit={handleSubmit} className="auth-form-card">
        <AuthHeader
          title="Create account"
          subtitle="Add your name, email, and password."
        />

        <TextInput
          label="Full name"
          name="name"
          value={formData.name}
          onChange={updateField}
          placeholder="Karan"
        />
        <TextInput
          label="Email address"
          name="email"
          type="email"
          value={formData.email}
          onChange={updateField}
          placeholder="you@example.com"
        />
        <TextInput
          label="Password"
          name="password"
          type="password"
          value={formData.password}
          onChange={updateField}
          placeholder="Create a password"
        />
        <TextInput
          label="Confirm password"
          name="confirmPassword"
          type="password"
          value={formData.confirmPassword}
          onChange={updateField}
          placeholder="Repeat your password"
        />

        <FormError message={errorMessage} />

        <button
          type="submit"
          disabled={!isFormReady}
          className="submit-button"
        >
          {isSubmitting ? 'Registering...' : 'Sign up'}
        </button>

        <p className="auth-footer-notice">
          Already have an account?{' '}
          <Link to="/" className="auth-redirect-link">
            Sign in
          </Link>
        </p>
        <div style={{
          marginTop: '25px',
          paddingTop: '15px',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          textAlign: 'center',
          opacity: 0.4,
          fontSize: '11px',
          fontFamily: 'monospace',
          color: '#ffffff',
          letterSpacing: '0.5px'
        }}>
          GenAI Sandbox Platform v1.0.0 <br />
          <span style={{ color: '#818cf8', fontWeight: 'bold' }}>Secured & Engineered by Karan</span>
        </div>
      </form>
    </AuthShell>
  )
}

function DashboardPage({ user, onLogout }) {
  const navigate = useNavigate()
  const [systemStatus, setSystemStatus] = useState({
    backend: 'checking',
    database: 'checking',
    providers: 'checking',
  })
  const analytics = getWorkspaceAnalytics(user.email)

  useEffect(() => {
    async function checkSystem() {
      const nextStatus = {
        backend: 'offline',
        database: 'unknown',
        providers: 'offline',
      }

      try {
        const healthResponse = await fetch(`${API_BASE_URL}/health`)
        if (healthResponse.ok) {
          nextStatus.backend = 'online'
          nextStatus.database = 'connected'
        }
      } catch (err) {
        console.error('Backend health check failed:', err)
      }

      try {
        const providerResponse = await fetch(`${API_BASE_URL}/api/chat/health`)
        if (providerResponse.ok) {
          nextStatus.providers = 'ready'
        }
      } catch (err) {
        console.error('Provider check failed:', err)
      }

      setSystemStatus(nextStatus)
    }

    checkSystem()
  }, [])

  async function handleLogout() {
    await onLogout()
    navigate('/')
  }

  return (
    <main className="dashboard-viewport">
      <section className="dashboard-shell">
        <nav className="dashboard-topbar">
          <div>
            <Link to="/dashboard" className="brand-title">
              GenAI Chat Workspace
            </Link>
            <p className="model-status-subtext">Dashboard ready</p>
          </div>
          <div className="user-session-group">
            <p className="session-email-display">{user.email}</p>
            <button type="button" onClick={handleLogout} className="logout-button">
              Logout
            </button>
          </div>
        </nav>

        <header className="dashboard-hero-panel">
          <div>
            <p className="panel-eyebrow">Workspace Dashboard</p>
            <h1 className="dashboard-main-title">Welcome, {user.name || 'Student'}</h1>
            <p className="dashboard-subtitle">
              Your backend, database, authentication, and AI providers are connected
              here before you enter the chat console.
            </p>
          </div>
          <button
            type="button"
            className="dashboard-primary-action"
            onClick={() => navigate('/chat')}
          >
            Open Chat
          </button>
        </header>

        <div className="dashboard-grid">
          <DashboardCard
            label="Backend API"
            value="localhost:5000"
            status={systemStatus.backend}
            detail="Express + TypeScript auth and chat routes"
          />
          <DashboardCard
            label="MongoDB"
            value="genai-chat"
            status={systemStatus.database}
            detail="Users, sessions, and auth data"
          />
          <DashboardCard
            label="AI Providers"
            value="Gemma, Groq, Sarvam tools"
            status={systemStatus.providers}
            detail="Provider dropdown available in chat"
          />
        </div>


        <section className="dashboard-analysis-panel">
          <div>
            <p className="panel-eyebrow">Conversation Analysis</p>
            <h2>Workspace intelligence</h2>
          </div>
          <div className="analysis-metric-grid">
            <DashboardCard label="Chat Sessions" value={analytics.chats} status="ready" detail="Saved conversations in this browser" />
            <DashboardCard label="User Prompts" value={analytics.userMessages} status="ready" detail="Questions asked across chats" />
            <DashboardCard label="AI Replies" value={analytics.assistantMessages} status="ready" detail="Generated assistant responses" />
            <DashboardCard label="Credits Left" value={analytics.credits.toLocaleString()} status="ready" detail={`Latest topic: ${analytics.lastTopic}`} />
          </div>
        </section>
        <section className="dashboard-action-grid">
          <button type="button" className="dashboard-action-card" onClick={() => navigate('/chat')}>
            <span>Chat Console</span>
            <small>Use Local Gemma or Groq chat with Sarvam voice tools.</small>
          </button>
          <button type="button" className="dashboard-action-card" onClick={() => navigate('/chat')}>
            <span>Voice + Translation</span>
            <small>Use Sarvam TTS, STT, and translation tools inside chat.</small>
          </button>
          <button type="button" className="dashboard-action-card" onClick={() => navigate('/chat')}>
            <span>Protected Workspace</span>
            <small>Authentication cookie is checked before private routes load.</small>
          </button>
        </section>
        <footer style={{ 
          marginTop: '50px', 
          padding: '20px 10px', 
          opacity: 0.3, 
          fontSize: '11px', 
          fontFamily: 'monospace',
          letterSpacing: '0.6px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          textAlign: 'center',
          color: '#ffffff',
          width: '100%'
        }}>
          GenAI Chat Workspace v1.0.0 <br />
          <span style={{ color: '#818cf8', fontWeight: 'bold' }}>Engineered & Owned by Karan | B.Tech CSE</span>
        </footer>
      </section>
    </main>
  )
}

function DashboardCard({ label, value, status, detail }) {
  return (
    <article className="dashboard-status-card">
      <div className="dashboard-card-header">
        <p className="pill-label-metric">{label}</p>
        <span className={`dashboard-status-pill status-${status}`}>{status}</span>
      </div>
      <h2>{value}</h2>
      <p>{detail}</p>
    </article>
  )
}
function ChatPage({ user, onLogout }) {
  const navigate = useNavigate()
  const storageKey = `genai-chat-workspace:${user.email}`
  const sessionsKey = `genai-chat-sessions:${user.email}`
  const [messages, setMessages] = useState(starterMessages)
  const [chatSessions, setChatSessions] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(() => crypto.randomUUID())
  const [prompt, setPrompt] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedProvider, setSelectedProvider] = useState('groq')
  const [selectedModel, setSelectedModel] = useState('openai/gpt-oss-20b')
  const [dailyCredits, setDailyCredits] = useState(() => getFreshDailyCredits())
  const [sarvamSettings, setSarvamSettings] = useState({
    speaker: 'aditya',
    ttsLanguage: 'en-IN',
  })
  const [playingMessageId, setPlayingMessageId] = useState(null)
  const [translatingIndex, setTranslatingIndex] = useState(null)
  const [translations, setTranslations] = useState({})
  const [isRecording, setIsRecording] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)

  const currentAudioRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)
  const messagesEndRef = useRef(null)
  const didLoadSavedChat = useRef(false)

  useEffect(() => {
    try {
      const savedState = JSON.parse(localStorage.getItem(storageKey) || 'null')
      if (savedState) {
        if (Array.isArray(savedState.messages) && savedState.messages.length > 0) {
          const cleanMessages = savedState.messages.filter((message) => !message.content?.startsWith('AI provider error:'))
          setMessages(cleanMessages.length > 0 ? cleanMessages : starterMessages)
        }
        if (savedState.selectedProvider && aiProviders[savedState.selectedProvider]) {
          const providerConfig = aiProviders[savedState.selectedProvider]
          const savedModel = providerConfig.models.includes(savedState.selectedModel)
            ? savedState.selectedModel
            : providerConfig.defaultModel
          setSelectedProvider(savedState.selectedProvider)
          setSelectedModel(savedModel)
        }
        setDailyCredits(getFreshDailyCredits(savedState.dailyCredits))
        if (savedState.sarvamSettings) {
          setSarvamSettings((current) => ({
            ...current,
            ...savedState.sarvamSettings,
            speaker: ['aditya', 'ritu', 'ashutosh', 'priya', 'neha', 'rahul', 'pooja', 'rohan', 'simran', 'kavya', 'amit', 'dev'].includes(savedState.sarvamSettings.speaker) ? savedState.sarvamSettings.speaker : 'aditya',
          }))
        }
        if (savedState.activeSessionId) setActiveSessionId(savedState.activeSessionId)
        if (savedState.translations) {
          setTranslations(savedState.translations)
        }
        const savedSessions = JSON.parse(localStorage.getItem(sessionsKey) || '[]')
        setChatSessions(Array.isArray(savedSessions) ? savedSessions : [])
      }
    } catch (err) {
      console.error('Saved chat state could not be loaded:', err)
    } finally {
      didLoadSavedChat.current = true
    }
  }, [storageKey, sessionsKey])

  useEffect(() => {
    if (!didLoadSavedChat.current) {
      return
    }

    localStorage.setItem(storageKey, JSON.stringify({
      messages,
      selectedProvider,
      selectedModel,
      dailyCredits,
      sarvamSettings,
      translations,
      activeSessionId,
    }))
    const currentSession = { id: activeSessionId, title: getChatTitle(messages), messages, updatedAt: new Date().toISOString() }
    setChatSessions((currentSessions) => {
      const nextSessions = [currentSession, ...currentSessions.filter((session) => session.id !== activeSessionId)].slice(0, 12)
      localStorage.setItem(sessionsKey, JSON.stringify(nextSessions))
      return nextSessions
    })
  }, [storageKey, sessionsKey, messages, selectedProvider, selectedModel, dailyCredits, sarvamSettings, translations, activeSessionId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
      }
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  function handleProviderChange(event) {
    const provider = event.target.value
    setSelectedProvider(provider)
    setSelectedModel(aiProviders[provider].defaultModel)
    setErrorMessage('')
  }

  function resetConversation() {
    setActiveSessionId(crypto.randomUUID())
    setMessages(starterMessages.map((message) => ({ ...message, createdAt: new Date().toISOString() })))
    setTranslations({})
    setErrorMessage('')
  }

  function openHistorySession(session) {
    setActiveSessionId(session.id)
    setMessages(session.messages?.length ? session.messages : starterMessages)
    setTranslations({})
    setErrorMessage('')
  }

  async function requestAssistantReply(nextMessages) {
    setMessages(nextMessages)
    setIsSending(true)
    setErrorMessage('')

    try {
      const response = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          model: selectedModel,
          messages: nextMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          options: {
            temperature: defaultChatSettings.temperature,
            topP: defaultChatSettings.topP,
            maxTokens: defaultChatSettings.maxTokens,
            systemPrompt: defaultChatSettings.systemPrompt,
            stream: defaultChatSettings.stream,
          },
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.message || `Backend responded with ${response.status}`)
      }

      const data = await response.json()
      const assistantReply = data?.data?.reply?.trim() || `${aiProviders[selectedProvider].label} returned an empty response.`

      setMessages((currentMessages) => [
        ...currentMessages,
        { role: 'assistant', content: assistantReply, createdAt: new Date().toISOString() },
      ])
      const cost = estimateCreditCost(nextMessages, assistantReply)
      setDailyCredits((current) => ({ ...current, remaining: Math.max(0, current.remaining - cost) }))
    } catch (error) {
      setErrorMessage(`Could not reach ${aiProviders[selectedProvider].label}. Check backend, API key, or provider service.`)
      setMessages((currentMessages) => [
        ...currentMessages,
        { role: 'assistant', content: `AI provider error: ${error.message}`, createdAt: new Date().toISOString() },
      ])
    } finally {
      setIsSending(false)
    }
  }

  async function sendMessage(event) {
    event.preventDefault()

    const content = prompt.trim()
    if (!content || isSending || isRecording) {
      return
    }

    if (dailyCredits.remaining <= 0) {
      setErrorMessage(`Daily chat limit reached. Credits refresh at ${formatResetTime(dailyCredits.resetAt)}.`)
      return
    }

    const nextMessages = [...messages, { role: 'user', content, createdAt: new Date().toISOString() }]
    setPrompt('')
    await requestAssistantReply(nextMessages)
  }

  async function regenerateLastResponse() {
    if (isSending || isRecording) {
      return
    }

    if (dailyCredits.remaining <= 0) {
      setErrorMessage(`Daily chat limit reached. Credits refresh at ${formatResetTime(dailyCredits.resetAt)}.`)
      return
    }

    let lastUserIndex = -1
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index].role === 'user') {
        lastUserIndex = index
        break
      }
    }

    if (lastUserIndex < 0) {
      setErrorMessage('Send a message first, then regenerate the latest reply.')
      return
    }

    await requestAssistantReply(messages.slice(0, lastUserIndex + 1))
  }

  async function copyMessage(text) {
    try {
      await navigator.clipboard.writeText(text)
    } catch (err) {
      console.error('Copy failed:', err)
      setErrorMessage('Copy failed in this browser window.')
    }
  }

  async function handleTranslate(index, text, targetLang) {
    setTranslatingIndex(index)
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, targetLanguage: targetLang }),
      })
      if (!response.ok) {
        throw new Error('Translation failed')
      }
      const data = await response.json()
      const translatedText = data?.data?.translatedText
      if (translatedText) {
        setTranslations((current) => ({
          ...current,
          [index]: { lang: targetLang, text: translatedText },
        }))
      }
    } catch (err) {
      console.error(err)
      setErrorMessage('Translation failed. Verify backend and Sarvam API settings.')
    } finally {
      setTranslatingIndex(null)
    }
  }

  async function handleSpeak(index, text) {
    if (playingMessageId === index) {
      currentAudioRef.current?.pause()
      setPlayingMessageId(null)
      return
    }

    currentAudioRef.current?.pause()
    setPlayingMessageId(index)

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          targetLanguage: sarvamSettings.ttsLanguage,
          speaker: sarvamSettings.speaker,
        }),
      })

      if (!response.ok) {
        throw new Error('TTS synthesis failed')
      }

      const data = await response.json()
      const audioBase64 = data?.data?.audio
      if (!audioBase64) {
        throw new Error('No audio bytes returned')
      }

      const audio = new Audio(`data:audio/wav;base64,${audioBase64}`)
      currentAudioRef.current = audio
      audio.onended = () => setPlayingMessageId(null)
      await audio.play()
    } catch (err) {
      console.error(err)
      setErrorMessage('Failed to play text-to-speech. Check backend logs and Sarvam key.')
      setPlayingMessageId(null)
    }
  }

  async function startRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition()
      recognition.lang = sarvamSettings.ttsLanguage || 'en-IN'
      recognition.interimResults = false
      recognition.continuous = false
      mediaRecorderRef.current = recognition
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim()
        if (transcript) {
          setPrompt((current) => (current ? `${current} ${transcript}` : transcript))
        }
      }
      recognition.onerror = () => setErrorMessage('Mic could not understand audio. Try again clearly.')
      recognition.onend = () => {
        setIsRecording(false)
        clearInterval(timerRef.current)
      }
      setIsRecording(true)
      setRecordingDuration(0)
      timerRef.current = setInterval(() => setRecordingDuration((current) => current + 1), 1000)
      recognition.start()
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioChunksRef.current = []
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.readAsDataURL(audioBlob)
        reader.onloadend = async () => {
          const result = typeof reader.result === 'string' ? reader.result : ''
          const base64Audio = result.split(',')[1]
          if (base64Audio) await handleSTTUpload(base64Audio, audioBlob.type)
        }
        stream.getTracks().forEach((track) => track.stop())
      }
      setIsRecording(true)
      setRecordingDuration(0)
      mediaRecorder.start()
      timerRef.current = setInterval(() => setRecordingDuration((current) => current + 1), 1000)
    } catch (err) {
      console.error(err)
      setErrorMessage('Failed to access microphone. Please check browser permission.')
    }
  }
  function stopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop?.()
      setIsRecording(false)
      clearInterval(timerRef.current)
    }
  }

  async function handleSTTUpload(base64Audio, mimeType) {
    setIsSending(true)
    setErrorMessage('')
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/stt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: base64Audio, mimeType }),
      })
      if (!response.ok) {
        throw new Error('Transcription failed')
      }
      const data = await response.json()
      const transcript = data?.data?.transcript
      if (transcript) {
        setPrompt((current) => (current ? `${current} ${transcript}` : transcript))
      }
    } catch (err) {
      console.error(err)
      setErrorMessage(`STT error: ${err.message}`)
    } finally {
      setIsSending(false)
    }
  }
// 🗑️ Delete Specific Chat Session
  const handleDeleteChat = (e, sessionIdToDelete) => {
    e.stopPropagation(); // ⚠️ Yeh sabse important hai, isse delete click karne par chat load nahi hogi!
    
    // 1. Filter out deleted session from state
    const updatedSessions = chatSessions.filter(session => session.id !== sessionIdToDelete);
    setChatSessions(updatedSessions);
    
    // 2. Sync directly back into LocalStorage
    localStorage.setItem(sessionsKey, JSON.stringify(updatedSessions));
    
    // 3. Fallback logic if we deleted the active conversation window
    if (activeSessionId === sessionIdToDelete) {
      if (updatedSessions.length > 0) {
        openHistorySession(updatedSessions[0]);
      } else {
        resetConversation();
      }
    }
  };
  function handleLogout() {
    onLogout()
    navigate('/')
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <main className="chat-viewport">
      <section className="chat-layout-container">
        <nav className="chat-navigation-bar">
          <div className="branding-group">
            <Link to="/dashboard" className="brand-title">GenAI Chat Workspace</Link>
            <p className="model-status-subtext">{selectedModel} via {aiProviders[selectedProvider].label}</p>
          </div>
          <div className="user-session-group">
            <button type="button" onClick={() => navigate('/dashboard')} className="logout-button secondary-action">Dashboard</button>
            <p className="session-email-display">{user.email} (DB Account)</p>
            <button type="button" onClick={handleLogout} className="logout-button">Logout</button>
          </div>
        </nav>

        <div className="chat-workspace-grid">
          <aside className="chat-sidebar-panel">
            <p className="panel-eyebrow">Sandbox Settings</p>
            <h1 className="panel-greeting-headline">Hello, {user.name || 'there'}</h1>

            <label className="provider-select-group">
              <span className="provider-select-label">AI provider</span>
              <select value={selectedProvider} onChange={handleProviderChange} className="provider-select-control" disabled={isSending || isRecording}>
                {Object.entries(aiProviders).map(([value, provider]) => (
                  <option key={value} value={value}>{provider.label}</option>
                ))}
              </select>
            </label>

            <label className="provider-select-group settings-gap">
              <span className="provider-select-label">Model Size</span>
              <select value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)} className="provider-select-control" disabled={isSending || isRecording}>
                {aiProviders[selectedProvider].models.map((model) => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </label>
            <div className="usage-summary-card">
              <p className="sarvam-settings-header">Daily Chat Credits</p>
              <strong>{dailyCredits.remaining}/{DAILY_CHAT_LIMIT}</strong>
              <span>Refreshes at {formatResetTime(dailyCredits.resetAt)}</span>
            </div>


            <div className="chat-history-section">
              <p className="sarvam-settings-header">Chat History</p>
              {chatSessions.length === 0 ? (
                <span className="history-empty-text">No saved chats yet</span>
              ) : (
                chatSessions.map((session) => (
                  <div 
                    key={session.id} 
                    style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
                  >
                    <button
                      type="button"
                      className={`history-session-button ${session.id === activeSessionId ? 'is-active' : ''}`}
                      onClick={() => openHistorySession(session)}
                      style={{ paddingRight: '40px', width: '100%', textAlign: 'left' }} // Button text ke liye side room block kiya
                    >
                      <span>{session.title}</span>
                      <small>{new Date(session.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                    </button>

                    {/* ❌ Clean Delete Cross Overlay Icon Button */}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteChat(e, session.id)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        background: 'none',
                        border: 'none',
                        color: 'rgba(255, 255, 255, 0.3)',
                        fontSize: '18px',
                        cursor: 'pointer',
                        transition: 'color 0.2s',
                        padding: '4px',
                        zIndex: 2
                      }}
                      onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'} // Hover red animation
                      onMouseOut={(e) => e.currentTarget.style.color = 'rgba(255, 255, 255, 0.3)'}
                    >
                      &times;
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="sarvam-settings-section">
                <p className="sarvam-settings-header">Sarvam Voice Settings</p>
                <label className="provider-select-group settings-gap">
                  <span className="provider-select-label">TTS Speaker</span>
                  <select value={sarvamSettings.speaker} onChange={(event) => setSarvamSettings((current) => ({ ...current, speaker: event.target.value }))} className="provider-select-control">
                    <option value="aditya">Aditya (Default)</option>
                    <option value="ritu">Ritu (Female)</option>
                    <option value="ashutosh">Ashutosh (Male)</option>
                    <option value="priya">Priya (Female)</option>
                    <option value="neha">Neha (Female)</option>
                    <option value="rahul">Rahul (Male)</option>
                    <option value="pooja">Pooja (Female)</option>
                    <option value="rohan">Rohan (Male)</option>
                    <option value="simran">Simran (Female)</option>
                    <option value="kavya">Kavya (Female)</option>
                    <option value="amit">Amit (Male)</option>
                    <option value="dev">Dev (Male)</option>
                  </select>
                </label>
                <label className="provider-select-group settings-gap">
                  <span className="provider-select-label">Default Speak Lang</span>
                  <select value={sarvamSettings.ttsLanguage} onChange={(event) => setSarvamSettings((current) => ({ ...current, ttsLanguage: event.target.value }))} className="provider-select-control">
                    <option value="en-IN">English (Indian)</option>
                    <option value="hi-IN">Hindi</option>
                    <option value="bn-IN">Bengali</option>
                    <option value="ta-IN">Tamil</option>
                    <option value="te-IN">Telugu</option>
                    <option value="mr-IN">Marathi</option>
                    <option value="gu-IN">Gujarati</option>
                    <option value="kn-IN">Kannada</option>
                    <option value="ml-IN">Malayalam</option>
                    <option value="od-IN">Odia</option>
                    <option value="pa-IN">Punjabi</option>
                  </select>
                </label>
              </div>
          </aside>

          <section className="console-display-window">
            <div className="chat-toolbar-row">
              <button type="button" className="bubble-action-btn" onClick={regenerateLastResponse} disabled={isSending || isRecording}>Regenerate</button>
              <button type="button" className="bubble-action-btn" onClick={resetConversation} disabled={isSending || isRecording}>New chat</button>
            </div>

            <div className="message-stream-container">
              {messages.map((message, index) => (
                <ChatBubble
                  key={`${message.role}-${index}-${message.createdAt || ''}`}
                  message={message}
                  index={index}
                  onSpeak={handleSpeak}
                  isPlaying={playingMessageId === index}
                  onTranslate={handleTranslate}
                  isTranslating={translatingIndex === index}
                  translation={translations[index]}
                  onCopy={copyMessage}
                />
              ))}
              {isSending && <div className="system-loading-indicator">{aiProviders[selectedProvider].thinkingText}</div>}
              <div ref={messagesEndRef} />
            </div>

            {errorMessage && <p className="console-error-banner">{errorMessage}</p>}

            <form onSubmit={sendMessage} className="console-input-dock">
              <label className="sr-only" htmlFor="chatPrompt">Message</label>
              <div className="input-flex-row">
                <div className="textarea-container">
                  <textarea
                    id="chatPrompt"
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={isRecording ? 'Recording audio...' : aiProviders[selectedProvider].placeholder}
                    rows="3"
                    className="console-textarea"
                    disabled={isSending || isRecording}
                  />
                  <button type="button" onClick={isRecording ? stopRecording : startRecording} className={`mic-record-btn ${isRecording ? 'is-recording' : ''}`} title={isRecording ? 'Stop recording voice' : 'Record voice input'} disabled={isSending}>
                    {isRecording ? <span className="mic-timer">{recordingDuration}s</span> : <span className="mic-icon-static">Mic</span>}
                  </button>
                </div>
                <button type="submit" disabled={!prompt.trim() || isSending || isRecording} className="console-dispatch-button">Send</button>
              </div>
            </form>
          </section>
        </div>
      </section>
    </main>
  )
}
/* ================= COMPONENT DECLARATIONS ================= */

function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <main className="auth-viewport">
      <section className="auth-split-layout">
        <div className="marketing-pitch-column">
          <p className="pitch-eyebrow-pill">
            {eyebrow}
          </p>
          <h1 className="pitch-main-headline">
            {title}
          </h1>
          <p className="pitch-sub-explanation">
            {subtitle}
          </p>
          <div className="features-grid-row">
            <FeaturePill label="Router" value="3 pages" />
            <FeaturePill label="Model" value={aiProviders.local.defaultModel} />
            <FeaturePill label="Theme" value="Black UI" />
          </div>
        </div>

        <div className="auth-form-column">
          {children}
        </div>
      </section>
    </main>
  )
}

function AuthHeader({ title, subtitle }) {
  return (
    <div className="auth-header-block">
      <h2 className="auth-header-title">{title}</h2>
      <p className="auth-header-subtitle">{subtitle}</p>
    </div>
  )
}

function TextInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
}) {
  return (
    <label className="input-field-group">
      <span className="field-label-text">{label}</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="field-input-element"
      />
    </label>
  )
}

function FormError({ message }) {
  if (!message) {
    return null
  }

  return (
    <p className="form-error-banner">
      {message}
    </p>
  )
}

function FeaturePill({ label, value }) {
  return (
    <div className="feature-pill-card">
      <p className="pill-label-metric">{label}</p>
      <p className="pill-value-metric">{value}</p>
    </div>
  )
}

// 3. Upgraded Markdown Parser for premium rendering inside ChatBubble
function ChatBubble({
  message,
  index,
  onSpeak,
  isPlaying,
  onTranslate,
  isTranslating,
  translation,
  onCopy,
}) {
  const isUser = message.role === 'user'
  const [showTranslateMenu, setShowTranslateMenu] = useState(false)
  const timestamp = message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''

  const languageOptions = [
    { label: 'Hindi', code: 'hi-IN' },
    { label: 'Bengali', code: 'bn-IN' },
    { label: 'Tamil', code: 'ta-IN' },
    { label: 'Telugu', code: 'te-IN' },
    { label: 'Marathi', code: 'mr-IN' },
    { label: 'Gujarati', code: 'gu-IN' },
    { label: 'Kannada', code: 'kn-IN' },
    { label: 'Malayalam', code: 'ml-IN' },
    { label: 'Odia', code: 'od-IN' },
    { label: 'Punjabi', code: 'pa-IN' },
    { label: 'English', code: 'en-IN' },
  ]

  // Formats text block chunks by handling inline **bolding** rules
  function formatInlineText(text) {
    const parts = text.split(/(\*\*.*?\*\*)/g)
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="bubble-bold-text">
            {part.slice(2, -2)}
          </strong>
        )
      }
      return part
    })
  }

  // Parses raw message string blocks down into clean visual lines
  function parseMarkdown(rawContent) {
    const lines = rawContent.split('\n')
    
    return lines.map((line, idx) => {
      const cleanLine = line.trim()
      
      if (cleanLine.startsWith('* ') || cleanLine.startsWith('- ')) {
        return (
          <li key={idx} className="bubble-bullet-item">
            {formatInlineText(cleanLine.slice(2))}
          </li>
        )
      }
      
      if (line.startsWith('    *') || line.startsWith('\t*')) {
        return (
          <li key={idx} className="bubble-bullet-item nested">
            {formatInlineText(cleanLine.startsWith('* ') ? cleanLine.slice(2) : cleanLine.slice(1).trim())}
          </li>
        )
      }

      return (
        <p key={idx} className={cleanLine === '' ? 'bubble-paragraph empty' : 'bubble-paragraph'}>
          {formatInlineText(line)}
        </p>
      )
    })
  }

  return (
    <div className={`bubble-row-wrapper ${isUser ? 'user-aligned' : 'assistant-aligned'}`}>
      <div className="bubble-wrapper-container">
        <div className={`bubble-avatar-indicator ${isUser ? 'avatar-user' : 'avatar-assistant'}`}>
          {isUser ? '👤' : '🤖'}
        </div>
        
        <div className={`chat-bubble-element ${isUser ? 'variant-user' : 'variant-assistant'}`}>
          <div className="bubble-text-content">
            {parseMarkdown(message.content)}
          </div>

          {/* Show Translation Content if available */}
          {translation && (
            <div className="bubble-translation-block animate-fade-in">
              <p className="translation-tag">Translated ({translation.lang}):</p>
              <div className="translation-text">
                {parseMarkdown(translation.text)}
              </div>
            </div>
          )}

          <div className="bubble-meta-row">
            {timestamp && <span className="bubble-time-label">{timestamp}</span>}
            <button type="button" onClick={() => onCopy(message.content)} className="bubble-action-btn compact-action" title="Copy message text">Copy</button>
          </div>

          {/* Multimodal Actions (TTS and Translation) for Assistant Messages */}
          {!isUser && (
            <div className="bubble-actions-row">
              <button
                type="button"
                onClick={() => onSpeak(index, message.content)}
                className={`bubble-action-btn ${isPlaying ? 'action-playing' : ''}`}
                title="Listen to message voice"
              >
                {isPlaying ? (
                  <span className="playing-pulse-indicator">
                    <span className="sound-wave-bar"></span>
                    <span className="sound-wave-bar"></span>
                    <span className="sound-wave-bar"></span>
                    Playing
                  </span>
                ) : (
                  <span>🔈 Listen</span>
                )}
              </button>

              <div className="translate-menu-wrapper">
                <button
                  type="button"
                  onClick={() => setShowTranslateMenu(!showTranslateMenu)}
                  className="bubble-action-btn"
                  title="Translate message text"
                  disabled={isTranslating}
                >
                  {isTranslating ? 'Translating...' : 'Translate 🌐'}
                </button>

                {showTranslateMenu && (
                  <div className="translate-popover-dropdown">
                    <p className="dropdown-title">Select Target Language</p>
                    <div className="dropdown-options-grid">
                      {languageOptions.map((opt) => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            onTranslate(index, message.content, opt.code)
                            setShowTranslateMenu(false)
                          }}
                          className="dropdown-opt-btn"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
// ========================================================
// END OF SOURCE ARCHITECTURE FILE
// Copyright © 2026 Karan. All academic rights reserved.
// Verification Hash Reference: SECURE_DEV_REMARK
// ========================================================
























