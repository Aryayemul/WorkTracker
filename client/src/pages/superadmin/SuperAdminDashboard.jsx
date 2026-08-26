import { useEffect, useState, useRef } from 'react'
import Layout from '../../components/layout/Layout'
import {
  getOverview, getMembersReport,
  getSLAReport, getActivityReport
} from '../../api/reports.api'
import Spinner from '../../components/ui/Spinner'
import { useNavigate } from 'react-router-dom'
import {
  Users, ClipboardList, CheckCircle,
  AlertTriangle, BarChart2, Shield,
  TrendingUp, ChevronDown
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart,
  Line, Legend
} from 'recharts'
import { getTasksReport } from '../../api/reports.api'

const StatCard = ({ label, value, icon: Icon, color, bg, onClick }) => (
  <button
    type="button"
    className="w-full bg-white rounded-xl border border-gray-100 p-5 text-left cursor-pointer hover:shadow-sm hover:border-gray-200 transition focus:outline-none focus:ring-2 focus:ring-primary/30"
    onClick={onClick}
    aria-label={`View ${label} statistics`}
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

const SuperAdminDashboard = () => {
  const navigate = useNavigate()
  const [overview, setOverview] = useState(null)
  const [members, setMembers] = useState([])
  const [sla, setSla] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [activityRange, setActivityRange] = useState('week')
  const [activityMode, setActivityMode] = useState('team')
  const [selectedMember, setSelectedMember] = useState(null)
  const [activityLoading, setActivityLoading] = useState(false)
  const [showMemberDrop, setShowMemberDrop] = useState(false)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [ovRes, memRes, slaRes, actRes] = await Promise.all([
          getOverview(),
          getMembersReport(),
          getSLAReport(),
          getActivityReport({ range: 'week' })
        ])
        setOverview(ovRes.data)
        setMembers(memRes.data.members || [])
        setSla(slaRes.data)
        setActivity(actRes.data.daily || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const fetchActivity = async (range, memberId) => {
    setActivityLoading(true)
    try {
      const params = { range }
      if (memberId) params.member_id = memberId
      const res = await getActivityReport(params)
      setActivity(res.data.daily || [])
    } catch (err) {
      console.error(err)
    } finally {
      setActivityLoading(false)
    }
  }

  const handleRangeChange = (range) => {
    setActivityRange(range)
    fetchActivity(range, activityMode === 'person' ? selectedMember?.id : null)
  }

  const handleModeChange = (mode) => {
    setActivityMode(mode)
    if (mode === 'team') {
      setSelectedMember(null)
      fetchActivity(activityRange, null)
    }
  }

  const handleMemberSelect = (member) => {
    setSelectedMember(member)
    setShowMemberDrop(false)
    fetchActivity(activityRange, member.id)
  }

  // Format date labels
  const formatActivityLabel = (date) => {
    const d = new Date(date)
    return activityRange === 'week'
      ? d.toLocaleDateString('en', { weekday: 'short' })
      : d.toLocaleDateString('en', { month: 'short', day: 'numeric' })
  }

  const activityData = activity.map(d => ({
    ...d,
    label: formatActivityLabel(d.date)
  }))

  // On-time trend from SLA data
  const slaPerMember = sla?.per_member || []
  const onTimeTrend = slaPerMember.map(m => ({
    name: m.name.split(' ')[0],
    rate: parseFloat(m.compliance_percent) || 0
  }))

  // Client breakdown from tasks (mocked from overview for now)
  const stats = overview?.tasks

  if (loading) return <Layout title="System Overview"><Spinner /></Layout>

  return (
    <Layout title="System Overview">

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
          <Shield size={20} className="text-purple-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Super Admin Dashboard</h2>
          <p className="text-sm text-gray-500">Complete system overview</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Members" value={overview?.members?.total_members} icon={Users} color="text-blue-600" bg="bg-blue-50" onClick={() => navigate('/superadmin/members')} />
        <StatCard label="Total Tasks" value={stats?.total_tasks} icon={ClipboardList} color="text-indigo-600" bg="bg-indigo-50" onClick={() => navigate('/superadmin/tasks')} />
        <StatCard label="Completed" value={stats?.approved} icon={CheckCircle} color="text-orange-600" bg="bg-orange-50" onClick={() => navigate('/superadmin/tasks?status=approved')} />
        <StatCard label="Past Deadline" value={stats?.overdue} icon={AlertTriangle} color="text-red-600" bg="bg-red-50" onClick={() => navigate('/superadmin/tasks?overdue=true')} />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Not Started" value={stats?.pending} icon={ClipboardList} color="text-yellow-600" bg="bg-yellow-50" onClick={() => navigate('/superadmin/tasks?status=pending')} />
        <StatCard label="Waiting for Review" value={stats?.under_review} icon={ClipboardList} color="text-purple-600" bg="bg-purple-50" onClick={() => navigate('/superadmin/tasks?status=under_review')} />
        <StatCard label="On-time delivery rate" value={`${sla?.overall?.sla_compliance_percent || 0}%`} icon={BarChart2} color="text-orange-600" bg="bg-orange-50" onClick={() => navigate('/superadmin/reports?tab=SLA')} />
      </div>

      {/* ── Daily Activity Graph ── */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Daily Activity</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {activityMode === 'team' ? 'Whole team combined' : selectedMember ? selectedMember.name : 'Select a member'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Mode toggle */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              {['team', 'person'].map(mode => (
                <button
                  key={mode}
                  onClick={() => handleModeChange(mode)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    activityMode === mode
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {mode === 'team' ? 'Whole team' : 'Per person'}
                </button>
              ))}
            </div>

            {/* Member selector */}
            {activityMode === 'person' && (
              <div className="relative">
                <button
                  onClick={() => setShowMemberDrop(!showMemberDrop)}
                  className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 hover:bg-gray-50 transition"
                >
                  {selectedMember ? (
                    <>
                      <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                        {selectedMember.name.charAt(0)}
                      </div>
                      {selectedMember.name.split(' ')[0]}
                    </>
                  ) : 'Select member'}
                  <ChevronDown size={12} />
                </button>
                {showMemberDrop && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowMemberDrop(false)} />
                    <div className="absolute right-0 top-9 bg-white border border-gray-100 rounded-xl shadow-lg z-20 min-w-40 overflow-hidden">
                      {members.map(m => (
                        <button
                          key={m.id}
                          onClick={() => handleMemberSelect(m)}
                          className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-gray-50 text-left transition"
                        >
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                            {m.name.charAt(0)}
                          </div>
                          <span className="text-xs text-gray-700">{m.name}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Range toggle */}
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
        </div>

        {/* Legend */}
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
        ) : activityMode === 'person' && !selectedMember ? (
          <div className="h-48 flex items-center justify-center text-sm text-gray-400">
            Select a member to view their activity
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={activityData} barSize={activityRange === 'month' ? 8 : 20}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '0.5px solid #e5e7eb' }}
              />
              <Bar dataKey="assigned" name="Assigned" fill="#378ADD" radius={[3, 3, 0, 0]} />
              <Bar dataKey="submitted" name="Submitted" fill="#EF9F27" radius={[3, 3, 0, 0]} />
              <Bar dataKey="completed" name="Completed" fill="#f97316" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── On-time delivery trend ── */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">On-time delivery rate</h3>
            <p className="text-xs text-gray-400 mt-0.5">Per member — how often they submit before deadline</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-semibold text-orange-600">
              {sla?.overall?.sla_compliance_percent || 0}%
            </span>
            <span className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded-lg font-medium">
              overall
            </span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={onTimeTrend} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} />
            <YAxis tick={{ fontSize: 11 }} tickLine={false} domain={[0, 100]} tickFormatter={v => `${v}%`} />
            <Tooltip formatter={v => `${v}%`} contentStyle={{ fontSize: 12, borderRadius: 8, border: '0.5px solid #e5e7eb' }} />
            <Bar dataKey="rate" name="On-time rate" fill="#f97316" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">

        {/* ── Top performers ── */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Top performers</h3>
            <button onClick={() => navigate('/superadmin/members')} className="text-xs text-primary hover:underline">
              View all
            </button>
          </div>
          <div className="space-y-3">
            {[...members]
              .sort((a, b) => parseFloat(b.approval_rate_percent) - parseFloat(a.approval_rate_percent))
              .slice(0, 5)
              .map((m, i) => {
                const rate = parseFloat(m.approval_rate_percent) || 0
                const color = rate >= 80 ? '#f97316' : rate >= 60 ? '#EF9F27' : '#E24B4A'
                const pillBg = rate >= 80 ? 'bg-orange-50 text-orange-700' : rate >= 60 ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-700'
                return (
                  <div key={m.id} className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-4 font-medium">{i + 1}</span>
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium flex-shrink-0">
                      {m.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-gray-900 truncate">{m.name}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 ${pillBg}`}>
                          {rate}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${rate}%`, background: color }} />
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{m.total_questions_approved} questions completed</p>
                    </div>
                  </div>
                )
              })}
          </div>
        </div>

        {/* ── Submission heatmap ── */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Submission activity</h3>
              <p className="text-xs text-gray-400 mt-0.5">Busiest days for submissions</p>
            </div>
          </div>
          <HeatmapCalendar activity={activity} />
        </div>
      </div>

      {/* ── Client breakdown ── */}
      <ClientBreakdown tasks={overview} />

      {/* ── Quick links ── */}
      <div className="grid grid-cols-2 gap-4 mt-6">
        {[
          { label: 'All tasks', desc: 'Every task across all teams', path: '/superadmin/tasks', color: 'text-blue-600 bg-blue-50' },
          { label: 'Full reports', desc: 'Detailed analytics and exports', path: '/superadmin/reports', color: 'text-orange-600 bg-orange-50' },
        ].map(item => (
          <div key={item.path} onClick={() => navigate(item.path)} className="bg-white rounded-xl border border-gray-100 p-5 cursor-pointer hover:shadow-sm transition">
            <span className={`inline-flex text-xs font-medium px-2.5 py-1 rounded-lg ${item.color} mb-3`}>{item.label}</span>
            <p className="text-sm text-gray-500">{item.desc}</p>
          </div>
        ))}
      </div>

    </Layout>
  )
}

// ── Heatmap component ──
const HeatmapCalendar = ({ activity }) => {
  const getColor = (count) => {
    if (count === 0) return 'bg-gray-100'
    if (count <= 1) return 'bg-orange-100'
    if (count <= 3) return 'bg-orange-300'
    if (count <= 5) return 'bg-orange-500'
    return 'bg-orange-700'
  }

  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {days.map((d, i) => (
          <div key={i} className="text-center text-xs text-gray-400">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {activity.slice(-35).map((d, i) => (
          <div
            key={i}
            className={`aspect-square rounded-sm ${getColor(d.submitted)}`}
            title={`${d.date}: ${d.submitted} submission(s)`}
          />
        ))}
      </div>
      <div className="flex items-center gap-2 mt-3">
        <span className="text-xs text-gray-400">Less</span>
        {['bg-gray-100', 'bg-orange-100', 'bg-orange-300', 'bg-orange-500', 'bg-orange-700'].map((c, i) => (
          <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
        ))}
        <span className="text-xs text-gray-400">More</span>
      </div>
    </div>
  )
}

// ── Client breakdown component ──
const ClientBreakdown = ({ tasks }) => {
  const [clientData, setClientData] = useState([])


  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getTasksReport({})
        const taskList = res.data.tasks || []

        // Group by client
        const clientMap = {}
        taskList.forEach(t => {
          const client = t.client_name || 'Unknown'
          if (!clientMap[client]) {
            clientMap[client] = { name: client, tasks: 0, questions: 0, completed: 0 }
          }
          clientMap[client].tasks++
          clientMap[client].questions += parseInt(t.question_count) || 0
          if (t.status === 'approved') clientMap[client].completed++
        })

        const sorted = Object.values(clientMap).sort((a, b) => b.tasks - a.tasks).slice(0, 6)
        setClientData(sorted)
      } catch (err) {
        console.error(err)
      }
    }
    fetch()
  }, [])

  const max = Math.max(...clientData.map(c => c.tasks), 1)

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Client breakdown</h3>
          <p className="text-xs text-gray-400 mt-0.5">Which clients have the most tasks</p>
        </div>
      </div>
      {clientData.length === 0 ? (
        <div className="text-center py-6 text-sm text-gray-400">No client data yet</div>
      ) : (
        <div className="space-y-3">
          {clientData.map((client, i) => {
            const pct = Math.round((client.tasks / max) * 100)
            const completionPct = client.tasks > 0 ? Math.round((client.completed / client.tasks) * 100) : 0
            return (
              <div key={client.name} className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-4">{i + 1}</span>
                <div className="w-24 flex-shrink-0">
                  <p className="text-xs font-medium text-gray-900 truncate">{client.name}</p>
                  <p className="text-xs text-gray-400">{client.questions} questions</p>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-500">{client.tasks} tasks</span>
                    <span className="text-xs text-orange-600 font-medium">{completionPct}% done</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default SuperAdminDashboard
