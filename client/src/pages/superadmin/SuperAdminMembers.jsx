import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import { getMembersReport } from '../../api/reports.api'
import { getMemberDetail } from '../../api/reports.api'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import Badge from '../../components/ui/Badge'
import { Search, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react'

const SuperAdminMembers = () => {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [memberDetail, setMemberDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getMembersReport()
        setMembers(res.data.members || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  const handleSelectMember = async (member) => {
    setSelected(member)
    setDetailLoading(true)
    try {
      const res = await getMemberDetail(member.id)
      setMemberDetail(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setDetailLoading(false)
    }
  }

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <Layout title="All Members"><Spinner /></Layout>

  return (
    <Layout title="All Members">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">All Members</h2>
          <p className="text-sm text-gray-500 mt-0.5">{members.length} members</p>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">

        {/* Members list */}
        <div className="space-y-3">
          {filtered.length === 0
            ? <EmptyState title="No members found" />
            : filtered.map(member => (
              <div
                key={member.id}
                onClick={() => handleSelectMember(member)}
                className={`bg-white rounded-xl border p-4 cursor-pointer transition ${
                  selected?.id === member.id
                    ? 'border-primary shadow-sm'
                    : 'border-gray-100 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                    {member.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{member.name}</p>
                    <p className="text-xs text-gray-500">{member.email}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    {parseInt(member.overdue_tasks) > 0 && (
                      <AlertTriangle size={14} className="text-red-500" />
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/superadmin/members/${member.id}`)
                      }}
                      className="flex items-center gap-1 text-xs text-primary hover:text-orange-600 font-medium"
                    >
                      Details
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-gray-50 rounded-lg p-2">
                    <p className="text-sm font-semibold text-gray-900">{member.total_tasks}</p>
                    <p className="text-xs text-gray-500">Tasks</p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-2">
                    <p className="text-sm font-semibold text-orange-700">{member.approved_tasks}</p>
                    <p className="text-xs text-gray-500">Approved</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-2">
                    <p className="text-sm font-semibold text-blue-700">{member.approval_rate_percent}%</p>
                    <p className="text-xs text-gray-500">Rate</p>
                  </div>
                </div>
              </div>
            ))
          }
        </div>

        {/* Member detail panel */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 h-fit">
          {!selected ? (
            <div className="text-center py-12 text-gray-400">
              <TrendingUp size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Select a member to view details</p>
            </div>
          ) : detailLoading ? (
            <Spinner />
          ) : memberDetail ? (
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary text-lg font-semibold">
                  {memberDetail.member.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{memberDetail.member.name}</p>
                  <p className="text-sm text-gray-500">{memberDetail.member.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  { label: 'Total Tasks', value: memberDetail.summary.total_tasks, color: 'bg-blue-50 text-blue-700' },
                  { label: 'Approved', value: memberDetail.summary.approved, color: 'bg-orange-50 text-orange-700' },
                  { label: 'Overdue', value: memberDetail.summary.overdue, color: 'bg-red-50 text-red-700' },
                  { label: 'Questions', value: memberDetail.summary.total_questions, color: 'bg-purple-50 text-purple-700' },
                ].map(s => (
                  <div key={s.label} className={`rounded-lg p-3 ${s.color}`}>
                    <p className="text-lg font-semibold">{s.value || 0}</p>
                    <p className="text-xs opacity-80">{s.label}</p>
                  </div>
                ))}
              </div>

              <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Recent Tasks</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {memberDetail.tasks.slice(0, 8).map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-800 truncate flex-1">{task.task_name}</p>
                    <Badge type={task.status} />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Layout>
  )
}

export default SuperAdminMembers
