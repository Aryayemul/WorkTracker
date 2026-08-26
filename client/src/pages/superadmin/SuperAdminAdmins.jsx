import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import api from '../../api/axios'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { Search, Shield } from 'lucide-react'

const SuperAdminAdmins = () => {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get('/reports/members?role=admin')
        // Get all users with admin role
        const usersRes = await api.get('/auth/users')
        setAdmins(usersRes.data?.users?.filter(u => u.role === 'admin') || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  const filtered = admins.filter(a =>
    a.name?.toLowerCase().includes(search.toLowerCase()) ||
    a.email?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <Layout title="All Admins"><Spinner /></Layout>

  return (
    <Layout title="All Admins">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">All Admins</h2>
          <p className="text-sm text-gray-500 mt-0.5">{admins.length} admins</p>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search admins..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {filtered.length === 0
        ? <EmptyState title="No admins found" />
        : (
          <div className="grid grid-cols-3 gap-4">
            {filtered.map(admin => (
              <div key={admin.id} className="bg-white rounded-xl border border-gray-100 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold">
                    {admin.name?.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{admin.name}</p>
                    <p className="text-xs text-gray-500">{admin.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg w-fit">
                  <Shield size={11} />
                  Admin
                </div>
              </div>
            ))}
          </div>
        )
      }
    </Layout>
  )
}

export default SuperAdminAdmins