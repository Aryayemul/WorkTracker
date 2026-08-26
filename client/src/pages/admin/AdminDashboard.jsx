import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getOverview } from '../../api/reports.api'
import { getPendingReviews } from '../../api/reviews.api'
import { getWorkload } from '../../api/tasks.api'
import SLABadge from '../../components/tasks/SLABadge'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList, CheckCircle, Clock,
  AlertTriangle, Users, FileCheck, TrendingUp
} from 'lucide-react'

const StatCard = ({ label, value, icon: Icon, color, bg, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full bg-white rounded-xl border border-gray-100 p-5 text-left hover:border-primary/30 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
    aria-label={`View ${label}`}
  >
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm text-gray-500">{label}</span>
      <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center`}>
        <Icon size={18} className={color} />
      </div>
    </div>
    <div className="text-2xl font-semibold text-gray-900">{value ?? '—'}</div>
  </button>
)

const AdminDashboard = () => {
  const navigate = useNavigate()
  const [overview, setOverview] = useState(null)
  const [pendingReviews, setPendingReviews] = useState([])
  const [workload, setWorkload] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [overviewRes, reviewsRes, workloadRes] = await Promise.all([
          getOverview(),
          getPendingReviews(),
          getWorkload()
        ])
        setOverview(overviewRes.data)
        setPendingReviews(reviewsRes.data.pending_reviews || [])
        setWorkload(workloadRes.data.members || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  if (loading) return <Layout title="Dashboard"><Spinner /></Layout>

  const stats = overview?.tasks

  return (
    <Layout title="Dashboard">

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Tasks"
          value={stats?.total_tasks}
          icon={ClipboardList}
          color="text-blue-600"
          bg="bg-blue-50"
          onClick={() => navigate('/admin/tasks')}
        />
        <StatCard
          label="Approved"
          value={stats?.approved}
          icon={CheckCircle}
          color="text-orange-600"
          bg="bg-orange-50"
          onClick={() => navigate('/admin/tasks?status=approved')}
        />
        <StatCard
          label="Under Review"
          value={stats?.under_review}
          icon={FileCheck}
          color="text-indigo-600"
          bg="bg-indigo-50"
          onClick={() => navigate('/admin/tasks?status=under_review')}
        />
        <StatCard
          label="Overdue"
          value={stats?.overdue}
          icon={AlertTriangle}
          color="text-red-600"
          bg="bg-red-50"
          onClick={() => navigate('/admin/tasks?overdue=true')}
        />
      </div>

      {/* Second row stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Pending"
          value={stats?.pending}
          icon={Clock}
          color="text-yellow-600"
          bg="bg-yellow-50"
          onClick={() => navigate('/admin/tasks?status=pending')}
        />
        <StatCard
          label="In Progress"
          value={stats?.inprogress}
          icon={TrendingUp}
          color="text-purple-600"
          bg="bg-purple-50"
          onClick={() => navigate('/admin/tasks?status=inprogress')}
        />
        <StatCard
          label="Total Questions Assigned"
          value={stats?.total_questions_assigned}
          icon={ClipboardList}
          color="text-blue-600"
          bg="bg-blue-50"
          onClick={() => navigate('/admin/tasks')}
        />
      </div>

      <div className="grid grid-cols-2 gap-6">

        {/* Pending Reviews */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 text-sm">
              Pending Reviews
              {pendingReviews.length > 0 && (
                <span className="ml-2 bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full font-medium">
                  {pendingReviews.length}
                </span>
              )}
            </h2>
            <button
              onClick={() => navigate('/admin/tasks?status=under_review')}
              className="text-xs text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {pendingReviews.length === 0
            ? <EmptyState title="No pending reviews" description="All submissions have been reviewed" />
            : (
              <div className="space-y-3">
                {pendingReviews.slice(0, 5).map((item) => (
                  <div
                    key={item.submission_id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition"
                    onClick={() => navigate(`/admin/review/${item.submission_id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.task_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.member_name} · Round {item.round_number} · {item.client_name}
                      </p>
                    </div>
                    <div className="text-right">
                      <SLABadge
                        eta={item.eta}
                        status="under_review"
                        submittedAt={item.submitted_at}
                      />
                      <p className="text-xs text-gray-400 mt-1">{item.question_count} Qs</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>

        {/* Member Workload */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
              <Users size={16} />
              Member Workload
            </h2>
            <button
              onClick={() => navigate('/admin/workload')}
              className="text-xs text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {workload.length === 0
            ? <EmptyState title="No members found" />
            : (
              <div className="space-y-3">
                {workload.map((member) => {
                  const total = parseInt(member.pending_questions) || 0
                  const max = Math.max(...workload.map(m => parseInt(m.pending_questions) || 0), 1)
                  const pct = Math.round((total / max) * 100)
                  const barColor = pct < 35 ? 'bg-orange-400' : pct < 70 ? 'bg-yellow-400' : 'bg-red-400'

                  return (
                    <div
                      key={member.id}
                      className="cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition"
                      onClick={() => navigate(`/admin/members/${member.id}`)}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                            {member.name.charAt(0)}
                          </div>
                          <span className="text-sm font-medium text-gray-900">{member.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {parseInt(member.overdue_tasks) > 0 && (
                            <span className="text-xs text-red-500 font-medium">
                              {member.overdue_tasks} overdue
                            </span>
                          )}
                          {parseInt(member.under_review_tasks) > 0 && (
                            <span className="text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">
                              {member.under_review_tasks} to review
                            </span>
                          )}
                          <span className="text-xs text-gray-500">{total} Qs</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          }
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-6 bg-white rounded-xl border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-900 text-sm mb-4">Quick Actions</h2>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/admin/assign')}
            className="px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-orange-600 transition font-medium"
          >
            + Assign New Task
          </button>
          <button
            onClick={() => navigate('/admin/tasks')}
            className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 transition font-medium"
          >
            View All Tasks
          </button>
          <button
            onClick={() => navigate('/admin/reports')}
            className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 transition font-medium"
          >
            View Reports
          </button>
          <button
            onClick={() => navigate('/admin/workload')}
            className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 transition font-medium"
          >
            Member Workload
          </button>
        </div>
      </div>

    </Layout>
  )
}

export default AdminDashboard
