import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Field from '../components/Field.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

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
        const back = location.state?.from
        navigate(back ? `${back.pathname}${back.search}` : '/', { replace: true })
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
    <div className="mx-auto max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-brand-800">Login</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          autoComplete="email"
        />
        <Field
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="current-password"
        />

        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p className="mt-4 text-sm text-gray-600">
        New here?{' '}
        <Link to="/register" className="font-medium text-brand-700 underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}

export default Login