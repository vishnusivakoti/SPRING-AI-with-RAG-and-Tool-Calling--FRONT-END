import { useState, useRef, useEffect } from 'react'
import './ChatStyles.css'

const API_BASE = 'http://localhost:8080'

type Msg = { role: 'user' | 'bot'; text: string }

export default function Chat({ sessionId, uploadedFiles }: { sessionId?: string; uploadedFiles?: string[] }) {
  const [text, setText] = useState('')
  const [enableRag, setEnableRag] = useState(true)
  const [messages, setMessages] = useState<Msg[]>([])
  const [loading, setLoading] = useState(false)
  const streamingRef = useRef<number | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const [streaming, setStreaming] = useState(false)

  // load messages for session
  useEffect(() => {
    const sid = sessionId || (typeof window !== 'undefined' && (window as any).__sessionId) || localStorage.getItem('sessionId') || 'default'
    try {
      const saved = JSON.parse(localStorage.getItem(`messages_${sid}`) || 'null')
      if (Array.isArray(saved)) setMessages(saved)
    } catch {}
  }, [sessionId])

  // persist on messages change
  useEffect(() => {
    const sid = sessionId || (typeof window !== 'undefined' && (window as any).__sessionId) || localStorage.getItem('sessionId') || 'default'
    try {
      localStorage.setItem(`messages_${sid}`, JSON.stringify(messages))
    } catch {}
  }, [messages, sessionId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  async function send() {
    if (!text || text.trim() === '') return

    const userText = text.trim()
    // append user message
    setMessages((m) => [...m, { role: 'user', text: userText }])
    setText('')

    // add empty bot message that will be filled as stream
    setMessages((m) => [...m, { role: 'bot', text: '' }])

    setLoading(true)
    try {
  const sid = sessionId || (typeof window !== 'undefined' && (window as any).__sessionId) || localStorage.getItem('sessionId') || 'default'
  const res = await fetch(`${API_BASE}/api/chat/text?sessionId=${encodeURIComponent(sid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: userText, enableRag }),
      })
      if (!res.ok) throw new Error(`Server returned ${res.status}`)
      const data = await res.json()
      const full = data?.response ?? JSON.stringify(data)

      // clear any previous streaming
      if (streamingRef.current) {
        window.clearInterval(streamingRef.current)
        streamingRef.current = null
      }

      // stream into the last message
      setStreaming(true)
      let idx = 0
      streamingRef.current = window.setInterval(() => {
        idx = Math.min(full.length, idx + 2) // 2 chars per tick
        const partial = full.slice(0, idx)
        setMessages((prev) => {
          const copy = [...prev]
          // replace last bot message
          for (let i = copy.length - 1; i >= 0; i--) {
            if (copy[i].role === 'bot') {
              copy[i] = { role: 'bot', text: partial }
              break
            }
          }
          return copy
        })
        if (idx >= full.length && streamingRef.current) {
          window.clearInterval(streamingRef.current)
          streamingRef.current = null
          setStreaming(false)
        }
      }, 20)
    } catch (err: any) {
      setMessages((m) => [...m, { role: 'bot', text: 'Error: ' + (err?.message ?? String(err)) }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-panel">
      {uploadedFiles && uploadedFiles.length > 0 && (
        <div className="upload-info">
          <strong>📎 Uploaded Files:</strong> {uploadedFiles.join(', ')}
        </div>
      )}

      <div className="messages" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            <div className={`avatar ${m.role === 'user' ? 'user-avatar' : 'bot-avatar'}`} aria-hidden />
            <div>
              <div className="bubble">
                {m.text || (m.role === 'bot' ? '...' : '')}
                {i === messages.length - 1 && m.role === 'bot' && streaming && <span className="caret" />}
              </div>
              <div className="meta">{new Date().toLocaleTimeString()}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <textarea
          className="chat-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your message... (Ctrl+Enter to send)"
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault()
              send()
            }
          }}
        />

        <div className="chat-controls">
          <label className="rag-control">
            <input type="checkbox" checked={enableRag} onChange={(e) => setEnableRag(e.target.checked)} />
            🔍 Enable RAG
          </label>

          <button className="btn" onClick={send} disabled={loading}>
            {loading ? '⏳ Sending...' : ' Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
