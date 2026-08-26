import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import Layout from '../../components/layout/Layout'
import { getMemberDetail } from '../../api/reports.api'
import Badge from '../../components/ui/Badge'
import SLABadge from '../../components/tasks/SLABadge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { formatDate } from '../../utils/formatDate'
import { ArrowLeft, Plus } from 'lucide-react'
import toast from 'react-hot-toast'




const MemberDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getMemberDetail(id)
        setData(res.data)
      } catch (err) {
        toast.error('Failed to load member details')
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [id])

  if (loading) return <Layout title="Member Detail"><Spinner /></Layout>
  if (!data) return <Layout title="Member Detail"><EmptyState title="Member not found" /></Layout>

  const { member, summary, tasks } = data


  return (
    <Layout title="Member Detail">
      <div className="max-w-4xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate('/admin/workload')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5 transition"
        >
          <ArrowLeft size={16} />
          Back to workload
        </button>

        {/* Member header */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-semibold">
                {member.name.charAt(0)}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{member.name}</h2>
                <p className="text-sm text-gray-500">{member.email}</p>
                <p className="text-xs text-gray-400 mt-0.5">Member since {formatDate(member.created_at)}</p>
              </div>
            </div>
            {user?.role === 'admin' && (
               <button
                  onClick={() => navigate('/admin/assign')}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-orange-600 transition font-medium"
                >
                <Plus size={16} />
                Assign Task
               </button>
            )}
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-5 gap-3 mt-5">
            {[
              { label: 'Total Tasks', value: summary.total_tasks, color: 'text-blue-600 bg-blue-50' },
              { label: 'Approved', value: summary.approved, color: 'text-orange-600 bg-orange-50' },
              { label: 'In Progress', value: summary.inprogress, color: 'text-purple-600 bg-purple-50' },
              { label: 'In Review', value: summary.under_review, color: 'text-indigo-600 bg-indigo-50' },
              { label: 'Overdue', value: summary.overdue, color: 'text-red-600 bg-red-50' },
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
              <p className="text-xs text-gray-500">Questions Approved</p>
            </div>
          </div>
        </div>

        {/* Task list */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Task History</h3>

          {tasks.length === 0
            ? <EmptyState title="No tasks assigned yet" />
            : (
              <div className="space-y-3">
                {tasks.map(task => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer transition"
                    onClick={() => navigate(`/admin/tasks/${task.id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">{task.task_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {task.client_name} · {task.question_count} Qs · {task.revision_rounds} round(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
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
      </div>
    </Layout>
  )
}

export default MemberDetail
