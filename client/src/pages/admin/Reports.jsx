import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import {
  getOverview, getMembersReport,
  getSLAReport, getActivityReport,
  getTasksReport
} from '../../api/reports.api'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart,
  Pie, Cell, Legend, LineChart, Line
} from 'recharts'
import { Download, TrendingUp, TrendingDown } from 'lucide-react'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'

const COLORS = ['#1D9E75', '#185FA5', '#EF9F27', '#E24B4A', '#7C3AED', '#6B7280']
const TABS = ['Overview', 'Performance', 'SLA', 'Activity']

const Reports = ({
  pageTitle = 'Reports',
  heading = 'Reports & Analytics',
  exportFilename = 'QTrack_Full_Report.xlsx',
}) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(
    TABS.includes(requestedTab) ? requestedTab : 'Overview'
  )
  const [overview, setOverview] = useState(null)
  const [members, setMembers] = useState([])
  const [sla, setSla] = useState(null)
  const [activity, setActivity] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [activityRange, setActivityRange] = useState('week')
  const [activityLoading, setActivityLoading] = useState(false)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [ovRes, memRes, slaRes, actRes, taskRes] = await Promise.all([
          getOverview(),
          getMembersReport(),
          getSLAReport(),
          getActivityReport({ range: 'week' }),
          getTasksReport({})
        ])
        setOverview(ovRes.data)
        setMembers(memRes.data.members || [])
        setSla(slaRes.data)
        setActivity(actRes.data.daily || [])
        setTasks(taskRes.data.tasks || [])
      } catch (err) {
        toast.error('Failed to load reports')
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const fetchActivity = async (range) => {
    setActivityLoading(true)
    try {
      const res = await getActivityReport({ range })
      setActivity(res.data.daily || [])
    } catch (err) {
      console.error(err)
    } finally {
      setActivityLoading(false)
    }
  }

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new()

    // Sheet 1 — Overview
    const overviewData = [{
      'Total Tasks': overview?.tasks?.total_tasks || 0,
      'Completed': overview?.tasks?.approved || 0,
      'Pending': overview?.tasks?.pending || 0,
      'In Progress': overview?.tasks?.inprogress || 0,
      'Under Review': overview?.tasks?.under_review || 0,
      'Needs Correction': overview?.tasks?.changes_needed || 0,
      'Past Deadline': overview?.tasks?.overdue || 0,
      'Total Questions Assigned': overview?.tasks?.total_questions_assigned || 0,
      'Total Questions Completed': overview?.tasks?.total_questions_approved || 0,
    }]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overviewData), 'Overview')

    // Sheet 2 — Member Performance
    const memberData = members.map(m => ({
      Name: m.name,
      Email: m.email,
      'Total Tasks': m.total_tasks,
      'Completed Tasks': m.approved_tasks,
      'Active Tasks': m.active_tasks,
      'Past Deadline': m.overdue_tasks,
      'Questions Assigned': m.total_questions_assigned,
      'Questions Completed': m.total_questions_approved,
      'Approval Rate %': m.approval_rate_percent,
      'Avg Revision Rounds': m.avg_revision_rounds || '—',
    }))
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(memberData), 'Member Performance')

    // Sheet 3 — SLA
    const slaData = (sla?.per_member || []).map(m => ({
      Name: m.name,
      'Total Tasks': m.total_tasks,
      'Met Deadline': m.met_sla,
      'Past Deadline': m.breached,
      'On-time Rate %': m.compliance_percent,
    }))
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(slaData), 'SLA Compliance')

    // Sheet 4 — All Tasks
    const taskData = tasks.map(t => ({
      'Task Name': t.task_name,
      'Client': t.client_name,
      'Member': t.member_name,
      'Questions': t.question_count,
      'Status': t.status,
      'Priority': t.priority,
      'Deadline': new Date(t.eta).toLocaleDateString(),
      'Submission Rounds': t.total_rounds,
      'Past Deadline': t.is_overdue ? 'Yes' : 'No',
    }))
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(taskData), 'All Tasks')

    XLSX.writeFile(wb, exportFilename)
    toast.success('Full report exported successfully')
  }

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    const nextParams = new URLSearchParams(searchParams)
    if (tab === 'Overview') nextParams.delete('tab')
    else nextParams.set('tab', tab)
    setSearchParams(nextParams, { replace: true })
  }

  if (loading) return <Layout title={pageTitle}><Spinner /></Layout>

  const stats = overview?.tasks

  // Chart data
  const statusPieData = [
    { name: 'Completed', value: parseInt(stats?.approved) || 0 },
    { name: 'Working On It', value: parseInt(stats?.inprogress) || 0 },
    { name: 'Not Started', value: parseInt(stats?.pending) || 0 },
    { name: 'Waiting for Review', value: parseInt(stats?.under_review) || 0 },
    { name: 'Needs Correction', value: parseInt(stats?.changes_needed) || 0 },
  ].filter(d => d.value > 0)

  const questionsBarData = members.map(m => ({
    name: m.name.split(' ')[0],
    assigned: parseInt(m.total_questions_assigned) || 0,
    completed: parseInt(m.total_questions_approved) || 0,
  }))

  const approvalBarData = [...members]
    .sort((a, b) => parseFloat(b.approval_rate_percent) - parseFloat(a.approval_rate_percent))
    .map(m => ({
      name: m.name.split(' ')[0],
      rate: parseFloat(m.approval_rate_percent) || 0,
      fullName: m.name,
    }))

  const revisionBarData = [...members]
    .sort((a, b) => parseFloat(a.avg_revision_rounds) - parseFloat(b.avg_revision_rounds))
    .map(m => ({
      name: m.name.split(' ')[0],
      rounds: parseFloat(m.avg_revision_rounds) || 0,
      fullName: m.name,
    }))

  const slaBarData = (sla?.per_member || []).map(m => ({
    name: m.name.split(' ')[0],
    rate: parseFloat(m.compliance_percent) || 0,
    fullName: m.name,
  }))

  const activityData = activity.map(d => ({
    ...d,
    label: activityRange === 'week'
      ? new Date(d.date).toLocaleDateString('en', { weekday: 'short' })
      : new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })
  }))

  // Client breakdown
  const clientMap = {}
  tasks.forEach(t => {
    const client = t.client_name || 'Unknown'
    if (!clientMap[client]) clientMap[client] = { name: client, tasks: 0, questions: 0, completed: 0 }
    clientMap[client].tasks++
    clientMap[client].questions += parseInt(t.question_count) || 0
    if (t.status === 'approved') clientMap[client].completed++
  })
  const clientData = Object.values(clientMap)
    .sort((a, b) => b.tasks - a.tasks)
    .slice(0, 6)
  const maxClient = Math.max(...clientData.map(c => c.tasks), 1)

  // Heatmap color
  const getHeatColor = (count) => {
    if (count === 0) return 'bg-gray-100'
    if (count <= 1) return 'bg-green-100'
    if (count <= 3) return 'bg-green-300'
    if (count <= 5) return 'bg-green-500'
    return 'bg-green-700'
  }

  const CustomBarLabel = ({ x, y, width, value }) => (
    <text x={x + width / 2} y={y - 4} fill="#64748B" textAnchor="middle" fontSize={10}>
      {value}%
    </text>
  )

  return (
    <Layout title={pageTitle}>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{heading}</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {members.length} members · {stats?.total_tasks} tasks · {stats?.total_questions_assigned} questions
          </p>
        </div>
        <button
          onClick={exportToExcel}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition font-medium"
        >
          <Download size={16} />
          Export full report
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === tab
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ══ TAB 1 — OVERVIEW ══ */}
      {activeTab === 'Overview' && (
        <div className="space-y-5">

          {/* Stat cards */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Total Tasks', value: stats?.total_tasks, color: 'text-blue-600 bg-blue-50' },
              { label: 'Completed', value: stats?.approved, color: 'text-green-600 bg-green-50' },
              { label: 'Past Deadline', value: stats?.overdue, color: 'text-red-600 bg-red-50' },
              { label: 'Total Questions', value: stats?.total_questions_assigned, color: 'text-indigo-600 bg-indigo-50' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-5">
                <p className="text-sm text-gray-500 mb-2">{s.label}</p>
                <p className={`text-2xl font-semibold ${s.color.split(' ')[0]}`}>{s.value ?? '—'}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-5">

            {/* Status donut */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Work status breakdown</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={3} dataKey="value">
                    {statusPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" iconSize={8} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Questions bar */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Questions given vs completed per person</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={questionsBarData} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} />
                  <Tooltip />
                  <Legend iconType="circle" iconSize={8} />
                  <Bar dataKey="assigned" name="Given" fill="#185FA5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#1D9E75" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick stats row */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Not Started', value: stats?.pending, color: 'text-yellow-600' },
              { label: 'Working On It', value: stats?.inprogress, color: 'text-blue-600' },
              { label: 'Waiting for Review', value: stats?.under_review, color: 'text-indigo-600' },
              { label: 'Needs Correction', value: stats?.changes_needed, color: 'text-red-600' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 text-center">
                <p className={`text-xl font-semibold ${s.color}`}>{s.value ?? 0}</p>
                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ TAB 2 — PERFORMANCE ══ */}
      {activeTab === 'Performance' && (
        <div className="space-y-5">

          <div className="grid grid-cols-2 gap-5">

            {/* Approval rate bar */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Approval rate per person</h3>
              <p className="text-xs text-gray-400 mb-4">How often work gets approved — higher is better</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={approvalBarData} barSize={28} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickLine={false} tickFormatter={v => `${v}%`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} tickLine={false} width={55} />
                  <Tooltip formatter={v => `${v}%`} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="rate" name="Approval rate" radius={[0, 4, 4, 0]}>
                    {approvalBarData.map((entry, i) => (
                      <Cell key={i} fill={entry.rate >= 80 ? '#1D9E75' : entry.rate >= 60 ? '#EF9F27' : '#E24B4A'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Avg revision rounds */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Average corrections needed</h3>
              <p className="text-xs text-gray-400 mb-4">How many rounds before approval — lower is better</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={revisionBarData} barSize={28} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} tickLine={false} width={55} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="rounds" name="Avg rounds" radius={[0, 4, 4, 0]}>
                    {revisionBarData.map((entry, i) => (
                      <Cell key={i} fill={entry.rounds <= 1.5 ? '#1D9E75' : entry.rounds <= 2.5 ? '#EF9F27' : '#E24B4A'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Performance table */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">Full performance breakdown</h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Member</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Tasks</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Completed</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Approval rate</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Avg corrections</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Questions done</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Past deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {[...members]
                  .sort((a, b) => parseFloat(b.approval_rate_percent) - parseFloat(a.approval_rate_percent))
                  .map((m, i) => {
                    const rate = parseFloat(m.approval_rate_percent) || 0
                    const rateColor = rate >= 80 ? 'text-green-600' : rate >= 60 ? 'text-yellow-600' : 'text-red-600'
                    const rateBg = rate >= 80 ? 'bg-green-50' : rate >= 60 ? 'bg-yellow-50' : 'bg-red-50'
                    return (
                      <tr key={m.id} className="hover:bg-gray-50 transition">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            {i === 0 && <span className="text-xs">🏆</span>}
                            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                              {m.name.charAt(0)}
                            </div>
                            <span className="text-sm font-medium text-gray-900">{m.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">{m.total_tasks}</td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">{m.approved_tasks}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${rate >= 80 ? 'bg-green-500' : rate >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${rate}%` }} />
                            </div>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${rateBg} ${rateColor}`}>{rate}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">{m.avg_revision_rounds || '—'}</td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">{m.total_questions_approved || 0}</td>
                        <td className="px-5 py-3.5">
                          <span className={`text-sm font-medium ${parseInt(m.overdue_tasks) > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                            {m.overdue_tasks}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ TAB 3 — SLA ══ */}
      {activeTab === 'SLA' && (
        <div className="space-y-5">

          {/* Overall SLA stat */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Overall on-time rate', value: `${sla?.overall?.sla_compliance_percent || 0}%`, color: 'text-green-600 bg-green-50' },
              { label: 'Total tasks', value: sla?.overall?.total_tasks, color: 'text-blue-600 bg-blue-50' },
              { label: 'Delivered on time', value: sla?.overall?.met_sla, color: 'text-green-600 bg-green-50' },
              { label: 'Currently past deadline', value: sla?.overall?.currently_breached, color: 'text-red-600 bg-red-50' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-5">
                <p className="text-sm text-gray-500 mb-2">{s.label}</p>
                <p className={`text-2xl font-semibold ${s.color.split(' ')[0]}`}>{s.value ?? '—'}</p>
              </div>
            ))}
          </div>

          {/* SLA bar chart */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-1">On-time delivery rate per person</h3>
            <p className="text-xs text-gray-400 mb-4">Percentage of tasks submitted before the deadline</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={slaBarData} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={v => `${v}%`} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="rate" name="On-time rate" radius={[4, 4, 0, 0]}>
                  {slaBarData.map((entry, i) => (
                    <Cell key={i} fill={entry.rate >= 80 ? '#1D9E75' : entry.rate >= 60 ? '#EF9F27' : '#E24B4A'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* SLA per member table */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">SLA breakdown per person</h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Member</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Total tasks</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">On time</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Past deadline</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">On-time rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(sla?.per_member || []).map(m => {
                  const rate = parseFloat(m.compliance_percent) || 0
                  return (
                    <tr key={m.name} className="hover:bg-gray-50 transition">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                            {m.name.charAt(0)}
                          </div>
                          <span className="text-sm font-medium text-gray-900">{m.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-700">{m.total_tasks}</td>
                      <td className="px-5 py-3.5 text-sm text-green-600 font-medium">{m.met_sla}</td>
                      <td className="px-5 py-3.5 text-sm text-red-600 font-medium">{m.breached}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${rate >= 80 ? 'bg-green-500' : rate >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{rate}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Breached tasks */}
          {sla?.breached_tasks?.length > 0 && (
            <div className="bg-white rounded-xl border border-red-100 overflow-hidden">
              <div className="p-5 border-b border-red-100 bg-red-50">
                <h3 className="text-sm font-semibold text-red-700">
                  Tasks currently past deadline ({sla.breached_tasks.length})
                </h3>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Task</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Member</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Client</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Days past deadline</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {sla.breached_tasks.map(task => (
                    <tr key={task.id} className="hover:bg-red-50 transition">
                      <td className="px-5 py-3 text-sm font-medium text-gray-900">{task.task_name}</td>
                      <td className="px-5 py-3 text-sm text-gray-700">{task.member_name}</td>
                      <td className="px-5 py-3 text-sm text-gray-700">{task.client_name}</td>
                      <td className="px-5 py-3 text-sm text-red-600 font-medium">{Math.round(task.days_overdue)}d</td>
                      <td className="px-5 py-3">
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-lg font-medium capitalize">
                          {task.status?.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══ TAB 4 — ACTIVITY ══ */}
      {activeTab === 'Activity' && (
        <div className="space-y-5">

          {/* Daily activity graph */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Daily team activity</h3>
                <p className="text-xs text-gray-400 mt-0.5">Tasks assigned, submitted and completed per day</p>
              </div>
              <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                {['week', 'month'].map(r => (
                  <button
                    key={r}
                    onClick={() => { setActivityRange(r); fetchActivity(r) }}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                      activityRange === r ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {r === 'week' ? 'This week' : 'This month'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-4 mb-3">
              {[{ color: '#378ADD', label: 'Assigned' }, { color: '#EF9F27', label: 'Submitted' }, { color: '#1D9E75', label: 'Completed' }].map(l => (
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
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={activityData} barSize={activityRange === 'month' ? 8 : 24}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '0.5px solid #e5e7eb' }} />
                  <Bar dataKey="assigned" name="Assigned" fill="#378ADD" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="submitted" name="Submitted" fill="#EF9F27" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#1D9E75" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-2 gap-5">

            {/* Submission heatmap */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Submission heatmap</h3>
              <p className="text-xs text-gray-400 mb-4">Busiest days for submissions</p>
              <div className="grid grid-cols-7 gap-1 mb-1">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <div key={i} className="text-center text-xs text-gray-400">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {activity.slice(-35).map((d, i) => (
                  <div
                    key={i}
                    className={`aspect-square rounded-sm ${getHeatColor(d.submitted)}`}
                    title={`${d.date}: ${d.submitted} submission(s)`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="text-xs text-gray-400">Less</span>
                {['bg-gray-100', 'bg-green-100', 'bg-green-300', 'bg-green-500', 'bg-green-700'].map((c, i) => (
                  <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
                ))}
                <span className="text-xs text-gray-400">More</span>
              </div>
            </div>

            {/* Client breakdown */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Client breakdown</h3>
              <p className="text-xs text-gray-400 mb-4">Tasks and completion rate per client</p>
              {clientData.length === 0 ? (
                <EmptyState title="No client data yet" />
              ) : (
                <div className="space-y-3">
                  {clientData.map((client, i) => {
                    const pct = Math.round((client.tasks / maxClient) * 100)
                    const donePct = client.tasks > 0 ? Math.round((client.completed / client.tasks) * 100) : 0
                    return (
                      <div key={client.name} className="flex items-center gap-3">
                        <span className="text-xs text-gray-400 w-4">{i + 1}</span>
                        <div className="w-20 flex-shrink-0">
                          <p className="text-xs font-medium text-gray-900 truncate">{client.name}</p>
                          <p className="text-xs text-gray-400">{client.questions} Qs</p>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="text-xs text-gray-500">{client.tasks} tasks</span>
                            <span className="text-xs text-green-600 font-medium">{donePct}% done</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-blue-400" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

export default Reports
