import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, CheckCircle, Eye, EyeOff, KeyRound } from 'lucide-react'
import toast from 'react-hot-toast'
import { resetPassword } from '../api/auth.api'

const PasswordInput = ({ id, label, value, onChange, visible, onToggle }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        minLength={8}
        autoComplete="new-password"
        required
        className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  </div>
)

const ResetPassword = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [complete, setComplete] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const response = await resetPassword({ token, password })
      setComplete(true)
      toast.success(response.data.message)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to reset password')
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
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          {!token ? (
            <div className="text-center">
              <h2 className="text-lg font-semibold text-gray-900">Reset link is missing</h2>
              <p className="text-sm text-gray-500 mt-2">Request a new link to reset your password.</p>
              <Link
                to="/forgot-password"
                className="inline-block mt-5 text-sm font-medium text-primary hover:text-orange-600"
              >
                Request a reset link
              </Link>
            </div>
          ) : complete ? (
            <div className="text-center">
              <div className="w-12 h-12 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-4">
                <CheckCircle className="text-green-600" size={24} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Password updated</h2>
              <p className="text-sm text-gray-500 mt-2">Your new password is ready to use.</p>
              <Link
                to="/login"
                className="inline-block w-full mt-6 bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-orange-600 transition"
              >
                Continue to sign in
              </Link>
            </div>
          ) : (
            <>
              <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center mb-4">
                <KeyRound className="text-primary" size={21} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Create a new password</h2>
              <p className="text-sm text-gray-500 mt-1 mb-6">Use at least 8 characters.</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <PasswordInput
                  id="new-password"
                  label="New password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  visible={showPassword}
                  onToggle={() => setShowPassword(!showPassword)}
                />
                <PasswordInput
                  id="confirm-password"
                  label="Confirm new password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  visible={showPassword}
                  onToggle={() => setShowPassword(!showPassword)}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-orange-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? 'Updating password...' : 'Reset password'}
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

export default ResetPassword
