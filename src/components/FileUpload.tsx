import { useState } from 'react'
import './FileUploadStyles.css'

const API_BASE = 'http://localhost:8080'

export default function FileUpload({ sessionId, onUploaded, existingFiles }: { sessionId?: string; onUploaded?: (name: string) => void; existingFiles?: string[] }) {
  const [file, setFile] = useState<File | null>(null)
  const [sessionIdInput, setSessionIdInput] = useState(() => {
    return sessionId || (typeof window !== 'undefined' && (window as any).__sessionId) || localStorage.getItem('sessionId') || 'default'
  })
  const [status, setStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function upload() {
    if (!file) {
      setStatus('Please select a file')
      return
    }
    setLoading(true)
    setStatus(null)
    try {
      const fd = new FormData()
      // API expects key 'file' for the uploaded file (as in your screenshot)
      fd.append('file', file)

      const sid = (typeof window !== 'undefined' && (window as any).__sessionId) || sessionIdInput || 'default'
      const res = await fetch(`${API_BASE}/api/chat/file?sessionId=${encodeURIComponent(sid)}`, {
        method: 'POST',
        body: fd,
      })
      if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
      const data = await res.json()
      // server returns FileResponse { response }
      const resp = data?.response ?? JSON.stringify(data)
      setStatus(resp)
      // attempt to extract filename from response or use uploaded file name
      const filename = file?.name ?? 'uploaded'
      if (onUploaded) onUploaded(filename)
    } catch (err: any) {
      setStatus(err?.message ?? String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="upload-panel">
      <h2>Upload Document</h2>
      <div className="upload-controls">
        <input className="upload-input" value={sessionIdInput} onChange={(e) => { setSessionIdInput(e.target.value); try{ localStorage.setItem('sessionId', e.target.value); (window as any).__sessionId = e.target.value } catch{} }} />
        <input className="upload-input" type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="btn" onClick={upload} disabled={loading}>
          {loading ? 'Uploading…' : 'Upload'}
        </button>
      </div>
      {status && <div className="status">{status}</div>}
      {existingFiles && existingFiles.length > 0 && (
        <div className="existing-files">
          <strong>📁 Uploaded files for this session:</strong>
          <ul>
            {existingFiles.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
