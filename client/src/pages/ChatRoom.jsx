import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { io } from 'socket.io-client'
import { useAuth } from '../context/AuthContext.jsx'
import { getAccessToken, getJson } from '../api.js'

const API_URL = import.meta.env.VITE_API_URL

function ChatRoom() {
  const { id: rideId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [messages, setMessages] = useState([])
  const [status, setStatus] = useState('connecting')
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const socketRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    let closed = false
    let retried = false
    let socket = null

    async function start() {
      // A cheap authenticated call: if the access token expired, api.js refreshes it first
      await getJson('/api/users/me')
      if (closed) return

      socket = io(API_URL, { auth: (cb) => cb({ token: getAccessToken() }) })
      socketRef.current = socket

      socket.on('connect', () => {
        socket.emit('join_ride', { rideId }, (res) => {
          if (closed) return
          if (res?.ok) {
            setMessages(res.messages)
            setStatus('ready')
            setError('')
          } else {
            setStatus('denied')
            setError(res?.error || 'Could not join the chat')
          }
        })
      })

      socket.on('message', (m) => {
        setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]))
      })

      socket.on('connect_error', async (err) => {
        if (closed) return
        // A rejected handshake does not retry by itself: refresh the token once, then retry
        if (err.message === 'Authentication required' && !retried) {
          retried = true
          await getJson('/api/users/me')
          if (!closed) socket.connect()
        } else {
          setStatus('error')
          setError('Could not connect to the chat')
        }
      })

      socket.on('disconnect', () => {
        if (!closed) setStatus('connecting')
      })
    }

    start()

    return () => {
      closed = true
      if (socket) socket.disconnect()
    }
  }, [rideId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || !socketRef.current) return

    setSending(true)
    setError('')

    try {
      const res = await socketRef.current
        .timeout(5000)
        .emitWithAck('send_message', { rideId, text: trimmed })
      if (res.ok) {
        setText('')
      } else {
        setError(res.error || 'Could not send the message')
      }
    } catch {
      setError('The message timed out. Check your connection.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Ride chat</h1>
        <button onClick={() => navigate(-1)} className="text-sm text-gray-600 underline">
          Back
        </button>
      </div>

      {status === 'connecting' && <p className="mt-4 text-sm text-gray-600">Connecting...</p>}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {status === 'ready' && (
        <>
          <div className="mt-4 h-96 overflow-y-auto rounded-lg border border-gray-200 bg-white p-4">
            {messages.length === 0 && (
              <p className="text-sm text-gray-500">No messages yet. Say hello.</p>
            )}

            <ul className="space-y-3">
              {messages.map((m) => {
                const mine = m.senderId === user.id
                return (
                  <li key={m.id} className={mine ? 'text-right' : 'text-left'}>
                    <div
                      className={`inline-block max-w-[80%] rounded-lg px-3 py-2 text-left text-sm ${
                        mine ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {mine ? 'You' : m.senderName} ·{' '}
                      {new Date(m.createdAt).toLocaleTimeString('en-IN', { timeStyle: 'short' })}
                    </p>
                  </li>
                )
              })}
            </ul>
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="mt-3 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder="Type a message"
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-md bg-gray-900 px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </>
      )}
    </div>
  )
}

export default ChatRoom