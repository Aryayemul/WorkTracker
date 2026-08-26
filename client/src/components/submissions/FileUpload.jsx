import { useState } from 'react'

export default function FileUpload({ taskId, onUpload }) {
  const [file, setFile] = useState(null)

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!file) {
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    if (taskId) {
      formData.append('taskId', taskId)
    }

    onUpload?.(formData)
    setFile(null)
  }

  return (
    <form className="space-y-3 rounded-lg border bg-white p-4" onSubmit={handleSubmit}>
      <input
        type="file"
        className="block w-full text-sm text-slate-600"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <button
        type="submit"
        className="rounded bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50"
        disabled={!file}
      >
        Upload
      </button>
    </form>
  )
}
