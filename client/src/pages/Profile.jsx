import { useEffect, useState } from 'react'
import { CalendarDays, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react'
import toast from 'react-hot-toast'
import Layout from '../components/layout/Layout'
import Spinner from '../components/ui/Spinner'
import useAuth from '../hooks/useAuth'
import { changePassword, getMe, updateProfile } from '../api/auth.api'

const initialPasswordForm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

const Profile = () => {
  const { user, updateUser } = useAuth()
  const [profile, setProfile] = useState(user)
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  })
  const [passwordForm, setPasswordForm] = useState(initialPasswordForm)
  const [showPasswords, setShowPasswords] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await getMe()
        setProfile(response.data)
        setProfileForm({ name: response.data.name, email: response.data.email })
        updateUser(response.data)
      } catch (error) {
        toast.error(error.response?.data?.error || 'Unable to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
    // The profile is loaded once when this route opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setSavingProfile(true)

    try {
      const response = await updateProfile(profileForm)
      setProfile(response.data.user)
      updateUser(response.data.user, response.data.token)
      toast.success(response.data.message)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()

    if (passwordForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters')
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    setSavingPassword(true)
    try {
      const response = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      })
      setPasswordForm(initialPasswordForm)
      toast.success(response.data.message)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to change password')
    } finally {
      setSavingPassword(false)
    }
  }

  if (loading) return <Layout title="My Profile"><Spinner /></Layout>

  const roleLabel = profile?.role === 'superadmin'
    ? 'Super Admin'
    : profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)
  const joinedDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Not available'

  return (
    <Layout title="My Profile">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white border border-gray-100 rounded-xl p-6 mb-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-2xl font-semibold">
              {profile?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-900">{profile?.name}</h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2 text-sm text-gray-500">
                <span className="flex items-center gap-1.5"><Mail size={15} />{profile?.email}</span>
                <span className="flex items-center gap-1.5"><ShieldCheck size={15} />{roleLabel}</span>
                <span className="flex items-center gap-1.5"><CalendarDays size={15} />Joined {joinedDate}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-gray-100 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 bg-orange-50 rounded-lg flex items-center justify-center">
                <UserRound size={18} className="text-primary" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Personal information</h3>
                <p className="text-xs text-gray-500 mt-0.5">Update how your account appears.</p>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={profileForm.name}
                  onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
                  maxLength={100}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
                <input
                  id="profile-email"
                  type="email"
                  value={profileForm.email}
                  onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
                  maxLength={150}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <input
                  type="text"
                  value={roleLabel}
                  disabled
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-100 bg-gray-50 text-gray-500 text-sm cursor-not-allowed"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-orange-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {savingProfile ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </section>

          <section className="bg-white border border-gray-100 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                <KeyRound size={18} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Change password</h3>
                <p className="text-xs text-gray-500 mt-0.5">Use at least 8 characters.</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {[
                ['currentPassword', 'Current password', 'current-password'],
                ['newPassword', 'New password', 'new-password'],
                ['confirmPassword', 'Confirm new password', 'new-password'],
              ].map(([field, label, autoComplete]) => (
                <div key={field}>
                  <label htmlFor={field} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <div className="relative">
                    <input
                      id={field}
                      type={showPasswords ? 'text' : 'password'}
                      value={passwordForm[field]}
                      onChange={(event) => setPasswordForm({ ...passwordForm, [field]: event.target.value })}
                      autoComplete={autoComplete}
                      minLength={field === 'currentPassword' ? undefined : 8}
                      required
                      className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="submit"
                disabled={savingPassword}
                className="bg-gray-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {savingPassword ? 'Updating...' : 'Update password'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </Layout>
  )
}

export default Profile
