import { useState } from 'react'
import { postJson } from '../api.js'

function ReviewForm({ bookingId, onDone, onCancel }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()

    if (rating === 0) {
      setError('Choose a rating from 1 to 5')
      return
    }

    setError('')
    setLoading(true)

    try {
      const body = { bookingId, rating }
      if (comment.trim()) body.comment = comment.trim()

      const { ok, data } = await postJson('/api/reviews', body)
      if (ok) {
        onDone()
      } else {
        setError(data.error || 'Could not save your review')
      }
    } catch {
      setError('Could not reach the server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-gray-100 pt-4">
      <div className="flex gap-1" role="group" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n} star${n === 1 ? '' : 's'}`}
            aria-pressed={rating === n}
            className={`text-2xl ${n <= rating ? 'text-yellow-500' : 'text-gray-300'}`}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Add a comment (optional)"
        className="mt-3 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
      />

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Submit review'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700"
        >
          Not now
        </button>
      </div>
    </form>
  )
}

export default ReviewForm