import type { ResponseEnvelope, PaginatedResponse } from '../types/common'
import client from './client'

export interface DocumentItem {
  id: string
  title: string
  category_id: string | null
  category_name: string | null
  author: string | null
  author_id: string
  content: string | null
  version: string
  tags: string[]
  menu_type: string
  attachments?: AttachmentItem[]
  created_at: string | null
  updated_at: string | null
}

export interface AttachmentItem {
  id: string
  filename: string
  original_name: string
  file_path: string
  file_size: number
  mime_type: string
}

export interface CategoryItem {
  id: string
  name: string
  parent_id: string | null
  menu_type: string
  order: number
}

export async function fetchDocuments(params: {
  menu_type: string
  category_id?: string
  search?: string
  page?: number
  page_size?: number
}): Promise<PaginatedResponse<DocumentItem>> {
  const res = await client.get<ResponseEnvelope<PaginatedResponse<DocumentItem>>>(
    '/documents',
    { params }
  )
  return res.data.data!
}

export async function fetchDocument(id: string): Promise<DocumentItem> {
  const res = await client.get<ResponseEnvelope<DocumentItem>>(`/documents/${id}`)
  return res.data.data!
}

export async function createDocument(params: {
  title: string
  menu_type: string
  content?: string
  category_id?: string
  version?: string
  tags?: string
}): Promise<{ id: string }> {
  const res = await client.post<ResponseEnvelope<{ id: string }>>('/documents', null, {
    params,
  })
  return res.data.data!
}

export async function updateDocument(
  id: string,
  params: {
    title?: string
    content?: string
    category_id?: string
    version?: string
    tags?: string
  }
): Promise<void> {
  await client.put(`/documents/${id}`, null, { params })
}

export async function deleteDocument(id: string): Promise<void> {
  await client.delete(`/documents/${id}`)
}

export async function uploadAttachment(
  docId: string,
  file: File
): Promise<AttachmentItem> {
  const form = new FormData()
  form.append('file', file)
  const res = await client.post<ResponseEnvelope<AttachmentItem>>(
    `/documents/${docId}/attachments`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  )
  return res.data.data!
}

export async function fetchCategories(
  menu_type: string
): Promise<CategoryItem[]> {
  const res = await client.get<ResponseEnvelope<CategoryItem[]>>('/categories', {
    params: { menu_type },
  })
  return res.data.data!
}

export async function createCategory(params: {
  name: string
  menu_type: string
  parent_id?: string
  order?: number
}): Promise<{ id: string }> {
  const res = await client.post<ResponseEnvelope<{ id: string }>>(
    '/categories',
    null,
    { params }
  )
  return res.data.data!
}

export async function updateCategory(
  id: string,
  params: { name?: string; order?: number }
): Promise<void> {
  await client.put(`/categories/${id}`, null, { params })
}

export async function deleteCategory(id: string): Promise<void> {
  await client.delete(`/categories/${id}`)
}

export async function deleteAttachment(attId: string): Promise<void> {
  await client.delete(`/documents/attachments/${attId}`)
}
