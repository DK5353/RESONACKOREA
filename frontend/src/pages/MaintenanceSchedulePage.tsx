import { useEffect, useState, useCallback } from 'react'
import { Plus, Check } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import client from '../api/client'
import type { ResponseEnvelope } from '../types/common'

interface MaintenanceItem {
  id: string
  item_name: string
  equipment: string | null
  line: string | null
  scheduled_date: string
  completed_date: string | null
  status: string
}

interface AchievementData {
  month: number
  total: number
  completed: number
  rate: number
}

export default function MaintenanceSchedulePage() {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1
  const [items, setItems] = useState<MaintenanceItem[]>([])
  const [achievement, setAchievement] = useState<AchievementData[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    item_name: '',
    scheduled_date: '',
    equipment: '',
    line: '',
  })

  const loadData = useCallback(async () => {
    const res = await client.get<ResponseEnvelope<MaintenanceItem[]>>(
      '/maintenance',
      { params: { year: currentYear, month: currentMonth } }
    )
    setItems(res.data.data || [])

    const achRes = await client.get<ResponseEnvelope<AchievementData[]>>(
      '/maintenance/achievement',
      { params: { year: currentYear } }
    )
    setAchievement(achRes.data.data || [])
  }, [currentYear, currentMonth])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  const handleCreate = async () => {
    if (!form.item_name || !form.scheduled_date) return
    await client.post('/maintenance', null, { params: form })
    setShowForm(false)
    setForm({ item_name: '', scheduled_date: '', equipment: '', line: '' })
    loadData()
  }

  const handleComplete = async (id: string) => {
    const today = new Date().toISOString().slice(0, 10)
    await client.patch(`/maintenance/${id}/complete`, null, {
      params: { completed_date: today },
    })
    loadData()
  }

  const chartData = achievement.map((a) => ({
    name: `${a.month}월`,
    달성률: a.rate,
  }))

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">메인테넌스</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus size={16} />
          항목 추가
        </button>
      </div>

      {/* Achievement chart */}
      {chartData.length > 0 && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="mb-4 text-sm font-semibold text-gray-900">
            {currentYear}년 월별 달성률
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="달성률" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 font-medium text-gray-600">항목</th>
              <th className="px-4 py-3 font-medium text-gray-600">설비</th>
              <th className="px-4 py-3 font-medium text-gray-600">라인</th>
              <th className="px-4 py-3 font-medium text-gray-600">예정일</th>
              <th className="px-4 py-3 font-medium text-gray-600">완료일</th>
              <th className="px-4 py-3 font-medium text-gray-600">상태</th>
              <th className="px-4 py-3 font-medium text-gray-600">작업</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                  메인테넌스 항목이 없습니다
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {item.item_name}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {item.equipment || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{item.line || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{item.scheduled_date}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        item.completed_date ? 'text-red-600 font-medium' : 'text-gray-400'
                      }
                    >
                      {item.completed_date || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        item.status === 'COMPLETED'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-white text-gray-600 border border-gray-300'
                      }`}
                    >
                      {item.status === 'COMPLETED' ? '완료' : '예정'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {item.status !== 'COMPLETED' && (
                      <button
                        onClick={() => handleComplete(item.id)}
                        className="flex items-center gap-1 rounded-md bg-green-50 px-2 py-1 text-xs text-green-700 hover:bg-green-100"
                      >
                        <Check size={12} />
                        완료처리
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">메인테넌스 항목 추가</h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="항목명"
                value={form.item_name}
                onChange={(e) => setForm((f) => ({ ...f, item_name: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={form.scheduled_date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, scheduled_date: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="설비"
                value={form.equipment}
                onChange={(e) =>
                  setForm((f) => ({ ...f, equipment: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="라인"
                value={form.line}
                onChange={(e) => setForm((f) => ({ ...f, line: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
              >
                취소
              </button>
              <button
                onClick={handleCreate}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white"
              >
                추가
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
