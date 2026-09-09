import { NavLink } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import {
  LayoutDashboard, ClipboardList, Users,
  BarChart2, BookOpen, LogOut, PlusCircle,
  Bell, Settings, UserCircle,
} from 'lucide-react'

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/assign', label: 'Assign Task', icon: PlusCircle },
  { to: '/admin/tasks', label: 'All Tasks', icon: ClipboardList },
  { to: '/admin/workload', label: 'Member Workload', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: BarChart2 },
  { to: '/admin/users', label: 'Manage Team', icon: Settings },
  { to: '/admin/profile', label: 'My Profile', icon: UserCircle },
]

const memberLinks = [
  { to: '/member', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/member/tasks', label: 'My Tasks', icon: ClipboardList },
  { to: '/member/notifications', label: 'Notifications', icon: Bell },
  { to: '/member/profile', label: 'My Profile', icon: UserCircle },
]

const superadminLinks = [
  { to: '/superadmin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/superadmin/assign', label: 'Assign Task', icon: PlusCircle },
  { to: '/superadmin/members', label: 'All Members', icon: Users },
  { to: '/superadmin/admins', label: 'All Admins', icon: Users },
  { to: '/superadmin/tasks', label: 'All Tasks', icon: ClipboardList },
  { to: '/superadmin/reports', label: 'Reports', icon: BarChart2 },
  { to: '/superadmin/users', label: 'Manage Users', icon: Settings },
  { to: '/superadmin/profile', label: 'My Profile', icon: UserCircle },
]

const Sidebar = () => {
  const { user, logout } = useAuth()

  const links =
    user?.role === 'admin' ? adminLinks :
    user?.role === 'member' ? memberLinks :
    superadminLinks

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 bg-white border-r border-gray-100 flex flex-col z-40">

      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <BookOpen size={16} className="text-white" />
          </div>
          <span className="font-semibold text-gray-900">
            i<span className="text-primary">Mocha</span>
          </span>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {links.map((link) => {
          const Icon = link.icon
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive
                    ? 'bg-primary text-white font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <Icon size={17} />
              {link.label}
            </NavLink>
          )
        })}
      </nav>

      {/* User info + logout */}
      <div className="px-3 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all"
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
