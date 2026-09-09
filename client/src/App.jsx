import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/layout/ProtectedRoute'

// Shared
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Profile from './pages/Profile'

// Admin
import AdminDashboard from './pages/admin/AdminDashboard'
import AssignTask from './pages/admin/AssignTask'
import AdminTasks from './pages/admin/AdminTasks'
import AdminTaskDetail from './pages/admin/AdminTaskDetail'
import ReviewTask from './pages/admin/ReviewTask'
import MemberWorkload from './pages/admin/MemberWorkload'
import MemberDetail from './pages/admin/MemberDetail'
import Reports from './pages/admin/Reports'

// Member
import MemberDashboard from './pages/member/MemberDashboard'
import MyTasks from './pages/member/MyTasks'
import MemberTaskDetail from './pages/member/MemberTaskDetail'
import MemberNotifications from './pages/member/MemberNotifications'

// Super Admin
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard'
import SuperAdminMembers from './pages/superadmin/SuperAdminMembers'
import SuperAdminAdmins from './pages/superadmin/SuperAdminAdmins'
import SuperAdminTasks from './pages/superadmin/SuperAdminTasks'
import SuperAdminReports from './pages/superadmin/SuperAdminReports'
import SuperAdminMemberDetail from './pages/superadmin/SuperAdminMemberDetail'
import SuperAdminTaskDetail from './pages/superadmin/SuperAdminTaskDetail'
import AdminUserManagement from './pages/admin/UserManagement'
import SuperAdminUserManagement from './pages/superadmin/UserManagement'


function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Admin routes */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/assign" element={<ProtectedRoute allowedRoles={['admin']}><AssignTask /></ProtectedRoute>} />
          <Route path="/admin/tasks" element={<ProtectedRoute allowedRoles={['admin']}><AdminTasks /></ProtectedRoute>} />
          <Route path="/admin/tasks/:id" element={<ProtectedRoute allowedRoles={['admin']}><AdminTaskDetail /></ProtectedRoute>} />
          <Route path="/admin/review/:submissionId" element={<ProtectedRoute allowedRoles={['admin']}><ReviewTask /></ProtectedRoute>} />
          <Route path="/admin/workload" element={<ProtectedRoute allowedRoles={['admin']}><MemberWorkload /></ProtectedRoute>} />
          <Route path="/admin/members/:id" element={<ProtectedRoute allowedRoles={['admin']}><MemberDetail /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['admin']}><Reports /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUserManagement /></ProtectedRoute>} />
          <Route path="/admin/profile" element={<ProtectedRoute allowedRoles={['admin']}><Profile /></ProtectedRoute>} />

          {/* Member routes */}
          <Route path="/member" element={<ProtectedRoute allowedRoles={['member']}><MemberDashboard /></ProtectedRoute>} />
          <Route path="/member/tasks" element={<ProtectedRoute allowedRoles={['member']}><MyTasks /></ProtectedRoute>} />
          <Route path="/member/tasks/:id" element={<ProtectedRoute allowedRoles={['member']}><MemberTaskDetail /></ProtectedRoute>} />
          <Route path="/member/notifications" element={<ProtectedRoute allowedRoles={['member']}><MemberNotifications /></ProtectedRoute>} />
          <Route path="/member/profile" element={<ProtectedRoute allowedRoles={['member']}><Profile /></ProtectedRoute>} />

          {/* Super Admin routes */}
          <Route path="/superadmin" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminDashboard /></ProtectedRoute>} />
          <Route path="/superadmin/members" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminMembers /></ProtectedRoute>} />
          <Route path="/superadmin/members/:id" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminMemberDetail /></ProtectedRoute>} />
          <Route path="/superadmin/admins" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminAdmins /></ProtectedRoute>} />
          <Route path="/superadmin/tasks" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminTasks /></ProtectedRoute>} />
          <Route path="/superadmin/reports" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminReports /></ProtectedRoute>} />
          <Route path="/superadmin/users" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminUserManagement /></ProtectedRoute>} />
          <Route path="/superadmin/assign" element={<ProtectedRoute allowedRoles={['superadmin']}><AssignTask /></ProtectedRoute>} />
          <Route path="/superadmin/tasks/:id" element={<ProtectedRoute allowedRoles={['superadmin']}><SuperAdminTaskDetail /></ProtectedRoute>} />
          <Route path="/superadmin/profile" element={<ProtectedRoute allowedRoles={['superadmin']}><Profile /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
