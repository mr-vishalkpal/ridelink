import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Field from '../components/Field.jsx'
import { postJson } from '../api.js'

const initialForm = { name: '', email: '', password: '', phone: '', role: 'rider' }

function Register() {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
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
      const { ok, status, data } = await postJson('/api/auth/register', form)

      if (ok) {
        navigate('/login')
        return
      }

      if (status === 400 && data.details) {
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
      <h1 className="text-2xl font-bold text-brand-800">Create your account</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field
          label="Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          autoComplete="name"
        />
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
          autoComplete="new-password"
        />
        <Field
          label="Phone (10 digits)"
          name="phone"
          type="tel"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
          autoComplete="tel"
        />

        <div>
          <label htmlFor="role" className="block text-sm font-medium text-gray-700">
            I want to
          </label>
          <select
            id="role"
            name="role"
            value={form.role}
            onChange={handleChange}
            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2"
          >
            <option value="rider">Find rides (rider)</option>
            <option value="driver">Offer rides (driver)</option>
            <option value="both">Both</option>
          </select>
          {errors.role && <p className="mt-1 text-sm text-red-600">{errors.role}</p>}
        </div>

        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-4 text-sm text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand-700 underline">
          Login
        </Link>
      </p>
    </div>
  )
}

export default Register