import type { ResponseEnvelope } from '../types/common'
import client from './client'

export interface ScheduleEvent {
  id: string
  title: string
  event_type: string
  start_date: string
  end_date: string
  status: string
  assignee_id: string | null
  assignee_name: string | null
  color: string
  description: string | null
  created_by: string
  created_at: string | null
}

export interface ConstructionItem {
  id: string
  event_id: string
  project_name: string
  contractor: string | null
  location: string | null
  line: string | null
  progress_pct: number
  gantt_order: number
  start_date: string | null
  end_date: string | null
  status: string | null
}

export async function fetchSchedules(params?: {
  start?: string
  end?: string
  event_type?: string
}): Promise<ScheduleEvent[]> {
  const res = await client.get<ResponseEnvelope<ScheduleEvent[]>>('/schedules', {
    params,
  })
  return res.data.data!
}

export async function createSchedule(params: {
  title: string
  event_type: string
  start_date: string
  end_date: string
  status?: string
  assignee_id?: string
  color?: string
  description?: string
}): Promise<{ id: string }> {
  const res = await client.post<ResponseEnvelope<{ id: string }>>(
    '/schedules',
    null,
    { params }
  )
  return res.data.data!
}

export async function updateSchedule(
  id: string,
  params: Record<string, string | undefined>
): Promise<void> {
  await client.put(`/schedules/${id}`, null, { params })
}

export async function deleteSchedule(id: string): Promise<void> {
  await client.delete(`/schedules/${id}`)
}

export async function fetchConstruction(): Promise<ConstructionItem[]> {
  const res = await client.get<ResponseEnvelope<ConstructionItem[]>>(
    '/construction'
  )
  return res.data.data!
}

export async function createConstruction(params: {
  project_name: string
  start_date: string
  end_date: string
  contractor?: string
  location?: string
  line?: string
  progress_pct?: number
  gantt_order?: number
}): Promise<{ id: string }> {
  const res = await client.post<ResponseEnvelope<{ id: string }>>(
    '/construction',
    null,
    { params }
  )
  return res.data.data!
}
