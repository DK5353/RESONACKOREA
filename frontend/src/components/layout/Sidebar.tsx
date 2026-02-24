import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Home,
  BookOpen,
  Calendar,
  Wrench,
  Cog,
  ChevronDown,
  ChevronRight,
  Factory,
  FlaskConical,
  Lock,
} from 'lucide-react'

interface SubMenuItem {
  label: string
  path: string
}

interface CategoryItem {
  label: string
  icon: React.ReactNode
  children: SubMenuItem[]
}

interface DepartmentSection {
  label: string
  icon: React.ReactNode
  disabled?: boolean
  categories: CategoryItem[]
}

const departments: DepartmentSection[] = [
  {
    label: '생산기술부',
    icon: <Cog size={18} />,
    categories: [
      {
        label: '문서관리',
        icon: <BookOpen size={16} />,
        children: [
          { label: '생산기술 매뉴얼', path: '/manuals' },
          { label: '장치/건축 도면', path: '/drawings' },
        ],
      },
      {
        label: '스케줄',
        icon: <Calendar size={16} />,
        children: [
          { label: '전체 스케줄', path: '/schedules' },
          { label: '공사 마스터', path: '/construction' },
        ],
      },
      {
        label: '운영관리',
        icon: <Cog size={16} />,
        children: [
          { label: '메인테넌스', path: '/maintenance' },
          { label: '연차관리', path: '/leaves' },
        ],
      },
      {
        label: '설비/수리',
        icon: <Wrench size={16} />,
        children: [
          { label: '설비 개선', path: '/improvements' },
          { label: '수리관리', path: '/repairs' },
        ],
      },
    ],
  },
  {
    label: '생산부',
    icon: <Factory size={18} />,
    disabled: true,
    categories: [],
  },
  {
    label: '품질보증부',
    icon: <FlaskConical size={18} />,
    disabled: true,
    categories: [],
  },
]

export default function Sidebar() {
  const location = useLocation()
  const [openDepts, setOpenDepts] = useState<Record<string, boolean>>({ '생산기술부': true })
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({})

  const toggleDept = (label: string) => {
    setOpenDepts((prev) => ({ ...prev, [label]: !prev[label] }))
  }

  const toggleCategory = (key: string) => {
    setOpenCategories((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')

  return (
    <aside className="flex h-full w-60 flex-col border-r border-gray-200 bg-white">
      <div className="flex h-16 items-center px-4" style={{ backgroundColor: '#00A5C0' }}>
        <img src="/resonac2.png" alt="RESONAC" className="h-8" />
        <span className="ml-2 text-xs text-white/80">평택공장</span>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {/* 홈 */}
        <Link
          to="/"
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
            location.pathname === '/'
              ? 'bg-teal-50 font-medium text-teal-700'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Home size={20} />
          홈
        </Link>

        <div className="my-2 border-t border-gray-100" />

        {/* 부서별 섹션 */}
        {departments.map((dept) => (
          <div key={dept.label} className="mb-1">
            {/* 대분류: 부서 */}
            <button
              onClick={() => !dept.disabled && toggleDept(dept.label)}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                dept.disabled
                  ? 'cursor-not-allowed text-gray-400'
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              {dept.icon}
              <span className="flex-1 text-left">{dept.label}</span>
              {dept.disabled ? (
                <Lock size={14} className="text-gray-300" />
              ) : (
                <ChevronDown
                  size={16}
                  className={`text-gray-400 transition-transform ${
                    openDepts[dept.label] ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            {dept.disabled && (
              <p className="mb-2 ml-9 text-xs text-gray-400">Phase 2 예정</p>
            )}

            {/* 중분류: 카테고리 */}
            {!dept.disabled && openDepts[dept.label] && (
              <div className="ml-3 border-l border-gray-200 pl-2">
                {dept.categories.map((cat) => {
                  const catKey = `${dept.label}-${cat.label}`
                  const hasActiveChild = cat.children.some((c) => isActive(c.path))
                  return (
                    <div key={catKey} className="mb-0.5">
                      <button
                        onClick={() => toggleCategory(catKey)}
                        className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                          hasActiveChild
                            ? 'font-medium text-teal-700'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {cat.icon}
                        <span className="flex-1 text-left">{cat.label}</span>
                        <ChevronRight
                          size={14}
                          className={`text-gray-400 transition-transform ${
                            openCategories[catKey] ? 'rotate-90' : ''
                          }`}
                        />
                      </button>

                      {/* 소분류: 메뉴 아이템 */}
                      {openCategories[catKey] && (
                        <div className="ml-6 space-y-0.5 py-0.5">
                          {cat.children.map((item) => (
                            <Link
                              key={item.path}
                              to={item.path}
                              className={`block rounded-md px-3 py-1.5 text-sm transition-colors ${
                                isActive(item.path)
                                  ? 'bg-teal-50 font-medium text-teal-700'
                                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                              }`}
                            >
                              {item.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  )
}
