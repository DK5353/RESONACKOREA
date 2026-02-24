import { useEffect, useState, useCallback } from 'react'
import { Plus } from 'lucide-react'
import {
  fetchConstruction,
  createConstruction,
  type ConstructionItem,
} from '../api/schedules'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

export default function ConstructionSchedulePage() {
  const [items, setItems] = useState<ConstructionItem[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    project_name: '',
    start_date: '',
    end_date: '',
    contractor: '',
    location: '',
    line: '',
    progress_pct: 0,
  })

  const loadData = useCallback(async () => {
    const data = await fetchConstruction()
    setItems(data)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  const handleCreate = async () => {
    if (!form.project_name || !form.start_date || !form.end_date) return
    await createConstruction(form)
    setShowForm(false)
    setForm({
      project_name: '',
      start_date: '',
      end_date: '',
      contractor: '',
      location: '',
      line: '',
      progress_pct: 0,
    })
    loadData()
  }

  const ganttData = items.map((item) => ({
    name: item.project_name,
    progress: item.progress_pct,
    remaining: 100 - item.progress_pct,
  }))

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">공사 마스터 스케줄</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus size={16} />
          공사 추가
        </button>
      </div>

      {/* Gantt-style progress chart */}
      {ganttData.length > 0 && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="mb-4 text-sm font-semibold text-gray-900">
            공사 진행률
          </h3>
          <ResponsiveContainer width="100%" height={Math.max(200, ganttData.length * 50)}>
            <BarChart data={ganttData} layout="vertical" barSize={20}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} unit="%" />
              <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="progress" stackId="a" fill="#0D9488" name="진행" />
              <Bar dataKey="remaining" stackId="a" fill="#E5E7EB" name="잔여" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 font-medium text-gray-600">프로젝트</th>
              <th className="px-4 py-3 font-medium text-gray-600">시공사</th>
              <th className="px-4 py-3 font-medium text-gray-600">위치</th>
              <th className="px-4 py-3 font-medium text-gray-600">라인</th>
              <th className="px-4 py-3 font-medium text-gray-600">시작일</th>
              <th className="px-4 py-3 font-medium text-gray-600">종료일</th>
              <th className="px-4 py-3 font-medium text-gray-600">진행률</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                  공사 일정이 없습니다
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {item.project_name}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {item.contractor || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {item.location || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{item.line || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {item.start_date || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {item.end_date || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 rounded-full bg-gray-200">
                        <div
                          className="h-2 rounded-full bg-teal-500"
                          style={{ width: `${item.progress_pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">
                        {item.progress_pct}%
                      </span>
                    </div>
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
            <h3 className="mb-4 text-lg font-semibold">공사 추가</h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="프로젝트명"
                value={form.project_name}
                onChange={(e) => setForm((f) => ({ ...f, project_name: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="시공사"
                value={form.contractor}
                onChange={(e) => setForm((f) => ({ ...f, contractor: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="위치"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="라인"
                  value={form.line}
                  onChange={(e) => setForm((f) => ({ ...f, line: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-500">진행률: {form.progress_pct}%</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={form.progress_pct}
                  onChange={(e) => setForm((f) => ({ ...f, progress_pct: Number(e.target.value) }))}
                  className="w-full"
                />
              </div>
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
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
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
