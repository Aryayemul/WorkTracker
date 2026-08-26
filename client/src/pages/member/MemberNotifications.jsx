import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import {
  getNotifications, markAsRead,
  markAllAsRead, deleteNotification
} from '../../api/notifications.api'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { Bell, CheckCheck, Trash2, CheckCircle, XCircle, ClipboardList, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'

const getNotifIcon = (type) => {
  switch (type) {
    case 'task_assigned': return <ClipboardList size={16} className="text-blue-600" />
    case 'task_approved': return <CheckCircle size={16} className="text-orange-600" />
    case 'task_rejected': return <XCircle size={16} className="text-red-600" />
    case 'sla_warning': return <AlertTriangle size={16} className="text-yellow-600" />
    case 'sla_breached': return <AlertTriangle size={16} className="text-red-600" />
    default: return <Bell size={16} className="text-gray-400" />
  }
}

const getNotifBg = (type, isRead) => {
  if (isRead) return 'bg-white'
  switch (type) {
    case 'task_assigned': return 'bg-blue-50 border-blue-100'
    case 'task_approved': return 'bg-orange-50 border-orange-100'
    case 'task_rejected': return 'bg-red-50 border-red-100'
    case 'sla_warning': return 'bg-yellow-50 border-yellow-100'
    default: return 'bg-gray-50 border-gray-100'
  }
}

const MemberNotifications = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [unreadOnly, setUnreadOnly] = useState(false)

  const fetchNotifs = async () => {
    try {
      const res = await getNotifications(unreadOnly)
      setNotifications(res.data.notifications || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotifs() }, [unreadOnly])

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id)
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      )
    } catch (err) {
      toast.error('Failed to mark as read')
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead()
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      toast.success('All notifications marked as read')
    } catch (err) {
      toast.error('Failed to mark all as read')
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
      toast.success('Notification deleted')
    } catch (err) {
      toast.error('Failed to delete')
    }
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <Layout title="Notifications">

      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {unreadCount} unread · {notifications.length} total
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setUnreadOnly(!unreadOnly)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium transition ${
                unreadOnly
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Unread only
            </button>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition font-medium"
              >
                <CheckCheck size={13} />
                Mark all read
              </button>
            )}
          </div>
        </div>

        {loading ? <Spinner /> : notifications.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100">
            <EmptyState
              title="No notifications"
              description="You're all caught up!"
            />
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(notif => (
              <div
                key={notif.id}
                className={`flex items-start gap-3 p-4 rounded-xl border transition ${getNotifBg(notif.type, notif.is_read)}`}
              >
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  {getNotifIcon(notif.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!notif.is_read ? 'font-medium text-gray-900' : 'text-gray-700'}`}>
                    {notif.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(notif.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {!notif.is_read && (
                    <button
                      onClick={() => handleMarkRead(notif.id)}
                      className="p-1.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
                      title="Mark as read"
                    >
                      <CheckCircle size={15} />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(notif.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}

export default MemberNotifications