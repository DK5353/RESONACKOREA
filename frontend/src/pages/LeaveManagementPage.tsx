import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2, Pencil, Check, X } from 'lucide-react'
import client from '../api/client'
import type { ResponseEnvelope } from '../types/common'
import { useAuth } from '../stores/authStore'

interface LeaveItem {
  id: string
  user_id: string
  leave_type: string
  date: string
  total_annual_days: number
  used_days: number
  remaining_days: number
}

interface Balance {
  total_annual_days: number
  used_days: number
  remaining_days: number
}

export default function LeaveManagementPage() {
  const currentYear = new Date().getFullYear()
  const { user } = useAuth()
  const [leaves, setLeaves] = useState<LeaveItem[]>([])
  const [balance, setBalance] = useState<Balance | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ date: '', leave_type: 'annual' })
  const [editingTotal, setEditingTotal] = useState(false)
  const [totalInput, setTotalInput] = useState('')

  const loadData = useCallback(async () => {
    const res = await client.get<ResponseEnvelope<LeaveItem[]>>('/leaves', {
      params: { year: currentYear, user_id: user?.id },
    })
    setLeaves(res.data.data || [])

    const balRes = await client.get<ResponseEnvelope<Balance>>('/leaves/balance', {
      params: { year: currentYear },
    })
    setBalance(balRes.data.data || null)
  }, [currentYear, user?.id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  const handleCreate = async () => {
    if (!form.date) return
    await client.post('/leaves', null, { params: form })
    setShowForm(false)
    setForm({ date: '', leave_type: 'annual' })
    loadData()
  }

  const handleSaveTotal = async () => {
    const val = parseFloat(totalInput)
    if (isNaN(val) || val < 0) return
    await client.patch('/leaves/balance', null, {
      params: { year: currentYear, total_annual_days: val },
    })
    setEditingTotal(false)
    loadData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return
    await client.delete(`/leaves/${id}`)
    loadData()
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">연차관리</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus size={16} />
          연차 신청
        </button>
      </div>

      {/* Balance cards */}
      {balance && (
        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500">총 연차</div>
              {!editingTotal && (
                <button
                  onClick={() => { setEditingTotal(true); setTotalInput(String(balance.total_annual_days)) }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <Pencil size={14} />
                </button>
              )}
            </div>
            {editingTotal ? (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={totalInput}
                  onChange={(e) => setTotalInput(e.target.value)}
                  className="w-20 rounded-md border border-gray-300 px-2 py-1 text-lg font-bold text-gray-900"
                  autoFocus
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSaveTotal(); if (e.key === 'Escape') setEditingTotal(false) }}
                />
                <span className="text-sm text-gray-400">일</span>
                <button onClick={handleSaveTotal} className="text-green-600 hover:text-green-700"><Check size={18} /></button>
                <button onClick={() => setEditingTotal(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
              </div>
            ) : (
              <div className="mt-1 text-3xl font-bold text-gray-900">
                {balance.total_annual_days}
                <span className="text-sm font-normal text-gray-400">일</span>
              </div>
            )}
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-sm text-gray-500">사용</div>
            <div className="mt-1 text-3xl font-bold text-teal-600">
              {balance.used_days}
              <span className="text-sm font-normal text-gray-400">일</span>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-sm text-gray-500">잔여</div>
            <div className="mt-1 text-3xl font-bold text-green-600">
              {balance.remaining_days}
              <span className="text-sm font-normal text-gray-400">일</span>
            </div>
          </div>
        </div>
      )}

      {/* Leave table */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 font-medium text-gray-600">날짜</th>
              <th className="px-4 py-3 font-medium text-gray-600">유형</th>
              <th className="px-4 py-3 font-medium text-gray-600">사용일수</th>
              <th className="px-4 py-3 font-medium text-gray-600">잔여일수</th>
              <th className="px-4 py-3 font-medium text-gray-600">작업</th>
            </tr>
          </thead>
          <tbody>
            {leaves.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-gray-400">
                  연차 기록이 없습니다
                </td>
              </tr>
            ) : (
              leaves.map((leave) => (
                <tr key={leave.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900">{leave.date}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {leave.leave_type === 'annual'
                      ? '연차'
                      : leave.leave_type === 'half'
                        ? '반차'
                        : '병가'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{leave.used_days}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {leave.remaining_days}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(leave.id)}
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

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">연차 신청</h3>
            <div className="space-y-3">
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <select
                value={form.leave_type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, leave_type: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="annual">연차</option>
                <option value="half">반차</option>
                <option value="sick">병가</option>
              </select>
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
                신청
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
