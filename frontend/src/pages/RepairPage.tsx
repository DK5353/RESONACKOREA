import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2 } from 'lucide-react'
// recharts reserved for future dashboard expansion
import client from '../api/client'
import type { ResponseEnvelope, PaginatedResponse } from '../types/common'
import Pagination from '../components/common/Pagination'

interface RepairItem {
  id: string
  year: number
  repair_date: string
  equipment: string
  line: string | null
  failure_description: string | null
  cause: string | null
  repair_content: string | null
  downtime_hours: number
  response_time_hours: number
  repair_cost: number
  repairer_name: string | null
  status: string
}

interface Dashboard {
  total_repairs: number
  avg_downtime_hours: number
  avg_response_hours: number
  total_cost: number
}

const STATUS_LABELS: Record<string, string> = {
  REPORTED: '접수',
  IN_PROGRESS: '수리중',
  COMPLETED: '완료',
}

export default function RepairPage() {
  const currentYear = new Date().getFullYear()
  const [items, setItems] = useState<RepairItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    repair_date: '',
    equipment: '',
    line: '',
    failure_description: '',
    cause: '',
    repair_content: '',
    downtime_hours: 0,
    response_time_hours: 0,
    repair_cost: 0,
  })
  const pageSize = 20

  const loadData = useCallback(async () => {
    const res = await client.get<ResponseEnvelope<PaginatedResponse<RepairItem>>>(
      '/repairs',
      { params: { year: currentYear, page, page_size: pageSize } }
    )
    const data = res.data.data!
    setItems(data.items)
    setTotal(data.total)

    const dashRes = await client.get<ResponseEnvelope<Dashboard>>(
      '/repairs/dashboard',
      { params: { year: currentYear } }
    )
    setDashboard(dashRes.data.data || null)
  }, [currentYear, page, pageSize])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  const handleDelete = async (id: string) => {
    if (!confirm('이 수리 기록을 삭제하시겠습니까?')) return
    await client.delete(`/repairs/${id}`)
    loadData()
  }

  const handleCreate = async () => {
    if (!form.repair_date || !form.equipment) return
    await client.post('/repairs', null, {
      params: { ...form, year: currentYear },
    })
    setShowForm(false)
    setForm({
      repair_date: '', equipment: '', line: '', failure_description: '',
      cause: '', repair_content: '', downtime_hours: 0, response_time_hours: 0, repair_cost: 0,
    })
    loadData()
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">수리관리대장</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus size={16} />
          수리 기록
        </button>
      </div>

      {/* Dashboard cards */}
      {dashboard && (
        <div className="mb-6 grid grid-cols-4 gap-4">
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-sm text-gray-500">총 수리 건수</div>
            <div className="mt-1 text-3xl font-bold text-gray-900">{dashboard.total_repairs}</div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-sm text-gray-500">평균 정지시간</div>
            <div className="mt-1 text-3xl font-bold text-red-600">{dashboard.avg_downtime_hours}h</div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-sm text-gray-500">평균 대응시간</div>
            <div className="mt-1 text-3xl font-bold text-teal-600">{dashboard.avg_response_hours}h</div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-sm text-gray-500">총 수리비용</div>
            <div className="mt-1 text-3xl font-bold text-gray-900">
              {dashboard.total_cost.toLocaleString()}
              <span className="text-sm font-normal text-gray-400">원</span>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 font-medium text-gray-600">날짜</th>
              <th className="px-4 py-3 font-medium text-gray-600">설비</th>
              <th className="px-4 py-3 font-medium text-gray-600">라인</th>
              <th className="px-4 py-3 font-medium text-gray-600">고장내용</th>
              <th className="px-4 py-3 font-medium text-gray-600">정지시간</th>
              <th className="px-4 py-3 font-medium text-gray-600">대응시간</th>
              <th className="px-4 py-3 font-medium text-gray-600">비용</th>
              <th className="px-4 py-3 font-medium text-gray-600">상태</th>
              <th className="px-4 py-3 font-medium text-gray-600">작업</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-gray-400">
                  수리 기록이 없습니다
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900">{item.repair_date}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{item.equipment}</td>
                  <td className="px-4 py-3 text-gray-600">{item.line || '-'}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-gray-600">
                    {item.failure_description || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{item.downtime_hours}h</td>
                  <td className="px-4 py-3 text-gray-600">{item.response_time_hours}h</td>
                  <td className="px-4 py-3 text-gray-600">{item.repair_cost.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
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
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">수리 기록 추가</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={form.repair_date}
                  onChange={(e) => setForm((f) => ({ ...f, repair_date: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <input type="text" placeholder="설비" value={form.equipment}
                  onChange={(e) => setForm((f) => ({ ...f, equipment: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <input type="text" placeholder="라인" value={form.line}
                onChange={(e) => setForm((f) => ({ ...f, line: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <textarea placeholder="고장 내용" value={form.failure_description}
                onChange={(e) => setForm((f) => ({ ...f, failure_description: e.target.value }))}
                rows={2} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <textarea placeholder="원인" value={form.cause}
                onChange={(e) => setForm((f) => ({ ...f, cause: e.target.value }))}
                rows={2} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <textarea placeholder="수리 내용" value={form.repair_content}
                onChange={(e) => setForm((f) => ({ ...f, repair_content: e.target.value }))}
                rows={2} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-gray-500">정지시간(h)</label>
                  <input type="number" step="0.5" value={form.downtime_hours}
                    onChange={(e) => setForm((f) => ({ ...f, downtime_hours: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs text-gray-500">대응시간(h)</label>
                  <input type="number" step="0.5" value={form.response_time_hours}
                    onChange={(e) => setForm((f) => ({ ...f, response_time_hours: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs text-gray-500">비용(원)</label>
                  <input type="number" value={form.repair_cost}
                    onChange={(e) => setForm((f) => ({ ...f, repair_cost: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                </div>
              </div>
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
