import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, FileText, Trash2 } from 'lucide-react'
import {
  fetchDocuments,
  fetchCategories,
  deleteCategory,
  type DocumentItem,
  type CategoryItem,
} from '../api/documents'
import SearchBar from '../components/common/SearchBar'
import Pagination from '../components/common/Pagination'

interface Props {
  menuType: 'MANUAL' | 'DRAWING'
  title: string
  basePath: string
}

export default function DocumentListPage({ menuType, title, basePath }: Props) {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string | undefined>()
  const pageSize = 20
  const navigate = useNavigate()

  const loadData = useCallback(async () => {
    try {
      const data = await fetchDocuments({
        menu_type: menuType,
        page,
        page_size: pageSize,
        search: search || undefined,
        category_id: categoryId,
      })
      setDocuments(data.items)
      setTotal(data.total)
    } catch {
      /* empty */
    }
  }, [menuType, page, pageSize, search, categoryId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData()
  }, [loadData])

  useEffect(() => {
    fetchCategories(menuType).then(setCategories).catch(() => {})
  }, [menuType])

  const handleDeleteCategory = async (catId: string) => {
    if (!confirm('이 카테고리를 삭제하시겠습니까?\n해당 카테고리의 문서는 유지되지만 카테고리 분류가 해제됩니다.')) return
    await deleteCategory(catId)
    setCategories((prev) => prev.filter((c) => c.id !== catId))
    if (categoryId === catId) {
      setCategoryId(undefined)
    }
    loadData()
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <button
          onClick={() => navigate(`${basePath}/new`)}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700"
        >
          <Plus size={16} />
          문서 작성
        </button>
      </div>

      <div className="mb-4 flex gap-4">
        <div className="w-64">
          <SearchBar onSearch={(q) => { setSearch(q); setPage(1) }} placeholder="제목, 태그 검색..." />
        </div>
        <select
          value={categoryId || ''}
          onChange={(e) => { setCategoryId(e.target.value || undefined); setPage(1) }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
        >
          <option value="">전체 카테고리</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {categoryId && (
          <button
            onClick={() => handleDeleteCategory(categoryId)}
            className="flex items-center gap-1 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-500 hover:bg-red-50"
            title="선택된 카테고리 삭제"
          >
            <Trash2 size={14} />
            카테고리 삭제
          </button>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 font-medium text-gray-600">제목</th>
              <th className="px-4 py-3 font-medium text-gray-600">카테고리</th>
              <th className="px-4 py-3 font-medium text-gray-600">작성자</th>
              <th className="px-4 py-3 font-medium text-gray-600">버전</th>
              <th className="px-4 py-3 font-medium text-gray-600">작성일</th>
            </tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-gray-400">
                  문서가 없습니다
                </td>
              </tr>
            ) : (
              documents.map((doc) => (
                <tr
                  key={doc.id}
                  className="cursor-pointer border-b border-gray-100 transition-colors hover:bg-gray-50"
                >
                  <td className="px-4 py-3">
                    <Link
                      to={`${basePath}/${doc.id}`}
                      className="flex items-center gap-2 font-medium text-gray-900 hover:text-teal-600"
                    >
                      <FileText size={16} className="text-gray-400" />
                      {doc.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {doc.category_name || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{doc.author || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{doc.version}</td>
                  <td className="px-4 py-3 text-gray-500">
                    {doc.created_at
                      ? new Date(doc.created_at).toLocaleDateString('ko')
                      : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
