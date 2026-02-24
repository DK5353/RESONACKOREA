import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, Wrench, TrendingUp, Clock, Palmtree } from 'lucide-react'
import { useAuth } from '../stores/authStore'
import client from '../api/client'
import type { ResponseEnvelope } from '../types/common'

interface DashboardData {
  recent_documents: { id: string; title: string; menu_type: string; updated_at: string }[]
  upcoming_schedules: { id: string; title: string; start_date: string; event_type: string }[]
  maintenance_rate: number
  improvement_stats: { total: number; completed: number; completion_rate: number }
  repair_stats: { total_repairs: number; avg_downtime_hours: number }
  leave_balance: { total_annual_days: number; used_days: number; remaining_days: number }
}

export default function HomePage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)

  const loadDashboard = useCallback(async () => {
    try {
      const currentYear = new Date().getFullYear()

      const [improvRes, repairRes, leaveRes] = await Promise.allSettled([
        client.get<ResponseEnvelope<{ total: number; completed: number; completion_rate: number }>>(
          '/improvements/dashboard',
          { params: { year: currentYear } }
        ),
        client.get<ResponseEnvelope<{ total_repairs: number; avg_downtime_hours: number }>>(
          '/repairs/dashboard',
          { params: { year: currentYear } }
        ),
        client.get<ResponseEnvelope<{ total_annual_days: number; used_days: number; remaining_days: number }>>(
          '/leaves/balance',
          { params: { year: currentYear } }
        ),
      ])

      setData({
        recent_documents: [],
        upcoming_schedules: [],
        maintenance_rate: 0,
        improvement_stats:
          improvRes.status === 'fulfilled' && improvRes.value.data.data
            ? improvRes.value.data.data
            : { total: 0, completed: 0, completion_rate: 0 },
        repair_stats:
          repairRes.status === 'fulfilled' && repairRes.value.data.data
            ? repairRes.value.data.data
            : { total_repairs: 0, avg_downtime_hours: 0 },
        leave_balance:
          leaveRes.status === 'fulfilled' && leaveRes.value.data.data
            ? leaveRes.value.data.data
            : { total_annual_days: 15, used_days: 0, remaining_days: 15 },
      })
    } catch {
      /* empty */
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard()
  }, [loadDashboard])

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900">대시보드</h1>
      <p className="mb-8 text-gray-600">
        안녕하세요, {user?.username}님. RESONAC 평택공장
        통합 포털에 오신 것을 환영합니다.
      </p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* 생산기술 매뉴얼 */}
        <Link to="/manuals" className="group">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-teal-50 p-2">
                <FileText size={20} className="text-teal-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">생산기술 매뉴얼</h3>
            </div>
            <p className="text-sm text-gray-500">매뉴얼 및 도면 관리</p>
            <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
              문서 관리 바로가기
            </div>
          </div>
        </Link>

        {/* 전체 스케줄 */}
        <Link to="/schedules" className="group">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-purple-50 p-2">
                <Calendar size={20} className="text-purple-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">전체 스케줄</h3>
            </div>
            <p className="text-sm text-gray-500">월간 캘린더 보기</p>
            <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
              스케줄 관리 바로가기
            </div>
          </div>
        </Link>

        {/* 설비 개선 */}
        <Link to="/improvements" className="group">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-green-50 p-2">
                <TrendingUp size={20} className="text-green-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">설비 개선</h3>
            </div>
            {data ? (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">총 건수</span>
                  <span className="font-medium text-gray-900">{data.improvement_stats.total}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">달성률</span>
                  <span className="font-medium text-green-600">{data.improvement_stats.completion_rate}%</span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-400">로딩 중...</p>
            )}
          </div>
        </Link>

        {/* 수리관리 */}
        <Link to="/repairs" className="group">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-red-50 p-2">
                <Wrench size={20} className="text-red-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">수리관리</h3>
            </div>
            {data ? (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">총 수리 건수</span>
                  <span className="font-medium text-gray-900">{data.repair_stats.total_repairs}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">평균 정지시간</span>
                  <span className="font-medium text-red-600">{data.repair_stats.avg_downtime_hours}h</span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-400">로딩 중...</p>
            )}
          </div>
        </Link>

        {/* 메인테넌스 */}
        <Link to="/maintenance" className="group">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-amber-50 p-2">
                <Clock size={20} className="text-amber-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">메인테넌스</h3>
            </div>
            <p className="text-sm text-gray-500">월별 달성률 확인</p>
            <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
              메인테넌스 바로가기
            </div>
          </div>
        </Link>

        {/* 연차 잔여 */}
        <Link to="/leaves" className="group">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow group-hover:shadow-md">
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-teal-50 p-2">
                <Palmtree size={20} className="text-teal-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">연차 잔여</h3>
            </div>
            {data ? (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">총 연차</span>
                  <span className="font-medium text-gray-900">{data.leave_balance.total_annual_days}일</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">잔여</span>
                  <span className="font-medium text-teal-600">{data.leave_balance.remaining_days}일</span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-400">로딩 중...</p>
            )}
          </div>
        </Link>
      </div>
    </div>
  )
}
