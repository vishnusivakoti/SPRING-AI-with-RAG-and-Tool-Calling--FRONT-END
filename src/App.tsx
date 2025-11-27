import './App.css'
import Chat from './components/Chat'
import FileUpload from './components/FileUpload'
import { useState, useEffect } from 'react'

function App() {
  
  const [tab, setTab] = useState<'chat' | 'upload'>('chat')
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('theme') === 'dark'
    } catch {
      return false
    }
  })

  function toggleTheme() {
    const next = !dark
    setDark(next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {}
    const root = document.documentElement
    if (next) root.classList.add('theme-dark')
    else root.classList.remove('theme-dark')
  }

  useEffect(() => {
    const root = document.documentElement
    if (dark) root.classList.add('theme-dark')
    else root.classList.remove('theme-dark')
  }, [dark])

  useEffect(() => {
    return () => {
      try {
        localStorage.removeItem('uploadedFiles')
      } catch {}
    }
  }, [])

  const [sessionId, setSessionId] = useState<string>(() => {
    try {
      return localStorage.getItem('sessionId') || 'default'
    } catch {
      return 'default'
    }
  })
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem('uploadedFiles') || '{}')
    } catch {
      return {}
    }
  })

  function handleUploaded(session: string, filename: string) {
    setUploadedFiles((prev) => {
      const copy = { ...prev }
      copy[session] = [...(copy[session] || []), filename]
      try {
        localStorage.setItem('uploadedFiles', JSON.stringify(copy))
      } catch {}
      return copy
    })
  }

  return (
    <div id="app-root">
      <button className={`theme-toggle ${dark ? 'dark' : 'light'}`} onClick={toggleTheme}>
        <span className="theme-icon" aria-hidden>
          {dark ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" fill="currentColor"/></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6.76 4.84l-1.8-1.79L3.17 4.84l1.79 1.8 1.8-1.8zM1 13h3v-2H1v2zm10 9h2v-3h-2v3zm7.03-2.88l1.79 1.8 1.79-1.8-1.8-1.79-1.78 1.79zM20 13v-2h3v2h-3zM6.76 19.16l-1.8 1.79-1.79-1.79 1.8-1.8 1.79 1.8zM12 6a6 6 0 100 12 6 6 0 000-12z" fill="currentColor"/></svg>
          )}
        </span>
        <span>{dark ? 'Light' : 'Dark'}</span>
      </button>

      <div className="header">
        <h1>EchoMind</h1>
        <div className="header-controls">
          <div className="tabs">
            <button className={`tab ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>
              💬 Chat
            </button>
            <button className={`tab ${tab === 'upload' ? 'active' : ''}`} onClick={() => setTab('upload')}>
              📁 Upload
            </button>
          </div>
          <div className="session-control">
            <label>Session:</label>
            <input
              value={sessionId}
              onChange={(e) => {
                setSessionId(e.target.value)
                try {
                  localStorage.setItem('sessionId', e.target.value)
                } catch {}
                ;(window as any).__sessionId = e.target.value
              }}
              placeholder="session-id"
              className="session-input"
            />
          </div>
        </div>
      </div>

      <div className="content">
        <div style={{ display: tab === 'chat' ? 'flex' : 'none', height: '100%' }}>
          <Chat sessionId={sessionId} uploadedFiles={uploadedFiles[sessionId] ?? []} />
        </div>
        <div style={{ display: tab === 'upload' ? 'flex' : 'none', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <FileUpload sessionId={sessionId} onUploaded={(name: string) => handleUploaded(sessionId, name)} existingFiles={uploadedFiles[sessionId] ?? []} />
        </div>
      </div>
    </div>
  )
}

export default App
