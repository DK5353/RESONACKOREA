import { useEffect, useState, useCallback } from 'react'
import { Plus } from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'
import client from '../api/client'
import type { ResponseEnvelope, PaginatedResponse } from '../types/common'
import Pagination from '../components/common/Pagination'

interface ImprovementItem {
  id: string
  year: number
  title: string
  location: string | null
  line: string | null
  equipment: string | null
  target_date: string | null
  completion_date: string | null
  status: string
  result: string | null
}

interface Dashboard {
  total: number
  completed: number
  in_progress: number
  planned: number
  completion_rate: number
}

const STATUS_COLORS: Record<string, string> = {
  PLANNED: '#9CA3AF',
  IN_PROGRESS: '#0D9488',
  COMPLETED: '#10B981',
  CANCELLED: '#EF4444',
}

const STATUS_LABELS: Record<string, string> = {
  PLANNED: '계획',
  IN_PROGRESS: '진행중',
  COMPLETED: '완료',
  CANCELLED: '취소',
}

export default function ImprovementPage() {
  const currentYear = new Date().getFullYear()
  const [items, setItems] = useState<ImprovementItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '',
    location: '',
    line: '',
    equipment: '',
    target_date: '',
    status: 'PLANNED',
  })
  const pageSize = 20

  const loadData = useCallback(async () => {
    const res = await client.get<ResponseEnvelope<PaginatedResponse<ImprovementItem>>>(
      '/improvements',
      { params: { year: currentYear, page, page_size: pageSize } }
    )
    const data = res.data.data!
    setItems(data.items)
    setTotal(data.total)

    const dashRes = await client.get<ResponseEnvelope<Dashboard>>(
      '/improvements/dashboard',
      { params: { year: currentYear } }
    )
    setDashboard(dashRes.data.data || null)
  }, [currentYear, page, pageSize])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  const handleCreate = async () => {
    if (!form.title) return
    await client.post('/improvements', null, {
      params: { ...form, year: currentYear },
    })
    setShowForm(false)
    setForm({ title: '', location: '', line: '', equipment: '', target_date: '', status: 'PLANNED' })
    loadData()
  }

  const pieData = dashboard
    ? [
        { name: '계획', value: dashboard.planned },
        { name: '진행중', value: dashboard.in_progress },
        { name: '완료', value: dashboard.completed },
      ].filter((d) => d.value > 0)
    : []

  const PIE_COLORS = ['#9CA3AF', '#0D9488', '#10B981']

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">설비 개선 리스트</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus size={16} />
          개선 추가
        </button>
      </div>

      {/* Dashboard */}
      {dashboard && (
        <div className="mb-6 grid grid-cols-4 gap-4">
          <div className="col-span-1 rounded-xl border border-gray-200 bg-white p-6">
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={60}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <StatCard label="총 건수" value={dashboard.total} />
          <StatCard label="완료" value={dashboard.completed} color="text-green-600" />
          <StatCard label="달성률" value={`${dashboard.completion_rate}%`} color="text-teal-600" />
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 font-medium text-gray-600">제목</th>
              <th className="px-4 py-3 font-medium text-gray-600">위치</th>
              <th className="px-4 py-3 font-medium text-gray-600">라인</th>
              <th className="px-4 py-3 font-medium text-gray-600">설비</th>
              <th className="px-4 py-3 font-medium text-gray-600">목표일</th>
              <th className="px-4 py-3 font-medium text-gray-600">완료일</th>
              <th className="px-4 py-3 font-medium text-gray-600">상태</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                  개선 항목이 없습니다
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{item.title}</td>
                  <td className="px-4 py-3 text-gray-600">{item.location || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{item.line || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{item.equipment || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{item.target_date || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{item.completion_date || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: `${STATUS_COLORS[item.status]}20`,
                        color: STATUS_COLORS[item.status],
                      }}
                    >
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={Math.ceil(total / pageSize)} onPageChange={setPage} />

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">개선 항목 추가</h3>
            <div className="space-y-3">
              <input type="text" placeholder="제목" value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="위치" value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <input type="text" placeholder="라인" value={form.line}
                  onChange={(e) => setForm((f) => ({ ...f, line: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <input type="text" placeholder="설비" value={form.equipment}
                onChange={(e) => setForm((f) => ({ ...f, equipment: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <input type="date" value={form.target_date}
                onChange={(e) => setForm((f) => ({ ...f, target_date: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setShowForm(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm">취소</button>
              <button onClick={handleCreate}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white">추가</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, color = 'text-gray-900' }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`mt-1 text-3xl font-bold ${color}`}>{value}</div>
    </div>
  )
}
