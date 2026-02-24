import { useEffect, useState, useCallback } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
  parseISO,
  isWithinInterval,
} from 'date-fns'
import { ko } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus, Download } from 'lucide-react'
import {
  fetchSchedules,
  createSchedule,
  deleteSchedule,
  type ScheduleEvent,
} from '../api/schedules'

export default function ScheduleCalendarPage() {
  const [events, setEvents] = useState<ScheduleEvent[]>([])
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '',
    event_type: 'CONSTRUCTION',
    start_date: '',
    end_date: '',
    color: '#0D9488',
    description: '',
  })

  const loadEvents = useCallback(async () => {
    const start = format(startOfMonth(currentMonth), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentMonth), 'yyyy-MM-dd')
    const data = await fetchSchedules({ start, end })
    setEvents(data)
  }, [currentMonth])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadEvents()
  }, [loadEvents])

  const handleCreate = async () => {
    if (!form.title || !form.start_date || !form.end_date) return
    await createSchedule(form)
    setShowForm(false)
    setForm({
      title: '',
      event_type: 'CONSTRUCTION',
      start_date: '',
      end_date: '',
      color: '#0D9488',
      description: '',
    })
    loadEvents()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return
    await deleteSchedule(id)
    loadEvents()
  }

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startPadding = getDay(monthStart)

  const getEventsForDay = (day: Date) =>
    events.filter((ev) => {
      const start = parseISO(ev.start_date)
      const end = parseISO(ev.end_date)
      return (
        isSameDay(day, start) ||
        isSameDay(day, end) ||
        isWithinInterval(day, { start, end })
      )
    })

  const handleExport = () => {
    const start = format(startOfMonth(currentMonth), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentMonth), 'yyyy-MM-dd')
    window.open(`/api/v1/schedules/export?start=${start}&end=${end}`)
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">전체 스케줄</h1>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            <Download size={16} />
            Excel 다운로드
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            <Plus size={16} />
            일정 추가
          </button>
        </div>
      </div>

      {/* Month navigation */}
      <div className="mb-4 flex items-center justify-center gap-4">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="rounded-md p-1 hover:bg-gray-100"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="text-lg font-semibold">
          {format(currentMonth, 'yyyy년 MM월', { locale: ko })}
        </h2>
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="rounded-md p-1 hover:bg-gray-100"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Calendar grid */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="grid grid-cols-7 border-b border-gray-200">
          {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
            <div
              key={d}
              className="px-2 py-3 text-center text-sm font-medium text-gray-600"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: startPadding }).map((_, i) => (
            <div key={`pad-${i}`} className="min-h-24 border-b border-r border-gray-100 bg-gray-50" />
          ))}
          {days.map((day) => {
            const dayEvents = getEventsForDay(day)
            return (
              <div
                key={day.toISOString()}
                className="min-h-24 border-b border-r border-gray-100 p-1"
              >
                <div className="mb-1 text-xs text-gray-500">
                  {format(day, 'd')}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className="cursor-pointer truncate rounded px-1 py-0.5 text-xs text-white"
                      style={{ backgroundColor: ev.color }}
                      title={ev.title}
                      onClick={() => handleDelete(ev.id)}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="px-1 text-xs text-gray-400">
                      +{dayEvents.length - 3}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Event form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">일정 추가</h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="제목"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              />
              <select
                value={form.event_type}
                onChange={(e) => setForm((f) => ({ ...f, event_type: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="CONSTRUCTION">공사</option>
                <option value="MAINTENANCE">메인테넌스</option>
                <option value="LEAVE">연차</option>
              </select>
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
                type="color"
                value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                className="h-10 w-full rounded-lg border border-gray-300"
              />
              <textarea
                placeholder="설명"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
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
