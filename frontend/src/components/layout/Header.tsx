import { LogOut, User as UserIcon } from 'lucide-react'
import { useAuth } from '../../stores/authStore'
import { logout } from '../../api/auth'
import { useNavigate } from 'react-router-dom'

export default function Header() {
  const { user, clearAuth } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    clearAuth()
    navigate('/login')
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div>
        <h2 className="text-sm font-medium text-gray-900">
          RESONAC 평택공장 통합 포털
        </h2>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <UserIcon size={16} />
          <span>{user?.username}</span>
          {user?.department && (
            <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs text-teal-700">
              {user.department}
            </span>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <LogOut size={16} />
          로그아웃
        </button>
      </div>
    </header>
  )
}
