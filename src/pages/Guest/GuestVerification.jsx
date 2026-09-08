// Import React hooks for token verification
import { useEffect, useState } from 'react'

// Import useParams to read token from URL
import { useParams } from 'react-router-dom'

// Import guest service function
import { getGuestVisitByToken } from '../../services/guestService'

// Format date/time values
function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-'
}

// GuestVerification verifies a QR token without requiring login
function GuestVerification() {
  // Token comes from /guest/verify/:token
  const { token } = useParams()

  // Local verification state
  const [pass, setPass] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // Verify QR token with safe Supabase RPC
  useEffect(() => {
    const verifyToken = async () => {
      const { pass: verifiedPass, error } = await getGuestVisitByToken(token)

      if (error) {
        setErrorMessage(error.message)
      }

      setPass(verifiedPass)
      setIsLoading(false)
    }

    verifyToken()
  }, [token])

  // Decide display headline
  const headline = pass
    ? pass.computed_status === 'Active'
      ? 'VALID PASS'
      : pass.computed_status.toUpperCase()
    : 'INVALID PASS'

  // Return public verification UI
  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <section className="mx-auto mt-16 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
          Guest Pass Verification
        </p>

        {isLoading ? (
          <h1 className="mt-3 text-3xl font-bold text-slate-950">Checking pass...</h1>
        ) : (
          <>
            <h1
              className={`mt-3 text-3xl font-bold sm:text-4xl ${
                pass?.computed_status === 'Active'
                  ? 'text-emerald-700'
                  : 'text-slate-950'
              }`}
            >
              {headline}
            </h1>

            {errorMessage && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
                {errorMessage}
              </p>
            )}

            {!pass && !errorMessage && (
              <p className="mt-4 text-sm text-slate-500">
                This QR token was not found.
              </p>
            )}

            {pass && (
              <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span className="font-bold text-slate-900">Property:</span>{' '}
                  {pass.building_id}
                </p>
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span className="font-bold text-slate-900">Unit:</span>{' '}
                  {pass.flat_number}
                </p>
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span className="font-bold text-slate-900">Guests:</span>{' '}
                  {pass.guest_count}
                </p>
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span className="font-bold text-slate-900">Names:</span>{' '}
                  {(pass.guest_names || []).join(', ') || '-'}
                </p>
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 sm:col-span-2">
                  <span className="font-bold text-slate-900">Valid From:</span>{' '}
                  {formatDateTime(pass.valid_from)}
                </p>
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 sm:col-span-2">
                  <span className="font-bold text-slate-900">Valid Until:</span>{' '}
                  {formatDateTime(pass.valid_until)}
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  )
}

// Export public verification page
export default GuestVerification
