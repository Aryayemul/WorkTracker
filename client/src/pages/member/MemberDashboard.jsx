import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getMyTasks } from '../../api/tasks.api'
import { getNotifications } from '../../api/notifications.api'
import SLABadge from '../../components/tasks/SLABadge'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import {
  ClipboardList, CheckCircle, Clock,
  AlertTriangle, Bell, ChevronRight
} from 'lucide-react'

const MemberDashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [tasksRes, notifRes] = await Promise.all([
          getMyTasks(),
          getNotifications()
        ])
        setTasks(tasksRes.data.tasks || [])
        setNotifications(notifRes.data.notifications || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  if (loading) return <Layout title="My Dashboard"><Spinner /></Layout>

  const active = tasks.filter(t => t.status !== 'approved')
  const approved = tasks.filter(t => t.status === 'approved')
  const inReview = tasks.filter(t => t.status === 'under_review')
  const overdue = tasks.filter(t => t.is_overdue)
  const changesNeeded = tasks.filter(t => t.status === 'changes_needed')
  const unread = notifications.filter(n => !n.is_read)

  return (
    <Layout title="My Dashboard">

      {/* Welcome */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Here's an overview of your current tasks
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">Active Tasks</span>
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
              <ClipboardList size={18} className="text-blue-600" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-gray-900">{active.length}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">Under Review</span>
            <div className="w-9 h-9 bg-indigo-50 rounded-lg flex items-center justify-center">
              <Clock size={18} className="text-indigo-600" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-gray-900">{inReview.length}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">Approved</span>
            <div className="w-9 h-9 bg-orange-50 rounded-lg flex items-center justify-center">
              <CheckCircle size={18} className="text-orange-600" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-gray-900">{approved.length}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-500">Overdue</span>
            <div className="w-9 h-9 bg-red-50 rounded-lg flex items-center justify-center">
              <AlertTriangle size={18} className="text-red-600" />
            </div>
          </div>
          <div className="text-2xl font-semibold text-gray-900">{overdue.length}</div>
        </div>
      </div>

      {/* Changes needed alert */}
      {changesNeeded.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-600" />
            <p className="text-sm font-semibold text-red-700">
              {changesNeeded.length} task{changesNeeded.length > 1 ? 's' : ''} need your attention
            </p>
          </div>
          <div className="space-y-2">
            {changesNeeded.map(task => (
              <div
                key={task.id}
                onClick={() => navigate(`/member/tasks/${task.id}`)}
                className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-100 cursor-pointer hover:shadow-sm transition"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{task.task_name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{task.client_name}</p>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">

        {/* Active tasks */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">My Tasks</h3>
            <button
              onClick={() => navigate('/member/tasks')}
              className="text-xs text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {active.length === 0
            ? <EmptyState title="No active tasks" description="You're all caught up!" />
            : (
              <div className="space-y-3">
                {active.slice(0, 5).map(task => (
                  <div
                    key={task.id}
                    onClick={() => navigate(`/member/tasks/${task.id}`)}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{task.task_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{task.client_name} · {task.question_count} Qs</p>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <SLABadge
                        eta={task.eta}
                        status={task.status}
                        submittedAt={task.latest_submission_at}
                      />
                      <Badge type={task.status} />
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>

        {/* Recent notifications */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Bell size={15} />
              Notifications
              {unread.length > 0 && (
                <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {unread.length}
                </span>
              )}
            </h3>
            <button
              onClick={() => navigate('/member/notifications')}
              className="text-xs text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {notifications.length === 0
            ? <EmptyState title="No notifications" />
            : (
              <div className="space-y-2">
                {notifications.slice(0, 5).map(notif => (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-lg text-sm transition ${
                      !notif.is_read ? 'bg-blue-50 border border-blue-100' : 'bg-gray-50'
                    }`}
                  >
                    <p className="text-gray-800 text-xs">{notif.message}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(notif.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      </div>
    </Layout>
  )
}

export default MemberDashboard
