import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getWorkload, assignTask } from '../../api/tasks.api'
import { getMembersReport, getSLAReport } from '../../api/reports.api'
import Spinner from '../../components/ui/Spinner'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import toast from 'react-hot-toast'
import { Upload, X, AlertCircle, Trophy, ThumbsUp, Info } from 'lucide-react'

const QUESTION_TYPES = [
  { value: 'Code based MCQs', label: 'Coding-based MCQs' },
  { value: 'Senario based MCQs', label: 'Scenario-based MCQs' },
  { value: 'Concept based MCQs', label: 'Concept-based MCQs' },
]

// ── Smart Score Calculator ──────────────────────
const calculateSmartScore = (member, slaMap, maxWorkload) => {
  const approvalRate = parseFloat(member.approval_rate_percent) || 0
  const onTimeRate = parseFloat(slaMap[member.name]?.compliance_percent) || 0

  const pending = parseInt(member.pending_questions) || 0
  const workloadScore = maxWorkload > 0
    ? Math.round((1 - pending / maxWorkload) * 100)
    : 100

  const avgRounds = parseFloat(member.avg_revision_rounds) || 1
  const roundsScore = Math.min(100, Math.round((1 / avgRounds) * 100))

  const smartScore = Math.round(
    approvalRate * 0.35 +
    onTimeRate   * 0.25 +
    workloadScore * 0.25 +
    roundsScore  * 0.15
  )

  // Generate short reason
  const reasons = []
  if (approvalRate >= 80) reasons.push('High approval rate')
  else if (approvalRate < 50) reasons.push('Low approval rate')

  if (parseInt(member.overdue_tasks) > 0) {
    reasons.push(`${member.overdue_tasks} overdue task(s)`)
  } else if (onTimeRate >= 80) {
    reasons.push('Delivers on time')
  }

  if (pending === 0) reasons.push('No pending work')
  else if (pending > 30) reasons.push('High workload')
  else reasons.push(`${pending} Qs pending`)

  if (!member.avg_revision_rounds) reasons.push('No task history yet')

  const reason = reasons.slice(0, 2).join(' · ')

  const badge = smartScore >= 80 ? 'recommended'
    : smartScore >= 60 ? 'good'
    : smartScore >= 40 ? 'average'
    : 'busy'

  return {
    smartScore,
    approvalRate,
    onTimeRate,
    workloadScore,
    roundsScore,
    pending,
    reason,
    badge
  }
}

// ── Score bar mini component ─────────────────────
const ScoreBar = ({ label, value, suffix = '%' }) => (
  <div className="mb-2">
    <div className="flex justify-between mb-1">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-medium text-gray-700">{value}{suffix}</span>
    </div>
    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full ${
          value >= 80 ? 'bg-green-500' : value >= 60 ? 'bg-yellow-500' : 'bg-red-400'
        }`}
        style={{ width: `${value}%` }}
      />
    </div>
  </div>
)

// ── Badge config ─────────────────────────────────
const BADGE = {
  recommended: { label: '🏆 Recommended', bg: 'bg-green-100 text-green-800', border: 'border-green-400' },
  good:        { label: '👍 Good choice',  bg: 'bg-blue-100 text-blue-800',   border: 'border-blue-300' },
  average:     { label: '⚠️ Average',      bg: 'bg-yellow-100 text-yellow-800', border: 'border-yellow-300' },
  busy:        { label: '🔴 Overloaded',   bg: 'bg-red-100 text-red-700',     border: 'border-red-300' },
}

const AssignTask = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.role === 'superadmin' ? '/superadmin' : '/admin'
  const [rankedMembers, setRankedMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [file, setFile] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [hoveredId, setHoveredId] = useState(null)
  const [showOthers, setShowOthers] = useState(false)

  const [form, setForm] = useState({
    assigned_to: '',
    task_name: '',
    client_name: '',
    description: '',
    question_type: [],
    question_count: '',
    eta: ''
  })

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [workloadRes, membersRes, slaRes] = await Promise.all([
          getWorkload(),
          getMembersReport(),
          getSLAReport()
        ])

        const workload = workloadRes.data.members || []
        const membersReport = membersRes.data.members || []
        const slaPerMember = slaRes.data.per_member || []

        // Build SLA lookup by name
        const slaMap = {}
        slaPerMember.forEach(s => { slaMap[s.name] = s })

        // Merge workload + report data
        const maxWorkload = Math.max(...workload.map(m => parseInt(m.pending_questions) || 0), 1)

        const merged = workload.map(w => {
          const report = membersReport.find(r => r.id === w.id) || {}
          const merged = { ...w, ...report }
          const scores = calculateSmartScore(merged, slaMap, maxWorkload)
          return { ...merged, ...scores }
        })

        // Sort by smart score descending
        merged.sort((a, b) => b.smartScore - a.smartScore)
        setRankedMembers(merged)

      } catch (err) {
        toast.error('Failed to load members')
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleQuestionTypeChange = (questionType) => {
    setForm(currentForm => ({
      ...currentForm,
      question_type: currentForm.question_type.includes(questionType)
        ? currentForm.question_type.filter(type => type !== questionType)
        : [...currentForm.question_type, questionType]
    }))
  }

  const handleSelect = (memberId) => {
    setForm({ ...form, assigned_to: String(memberId) })
  }

  const handleFileChange = (e) => {
    const selected = e.target.files[0]
    if (!selected) return
    if (!selected.name.endsWith('.xlsx') && !selected.name.endsWith('.xls')) {
      toast.error('Only Excel files (.xlsx, .xls) are allowed')
      return
    }
    setFile(selected)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.files[0]
    if (!dropped) return
    if (!dropped.name.endsWith('.xlsx') && !dropped.name.endsWith('.xls')) {
      toast.error('Only Excel files allowed')
      return
    }
    setFile(dropped)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.assigned_to) { toast.error('Please select a member'); return }
    if (form.question_type.length === 0) { toast.error('Please select at least one question type'); return }

    setSubmitting(true)
    try {
      const formData = new FormData()
      Object.entries(form).forEach(([key, val]) => {
        formData.append(key, key === 'question_type' ? JSON.stringify(val) : val)
      })
      if (file) formData.append('requirement_file', file)
      await assignTask(formData)
      toast.success('Task assigned successfully!')
      navigate(`${basePath}/tasks`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to assign task')
    } finally {
      setSubmitting(false)
    }
  }

  // SLA preview
  const getSLAPreview = () => {
    if (!form.eta) return null
    const days = Math.ceil((new Date(form.eta) - new Date()) / (1000 * 60 * 60 * 24))
    if (days < 1) return { days: 0, priority: 'high', color: 'text-red-600' }
    const priority = days <= 2 ? 'high' : days <= 5 ? 'medium' : 'low'
    const color = days <= 2 ? 'text-red-600' : days <= 5 ? 'text-yellow-600' : 'text-green-600'
    return { days, priority, color }
  }

  const slaPreview = getSLAPreview()
  const topMember = rankedMembers[0]
  const otherMembers = rankedMembers.slice(1)

  if (loading) return <Layout title="Assign Task"><Spinner /></Layout>

  return (
    <Layout title="Assign Task">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Assign New Task</h2>
          <p className="text-sm text-gray-500 mt-1">
            Fill in the task details first, then select the best member to assign to
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          

          {/* ── Task Details ── */}
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Task Details</h3>
            <div className="space-y-4">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Task Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="task_name"
                  value={form.task_name}
                  onChange={handleChange}
                  placeholder="e.g. Data Warehouse MCQ Set 1"
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Client Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="client_name"
                  value={form.client_name}
                  onChange={handleChange}
                  placeholder="e.g. Infosys, TCS"
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description / Requirements
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter any special instructions or guidelines..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <fieldset>
                  <legend className="block text-sm font-medium text-gray-700 mb-2">
                    Question Type <span className="text-red-500">*</span>
                  </legend>
                  <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3">
                    {QUESTION_TYPES.map(type => (
                      <label
                        key={type.value}
                        className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          name="question_type"
                          value={type.value}
                          checked={form.question_type.includes(type.value)}
                          onChange={() => handleQuestionTypeChange(type.value)}
                          className="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span>{type.label}</span>
                      </label>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-gray-400">Select one or more question types.</p>
                </fieldset>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Number of Questions <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="question_count"
                    value={form.question_count}
                    onChange={handleChange}
                    placeholder="e.g. 15"
                    min="1"
                    required
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Date of Submission <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  name="eta"
                  value={form.eta}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
                {slaPreview && (
                  <div className={`mt-2 text-xs font-medium ${slaPreview.color} flex items-center gap-1`}>
                    <AlertCircle size={12} />
                    {slaPreview.days < 1
                      ? 'ETA must be at least 1 day from today'
                      : `${slaPreview.days} days remaining — priority will be auto set to `
                    }
                    {slaPreview.days >= 1 && (
                      <span className="capitalize font-semibold">{slaPreview.priority}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

                    {/* ── Member Selection ── */}
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Select Member
              <span className="ml-2 text-xs text-gray-400 font-normal">Ranked by smart score</span>
            </h3>

            {rankedMembers.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-yellow-600 bg-yellow-50 p-3 rounded-lg">
                <AlertCircle size={16} />
                No active members found
              </div>
            ) : (
              <div className="space-y-3">

                {/* ── Top recommended card ── */}
                {topMember && (
                  <div
                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      hoveredId === topMember.id ? 'z-30' : ''
                    } ${
                      form.assigned_to === String(topMember.id)
                        ? 'border-green-500 bg-green-50'
                        : 'border-green-200 bg-green-50/50 hover:border-green-400'
                    }`}
                    onClick={() => handleSelect(topMember.id)}
                    onMouseEnter={() => setHoveredId(topMember.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    {/* Recommended label */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                        <Trophy size={12} />
                        Best match for this task
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">Smart score</span>
                        <span className="text-sm font-bold text-green-700">{topMember.smartScore}/100</span>
                      </div>
                    </div>

                    {/* Member info */}
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                        form.assigned_to === String(topMember.id)
                          ? 'bg-green-600 text-white'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {topMember.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900">{topMember.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{topMember.reason}</p>
                      </div>

                      {/* Score bar */}
                      <div className="w-28">
                        <div className="flex justify-between mb-1">
                          <span className="text-xs text-gray-400">Score</span>
                          <span className="text-xs font-medium text-green-700">{topMember.smartScore}%</span>
                        </div>
                        <div className="h-2 bg-green-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500 rounded-full"
                            style={{ width: `${topMember.smartScore}%` }}
                          />
                        </div>
                      </div>

                      {/* Selection indicator */}
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        form.assigned_to === String(topMember.id)
                          ? 'bg-green-500 border-green-500'
                          : 'border-gray-300'
                      }`}>
                        {form.assigned_to === String(topMember.id) && (
                          <svg viewBox="0 0 10 8" fill="none" className="w-3 h-3">
                            <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* Hover tooltip */}
                    {hoveredId === topMember.id && (
                      <div className="pointer-events-none absolute right-4 top-16 z-40 bg-white border border-gray-100 rounded-xl shadow-lg p-4 w-56">
                        <p className="text-xs font-semibold text-gray-900 mb-3">Score breakdown</p>
                        <ScoreBar label="Approval rate" value={topMember.approvalRate} />
                        <ScoreBar label="On-time rate" value={topMember.onTimeRate} />
                        <ScoreBar label="Low workload" value={topMember.workloadScore} />
                        <ScoreBar label="Fewer corrections" value={topMember.roundsScore} />
                        <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
                          {topMember.pending} questions pending · {topMember.active_tasks} active tasks
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Other members dropdown ── */}
                <button
                  type="button"
                  onClick={() => setShowOthers(!showOthers)}
                  className="w-full flex items-center justify-between px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition"
                >
                  <span>
                    {form.assigned_to && form.assigned_to !== String(topMember?.id)
                      ? `Selected: ${rankedMembers.find(m => String(m.id) === form.assigned_to)?.name}`
                      : `Other members (${otherMembers.length})`
                    }
                  </span>
                  <span className={`transition-transform ${showOthers ? 'rotate-180' : ''}`}>▾</span>
                </button>

                {showOthers && (
                  <div className="border border-gray-100 rounded-xl overflow-visible divide-y divide-gray-50">
                    {otherMembers.map((member) => {
                      const badge = BADGE[member.badge]
                      const isSelected = form.assigned_to === String(member.id)

                      return (
                        <div
                          key={member.id}
                          className={`relative flex items-center gap-3 px-4 py-3 cursor-pointer transition ${
                            hoveredId === member.id ? 'z-30' : ''
                          } ${
                            isSelected ? 'bg-primary/5' : 'hover:bg-gray-50'
                          }`}
                          onClick={() => handleSelect(member.id)}
                          onMouseEnter={() => setHoveredId(member.id)}
                          onMouseLeave={() => setHoveredId(null)}
                        >
                          {/* Avatar */}
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${
                            isSelected ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {member.name.charAt(0)}
                          </div>

                          {/* Name + reason */}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">{member.name}</p>
                            <p className="text-xs text-gray-400 truncate mt-0.5">{member.reason}</p>
                          </div>

                          {/* Score */}
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="text-right">
                              <p className="text-xs text-gray-400">Score</p>
                              <p className="text-sm font-semibold text-gray-700">{member.smartScore}</p>
                            </div>

                            {/* Mini score bar */}
                            <div className="w-16">
                              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    member.smartScore >= 80 ? 'bg-green-500'
                                    : member.smartScore >= 60 ? 'bg-blue-500'
                                    : member.smartScore >= 40 ? 'bg-yellow-500'
                                    : 'bg-red-400'
                                  }`}
                                  style={{ width: `${member.smartScore}%` }}
                                />
                              </div>
                            </div>

                            {/* Badge */}
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${badge.bg}`}>
                              {badge.label}
                            </span>

                            {/* Selection indicator */}
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              isSelected ? 'bg-primary border-primary' : 'border-gray-300'
                            }`}>
                              {isSelected && (
                                <svg viewBox="0 0 10 8" fill="none" className="w-2.5 h-2.5">
                                  <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </div>
                          </div>

                          {/* Hover tooltip */}
                          {hoveredId === member.id && (
                            <div className="pointer-events-none absolute right-12 top-1 z-40 bg-white border border-gray-100 rounded-xl shadow-lg p-4 w-52">
                              <p className="text-xs font-semibold text-gray-900 mb-3">Score breakdown</p>
                              <ScoreBar label="Approval rate" value={member.approvalRate} />
                              <ScoreBar label="On-time rate" value={member.onTimeRate} />
                              <ScoreBar label="Low workload" value={member.workloadScore} />
                              <ScoreBar label="Fewer corrections" value={member.roundsScore} />
                              <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
                                {member.pending} Qs pending · {member.active_tasks} active tasks
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Selected member summary */}
                {form.assigned_to && (
                  <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <Info size={14} className="text-blue-600 flex-shrink-0" />
                    <p className="text-xs text-blue-700">
                      Assigning to <strong>{rankedMembers.find(m => String(m.id) === form.assigned_to)?.name}</strong>
                      {' '}(Smart score: <strong>{rankedMembers.find(m => String(m.id) === form.assigned_to)?.smartScore}/100</strong>)
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── File Upload ── */}
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Requirement File</h3>
            <p className="text-xs text-gray-500 mb-4">Upload an Excel file with topics and guidelines</p>

            {file ? (
              <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-green-100 rounded-lg flex items-center justify-center">
                    <Upload size={16} className="text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{file.name}</p>
                    <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <button type="button" onClick={() => setFile(null)} className="text-gray-400 hover:text-red-500 transition">
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById('req-file').click()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition ${
                  dragOver ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Upload size={24} className="text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">
                  Drag & drop or <span className="text-primary font-medium">browse</span>
                </p>
                <p className="text-xs text-gray-400 mt-1">.xlsx or .xls only</p>
                <input id="req-file" type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />
              </div>
            )}
          </div>



          {/* ── Actions ── */}
          <div className="flex items-center justify-end gap-3 pb-6">
            <button
              type="button"
              onClick={() => navigate(basePath)}
              className="px-5 py-2.5 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !form.assigned_to}
              className="px-5 py-2.5 text-sm text-white bg-primary rounded-lg hover:bg-green-700 transition font-medium disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? 'Assigning...' : 'Assign Task'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  )
}

export default AssignTask
