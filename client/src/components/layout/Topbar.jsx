import { Bell } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { useEffect, useState } from 'react'
import { getNotifications } from '../../api/notifications.api'
import { useNavigate } from 'react-router-dom'

const Topbar = ({ title }) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)
  const [showDropdown, setShowDropdown] = useState(false)
  const [notifications, setNotifications] = useState([])

  const fetchUnread = async () => {
    try {
      const res = await getNotifications(false)
      const notifs = res.data.notifications || []
      setNotifications(notifs.slice(0, 5))
      setUnreadCount(res.data.unread_count || 0)
    } catch {
      // silent fail
    }
  }

  useEffect(() => {
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleNotifClick = () => {
    setShowDropdown(!showDropdown)
  }

  const profileRoute = user?.role ? `/${user.role}/profile` : '/login'

  return (
    <header className="fixed top-0 left-56 right-0 h-14 bg-white border-b border-gray-100 flex items-center justify-between px-6 z-30">
      <h1 className="text-sm font-semibold text-gray-900">{title}</h1>
      <div className="flex items-center gap-3">

        {/* Notification bell */}
        <div className="relative">
          <button
            onClick={handleNotifClick}
            className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown */}
          {showDropdown && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowDropdown(false)}
              />

              {/* Dropdown panel */}
              <div className="absolute right-0 top-10 w-80 bg-white rounded-xl border border-gray-100 shadow-lg z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-semibold text-gray-900">Notifications</p>
                  {unreadCount > 0 && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
                      {unreadCount} unread
                    </span>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-gray-400">
                    No notifications
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                    {notifications.map(notif => (
                      <div
                        key={notif.id}
                        className={`px-4 py-3 text-sm ${
                          !notif.is_read ? 'bg-blue-50' : 'bg-white'
                        }`}
                      >
                        <p className={`text-xs ${!notif.is_read ? 'font-medium text-gray-900' : 'text-gray-700'}`}>
                          {notif.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(notif.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer */}
                {user?.role === 'member' && (
                  <div className="px-4 py-3 border-t border-gray-100">
                    <button
                      onClick={() => {
                        setShowDropdown(false)
                        navigate('/member/notifications')
                      }}
                      className="w-full text-xs text-primary font-medium hover:underline text-center"
                    >
                      View all notifications
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* User info */}
        <button
          type="button"
          onClick={() => navigate(profileRoute)}
          className="flex items-center gap-2 pl-3 border-l border-gray-100 hover:text-primary transition"
          aria-label="Open my profile"
        >
          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-xs">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm text-gray-700 font-medium">{user?.name}</span>
        </button>
      </div>
    </header>
  )
}

export default Topbar
