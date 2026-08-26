import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getWorkload } from '../../api/tasks.api'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { useNavigate } from 'react-router-dom'
import { Plus, AlertTriangle } from 'lucide-react'

const MemberWorkload = () => {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getWorkload()
        setMembers(res.data.members || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  const maxQ = Math.max(...members.map(m => parseInt(m.pending_questions) || 0), 1)

  if (loading) return <Layout title="Member Workload"><Spinner /></Layout>

  return (
    <Layout title="Member Workload">

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Member Workload</h2>
          <p className="text-sm text-gray-500 mt-0.5">{members.length} active members</p>
        </div>
        <button
          onClick={() => navigate('/admin/assign')}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-orange-600 transition font-medium"
        >
          <Plus size={16} />
          Assign Task
        </button>
      </div>

      {members.length === 0
        ? <EmptyState title="No members found" />
        : (
          <div className="grid grid-cols-1 gap-4">
            {members.map((member) => {
              const pending = parseInt(member.pending_questions) || 0
              const pct = Math.round((pending / maxQ) * 100)
              const barColor = pct < 35 ? 'bg-orange-400' : pct < 70 ? 'bg-yellow-400' : 'bg-red-400'

              return (
                <div
                  key={member.id}
                  className="bg-white rounded-xl border border-gray-100 p-5 cursor-pointer hover:shadow-sm transition"
                  onClick={() => navigate(`/admin/members/${member.id}`)}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{member.name}</p>
                        <p className="text-xs text-gray-500">{member.email}</p>
                      </div>
                    </div>
                    {parseInt(member.overdue_tasks) > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded-lg">
                        <AlertTriangle size={13} />
                        {member.overdue_tasks} overdue
                      </div>
                    )}
                  </div>

                  {/* Workload bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                      <span>Pending questions</span>
                      <span className="font-medium text-gray-900">{pending} Qs</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-5 gap-3">
                    {[
                      { label: 'Active', value: member.active_tasks, color: 'text-blue-600 bg-blue-50' },
                      { label: 'Pending', value: member.pending_tasks, color: 'text-yellow-600 bg-yellow-50' },
                      { label: 'In Progress', value: member.inprogress_tasks, color: 'text-purple-600 bg-purple-50' },
                      { label: 'In Review', value: member.under_review_tasks, color: 'text-indigo-600 bg-indigo-50' },
                      { label: 'Approved', value: member.completed_tasks, color: 'text-orange-600 bg-orange-50' },
                    ].map(stat => (
                      <div key={stat.label} className={`rounded-lg p-2.5 text-center ${stat.color}`}>
                        <p className="text-lg font-semibold">{stat.value || 0}</p>
                        <p className="text-xs mt-0.5 opacity-80">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )
      }
    </Layout>
  )
}

export default MemberWorkload