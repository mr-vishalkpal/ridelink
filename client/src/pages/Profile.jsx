import { useAuth } from '../context/AuthContext.jsx'

function Row({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-gray-900">{children}</dd>
    </div>
  )
}

function Profile() {
  const { user } = useAuth()

  return (
    <div className="mx-auto max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-brand-800">Your profile</h1>

      <dl className="mt-6 space-y-3">
        <Row label="Name">{user.name}</Row>
        <Row label="Email">{user.email}</Row>
        <Row label="Role">{user.role}</Row>
        <Row label="Rating">
          {user.ratingCount > 0
            ? `${user.avgRating.toFixed(1)} (${user.ratingCount} reviews)`
            : 'No ratings yet'}
        </Row>
        <Row label="Phone verified">{user.isPhoneVerified ? 'Yes' : 'No'}</Row>
        <Row label="Selfie verified">{user.isSelfieVerified ? 'Yes' : 'No'}</Row>
      </dl>
    </div>
  )
}

export default Profile