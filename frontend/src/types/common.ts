export interface ResponseEnvelope<T = unknown> {
  status: 'success' | 'error'
  data: T | null
  error: string | null
  metadata: Record<string, string>
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export const DEPARTMENTS = [
  '관리부',
  '생산기술',
  '생산부',
  '품질보증',
] as const

export type Department = (typeof DEPARTMENTS)[number]
