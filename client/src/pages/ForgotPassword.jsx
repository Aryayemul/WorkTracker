import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BookOpen, CheckCircle, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import { requestPasswordReset } from '../api/auth.api'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)

    try {
      const response = await requestPasswordReset(email)
      setSent(true)
      toast.success(response.data.message)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to request a reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary rounded-2xl mb-4">
            <BookOpen className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-semibold text-gray-900">
            i<span className="text-primary">Mocha</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1">Question Creation Tracker</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          {sent ? (
            <div className="text-center">
              <div className="w-12 h-12 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-4">
                <CheckCircle className="text-green-600" size={24} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Check your inbox</h2>
              <p className="text-sm text-gray-500 mt-2 leading-6">
                If an active account exists for <span className="font-medium text-gray-700">{email}</span>,
                you will receive a password reset link shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-5 text-sm font-medium text-primary hover:text-orange-600"
              >
                Try another email
              </button>
            </div>
          ) : (
            <>
              <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center mb-4">
                <Mail className="text-primary" size={21} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Forgot your password?</h2>
              <p className="text-sm text-gray-500 mt-1 mb-6">
                Enter your account email and we’ll send you a secure reset link.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700 mb-1">
                    Email address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                    required
                    autoFocus
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-orange-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? 'Sending reset link...' : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </div>

        <Link
          to="/login"
          className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-gray-800"
        >
          <ArrowLeft size={15} />
          Back to sign in
        </Link>
      </div>
    </div>
  )
}

export default ForgotPassword
