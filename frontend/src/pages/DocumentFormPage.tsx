import { useEffect, useState, useRef, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Upload, X, FileText, Image as ImageIcon, File, Trash2 } from 'lucide-react'
import {
  createDocument,
  fetchDocument,
  updateDocument,
  fetchCategories,
  createCategory,
  deleteCategory,
  uploadAttachment,
  deleteAttachment,
  type CategoryItem,
  type AttachmentItem,
} from '../api/documents'
import RichTextEditor from '../components/common/RichTextEditor'

interface Props {
  menuType: 'MANUAL' | 'DRAWING'
  basePath: string
  title: string
}

interface PendingFile {
  file: File
  previewUrl: string | null
}

export default function DocumentFormPage({ menuType, basePath, title }: Props) {
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [existingAttachments, setExistingAttachments] = useState<AttachmentItem[]>([])
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [isCustomCategory, setIsCustomCategory] = useState(false)
  const [customCategoryName, setCustomCategoryName] = useState('')
  const [form, setForm] = useState({
    title: '',
    content: '',
    category_id: '',
    version: '1.0',
    tags: '',
  })

  useEffect(() => {
    fetchCategories(menuType).then(setCategories).catch(() => {})
    if (id) {
      fetchDocument(id).then((doc) => {
        setForm({
          title: doc.title,
          content: doc.content || '',
          category_id: doc.category_id || '',
          version: doc.version,
          tags: doc.tags.join(','),
        })
        if (doc.attachments) {
          setExistingAttachments(doc.attachments)
        }
      })
    }
  }, [id, menuType])

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    const newPending: PendingFile[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      let previewUrl: string | null = null

      if (file.type.startsWith('image/')) {
        previewUrl = URL.createObjectURL(file)
      } else if (file.type === 'application/pdf') {
        previewUrl = URL.createObjectURL(file)
      }

      newPending.push({ file, previewUrl })
    }
    setPendingFiles((prev) => [...prev, ...newPending])
    e.target.value = ''
  }

  const removePendingFile = (index: number) => {
    setPendingFiles((prev) => {
      const removed = prev[index]
      if (removed.previewUrl) URL.revokeObjectURL(removed.previewUrl)
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleDeleteCategory = async (catId: string) => {
    if (!confirm('이 카테고리를 삭제하시겠습니까?')) return
    await deleteCategory(catId)
    setCategories((prev) => prev.filter((c) => c.id !== catId))
    if (form.category_id === catId) {
      setForm((f) => ({ ...f, category_id: '' }))
    }
  }

  const removeExistingAttachment = async (attId: string) => {
    if (!confirm('이 첨부파일을 삭제하시겠습니까?')) return
    await deleteAttachment(attId)
    setExistingAttachments((prev) => prev.filter((a) => a.id !== attId))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setUploading(true)

    try {
      // 자유기입 카테고리인 경우 새 카테고리 생성
      let categoryId = form.category_id
      if (isCustomCategory && customCategoryName.trim()) {
        const newCat = await createCategory({
          name: customCategoryName.trim(),
          menu_type: menuType,
        })
        categoryId = newCat.id
      }

      let docId = id
      if (isEdit && id) {
        await updateDocument(id, {
          title: form.title,
          content: form.content,
          category_id: categoryId || undefined,
          version: form.version,
          tags: form.tags || undefined,
        })
      } else {
        const result = await createDocument({
          title: form.title,
          menu_type: menuType,
          content: form.content,
          category_id: categoryId || undefined,
          version: form.version,
          tags: form.tags || undefined,
        })
        docId = result.id
      }

      // 대기중인 파일 업로드
      if (docId && pendingFiles.length > 0) {
        for (const pf of pendingFiles) {
          await uploadAttachment(docId, pf.file)
        }
      }

      navigate(`${basePath}/${docId}`)
    } catch {
      alert('저장 중 오류가 발생했습니다.')
    } finally {
      setUploading(false)
    }
  }

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <ImageIcon size={16} className="text-green-500" />
    if (mimeType === 'application/pdf') return <FileText size={16} className="text-red-500" />
    return <File size={16} className="text-gray-500" />
  }

  const renderPreview = (pf: PendingFile) => {
    if (pf.file.type.startsWith('image/') && pf.previewUrl) {
      return (
        <img
          src={pf.previewUrl}
          alt={pf.file.name}
          className="h-32 w-full rounded-lg border border-gray-200 object-contain"
        />
      )
    }
    if (pf.file.type === 'application/pdf' && pf.previewUrl) {
      return (
        <iframe
          src={pf.previewUrl}
          title={pf.file.name}
          className="h-48 w-full rounded-lg border border-gray-200"
        />
      )
    }
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-gray-200 bg-gray-50">
        <File size={32} className="text-gray-300" />
      </div>
    )
  }

  const renderExistingPreview = (att: AttachmentItem) => {
    if (att.mime_type?.startsWith('image/')) {
      return (
        <img
          src={att.file_path}
          alt={att.original_name}
          className="h-32 w-full rounded-lg border border-gray-200 object-contain"
        />
      )
    }
    if (att.mime_type === 'application/pdf') {
      return (
        <iframe
          src={att.file_path}
          title={att.original_name}
          className="h-48 w-full rounded-lg border border-gray-200"
        />
      )
    }
    return (
      <div className="flex h-24 items-center justify-center rounded-lg border border-gray-200 bg-gray-50">
        <File size={32} className="text-gray-300" />
      </div>
    )
  }

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft size={16} />
        돌아가기
      </button>

      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        {isEdit ? `${title} 수정` : `${title} 작성`}
      </h1>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6"
      >
        {/* 제목 */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            제목 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* 카테고리 */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              카테고리 <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-1">
              <select
                value={isCustomCategory ? '__custom__' : form.category_id}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setIsCustomCategory(true)
                    setForm((f) => ({ ...f, category_id: '' }))
                  } else {
                    setIsCustomCategory(false)
                    setCustomCategoryName('')
                    setForm((f) => ({ ...f, category_id: e.target.value }))
                  }
                }}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                required={!isCustomCategory}
              >
                <option value="">카테고리 선택</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value="__custom__">+ 직접 입력</option>
              </select>
              {form.category_id && !isCustomCategory && (
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(form.category_id)}
                  className="flex-shrink-0 rounded-lg border border-red-300 px-2.5 py-2 text-red-500 hover:bg-red-50"
                  title="선택된 카테고리 삭제"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            {isCustomCategory && (
              <input
                type="text"
                value={customCategoryName}
                onChange={(e) => setCustomCategoryName(e.target.value)}
                placeholder="새 카테고리명을 입력하세요"
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none"
                required
              />
            )}
          </div>
          {/* 버전 */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              버전
            </label>
            <input
              type="text"
              value={form.version}
              onChange={(e) =>
                setForm((f) => ({ ...f, version: e.target.value }))
              }
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>
          {/* 태그 */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              태그 (쉼표 구분)
            </label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              placeholder="예: 안전,설비,매뉴얼"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>

        {/* 내용 */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            내용
          </label>
          <RichTextEditor
            content={form.content}
            onChange={(html) => setForm((f) => ({ ...f, content: html }))}
          />
        </div>

        {/* 첨부파일 영역 */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700">
              첨부파일
            </label>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50"
            >
              <Upload size={16} />
              파일 추가
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif,.dwg,.dxf,.zip,.rar"
            />
          </div>

          {/* 기존 첨부파일 (수정 모드) */}
          {existingAttachments.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-medium text-gray-500">기존 첨부파일</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {existingAttachments.map((att) => (
                  <div key={att.id} className="relative rounded-lg border border-gray-200 p-3">
                    <button
                      type="button"
                      onClick={() => removeExistingAttachment(att.id)}
                      className="absolute -top-2 -right-2 rounded-full bg-red-500 p-0.5 text-white shadow hover:bg-red-600"
                    >
                      <X size={14} />
                    </button>
                    {renderExistingPreview(att)}
                    <div className="mt-2 flex items-center gap-2">
                      {getFileIcon(att.mime_type || '')}
                      <span className="flex-1 truncate text-xs text-gray-600">
                        {att.original_name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">
                      {(att.file_size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 새로 추가할 파일 */}
          {pendingFiles.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-gray-500">
                새 첨부파일 ({pendingFiles.length}개)
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {pendingFiles.map((pf, idx) => (
                  <div key={idx} className="relative rounded-lg border border-teal-200 bg-teal-50/30 p-3">
                    <button
                      type="button"
                      onClick={() => removePendingFile(idx)}
                      className="absolute -top-2 -right-2 rounded-full bg-red-500 p-0.5 text-white shadow hover:bg-red-600"
                    >
                      <X size={14} />
                    </button>
                    {renderPreview(pf)}
                    <div className="mt-2 flex items-center gap-2">
                      {getFileIcon(pf.file.type)}
                      <span className="flex-1 truncate text-xs text-gray-600">
                        {pf.file.name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">
                      {(pf.file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {existingAttachments.length === 0 && pendingFiles.length === 0 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <Upload size={32} className="mx-auto mb-2 text-gray-400" />
              <p className="text-sm text-gray-500">
                클릭하거나 파일을 선택하여 첨부하세요
              </p>
              <p className="mt-1 text-xs text-gray-400">
                PDF, Office, 이미지, CAD 파일 지원 (최대 50MB)
              </p>
            </div>
          )}
        </div>

        {/* 버튼 */}
        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-teal-600 px-6 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {uploading ? '저장 중...' : isEdit ? '수정' : '작성'}
          </button>
        </div>
      </form>
    </div>
  )
}
