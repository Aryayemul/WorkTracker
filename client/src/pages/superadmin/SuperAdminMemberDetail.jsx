import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import { getMemberDetail } from '../../api/reports.api'
import { getActivityReport } from '../../api/reports.api'
import Badge from '../../components/ui/Badge'
import SLABadge from '../../components/tasks/SLABadge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { formatDate, formatDateTime } from '../../utils/formatDate'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

const SuperAdminMemberDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activity, setActivity] = useState([])
  const [activityRange, setActivityRange] = useState('week')
  const [activityLoading, setActivityLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    const fetch = async () => {
      try {
        const [detailRes, actRes] = await Promise.all([
          getMemberDetail(id),
          getActivityReport({ range: 'week', member_id: id })
        ])
        setData(detailRes.data)
        setActivity(actRes.data.daily || [])
      } catch (err) {
        toast.error('Failed to load member details')
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [id])

  const fetchActivity = async (range) => {
    setActivityLoading(true)
    try {
      const res = await getActivityReport({ range, member_id: id })
      setActivity(res.data.daily || [])
    } catch (err) {
      console.error(err)
    } finally {
      setActivityLoading(false)
    }
  }

  const handleRangeChange = (range) => {
    setActivityRange(range)
    fetchActivity(range)
  }

  const activityData = activity.map(d => ({
    ...d,
    label: activityRange === 'week'
      ? new Date(d.date).toLocaleDateString('en', { weekday: 'short' })
      : new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })
  }))

  if (loading) return <Layout title="Member Detail"><Spinner /></Layout>
  if (!data) return <Layout title="Member Detail"><EmptyState title="Member not found" /></Layout>

  const { member, summary, tasks } = data

  const overdueTasks = tasks.filter(t => t.is_overdue)
  const pendingTasks = tasks.filter(t => t.status === 'pending' || t.status === 'inprogress')
  const completedTasks = tasks.filter(t => t.status === 'approved')

  return (
    <Layout title="Member Detail">
      <div className="max-w-5xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate('/superadmin/members')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5 transition"
        >
          <ArrowLeft size={16} />
          Back to members
        </button>

        {/* Member header */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-semibold">
              {member.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{member.name}</h2>
              <p className="text-sm text-gray-500">{member.email}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Member since {formatDate(member.created_at)}
              </p>
            </div>
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-5 gap-3 mt-5">
            {[
              { label: 'Total Tasks', value: summary.total_tasks, color: 'text-blue-600 bg-blue-50' },
              { label: 'Completed', value: summary.approved, color: 'text-orange-600 bg-orange-50' },
              { label: 'Working On It', value: summary.inprogress, color: 'text-purple-600 bg-purple-50' },
              { label: 'Waiting for Review', value: summary.under_review, color: 'text-indigo-600 bg-indigo-50' },
              { label: 'Past Deadline', value: summary.overdue, color: 'text-red-600 bg-red-50' },
            ].map(stat => (
              <div key={stat.label} className={`rounded-lg p-3 text-center ${stat.color}`}>
                <p className="text-2xl font-semibold">{stat.value || 0}</p>
                <p className="text-xs mt-0.5 opacity-80">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 mt-3">
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-lg font-semibold text-gray-900">{summary.total_questions || 0}</p>
              <p className="text-xs text-gray-500">Total Questions Assigned</p>
            </div>
            <div className="bg-orange-50 rounded-lg p-3 text-center">
              <p className="text-lg font-semibold text-orange-700">{summary.approved_questions || 0}</p>
              <p className="text-xs text-gray-500">Questions Completed</p>
            </div>
          </div>
        </div>

        {/* Activity graph */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Daily Activity</h3>
              <p className="text-xs text-gray-400 mt-0.5">Tasks assigned, submitted and completed per day</p>
            </div>
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              {['week', 'month'].map(r => (
                <button
                  key={r}
                  onClick={() => handleRangeChange(r)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    activityRange === r
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {r === 'week' ? 'This week' : 'This month'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-4 mb-3">
            {[
              { color: '#378ADD', label: 'Assigned' },
              { color: '#EF9F27', label: 'Submitted' },
              { color: '#f97316', label: 'Completed' },
            ].map(l => (
              <span key={l.label} className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </div>

          {activityLoading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-gray-200 border-t-primary rounded-full animate-spin" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={activityData} barSize={activityRange === 'month' ? 8 : 20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '0.5px solid #e5e7eb' }} />
                <Bar dataKey="assigned" name="Assigned" fill="#378ADD" radius={[3, 3, 0, 0]} />
                <Bar dataKey="submitted" name="Submitted" fill="#EF9F27" radius={[3, 3, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#f97316" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {[
            { key: 'overview', label: 'All Tasks' },
            { key: 'overdue', label: `Past Deadline (${overdueTasks.length})` },
            { key: 'pending', label: `In Progress (${pendingTasks.length})` },
            { key: 'completed', label: `Completed (${completedTasks.length})` },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition ${
                activeTab === tab.key
                  ? 'bg-primary text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Task list */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Task History</h3>

          {(() => {
            const filtered = activeTab === 'overdue' ? overdueTasks
              : activeTab === 'pending' ? pendingTasks
              : activeTab === 'completed' ? completedTasks
              : tasks

            if (filtered.length === 0) {
              return <EmptyState title="No tasks in this category" />
            }

            return (
              <div className="space-y-3">
                {filtered.map(task => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">{task.task_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {task.client_name} · {task.question_count} questions · {task.revision_rounds} submission(s)
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Assigned {formatDate(task.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {task.is_overdue && (
                        <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-lg font-medium">
                          Past deadline
                        </span>
                      )}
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
          })()}
        </div>
      </div>
    </Layout>
  )
}

export default SuperAdminMemberDetail
