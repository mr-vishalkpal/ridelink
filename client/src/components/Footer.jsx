import { Link } from 'react-router'

function Footer() {
  return (
    <footer className="bg-brand-800 text-brand-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">RideLink</p>
          <p className="mt-2 text-sm">
            Share the ride, split the cost. Built for people who travel the same way every day.
          </p>
        </div>

        <div>
          <p className="font-semibold text-white">Quick links</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li>
              <Link to="/" className="hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link to="/rides" className="hover:text-white">
                Find rides
              </Link>
            </li>
            <li>
              <a href="/#how-it-works" className="hover:text-white">
                How it works
              </a>
            </li>
            <li>
              <a href="/#safety" className="hover:text-white">
                Safety
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-white">In an emergency</p>
          <p className="mt-2 text-sm">
            Call{' '}
            <a href="tel:112" className="font-semibold text-white underline">
              112
            </a>{' '}
            for the police, fire or an ambulance.
          </p>
        </div>
      </div>

      <div className="border-t border-brand-700 py-4 text-center text-xs">
        © 2026 RideLink. A college project.
      </div>
    </footer>
  )
}

export default Footer