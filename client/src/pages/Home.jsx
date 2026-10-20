import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL

function Home() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('backend unreachable'))
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">RideLink</h1>
      <p className="mt-2 text-gray-600">Backend status: {status}</p>
    </div>
  )
}

export default Home