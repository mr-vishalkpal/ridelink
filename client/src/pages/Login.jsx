import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Field from '../components/Field.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrors({})
    setFormError('')
    setLoading(true)

    try {
      const { ok, data } = await login(form.email, form.password)

      if (ok) {
        navigate('/')
        return
      }

      if (data.details) {
        const fieldErrors = {}
        data.details.forEach((d) => {
          fieldErrors[d.field] = d.message
        })
        setErrors(fieldErrors)
      } else {
        setFormError(data.error || 'Something went wrong')
      }
    } catch {
      setFormError('Could not reach the server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">Login</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" />
        <Field label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} autoComplete="current-password" />

        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-gray-900 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p className="mt-4 text-sm text-gray-600">
        New here?{' '}
        <Link to="/register" className="font-medium text-gray-900 underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}

export default Login