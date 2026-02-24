import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Download, Trash2, Edit, FileText, Image as ImageIcon, File } from 'lucide-react'
import {
  fetchDocument,
  deleteDocument,
  uploadAttachment,
  deleteAttachment,
  type DocumentItem,
} from '../api/documents'
import FileUploader from '../components/common/FileUploader'

interface Props {
  basePath: string
}

export default function DocumentDetailPage({ basePath }: Props) {
  const { id } = useParams<{ id: string }>()
  const [doc, setDoc] = useState<DocumentItem | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (id) {
      fetchDocument(id).then(setDoc).catch(() => navigate(basePath))
    }
  }, [id, basePath, navigate])

  const handleDelete = async () => {
    if (!id || !confirm('이 문서를 삭제하시겠습니까?')) return
    await deleteDocument(id)
    navigate(basePath)
  }

  const handleUpload = async (file: File) => {
    if (!id) return
    await uploadAttachment(id, file)
    const updated = await fetchDocument(id)
    setDoc(updated)
  }

  const handleDeleteAttachment = async (attId: string) => {
    if (!id || !confirm('이 첨부파일을 삭제하시겠습니까?')) return
    await deleteAttachment(attId)
    const updated = await fetchDocument(id)
    setDoc(updated)
  }

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.startsWith('image/')) return <ImageIcon size={16} className="text-green-500" />
    if (mimeType === 'application/pdf') return <FileText size={16} className="text-red-500" />
    return <File size={16} className="text-gray-500" />
  }

  if (!doc) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-400">
        로딩 중...
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          to={basePath}
          className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft size={16} />
          목록으로
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{doc.title}</h1>
            <div className="mt-2 flex items-center gap-4 text-sm text-gray-500">
              <span>작성자: {doc.author || '-'}</span>
              <span>버전: {doc.version}</span>
              <span>
                작성일:{' '}
                {doc.created_at
                  ? new Date(doc.created_at).toLocaleDateString('ko')
                  : '-'}
              </span>
              {doc.category_name && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs">
                  {doc.category_name}
                </span>
              )}
            </div>
            {doc.tags.length > 0 && (
              <div className="mt-2 flex gap-1">
                {doc.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`${basePath}/${id}/edit`)}
              className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
            >
              <Edit size={16} />
              수정
            </button>
            <button
              onClick={handleDelete}
              className="flex items-center gap-1 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 size={16} />
              삭제
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        {doc.content ? (
          <div
            className="prose max-w-none text-sm text-gray-700"
            dangerouslySetInnerHTML={{ __html: doc.content }}
          />
        ) : (
          <div className="text-sm text-gray-400">내용이 없습니다.</div>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">
            첨부파일 {doc.attachments && doc.attachments.length > 0 && `(${doc.attachments.length})`}
          </h3>
          <FileUploader onUpload={handleUpload} />
        </div>
        {doc.attachments && doc.attachments.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {doc.attachments.map((att) => (
              <div
                key={att.id}
                className="rounded-lg border border-gray-200 p-4"
              >
                {/* 미리보기 */}
                {att.mime_type?.startsWith('image/') ? (
                  <img
                    src={att.file_path}
                    alt={att.original_name}
                    className="mb-3 h-40 w-full rounded-lg border border-gray-100 object-contain"
                  />
                ) : att.mime_type === 'application/pdf' ? (
                  <iframe
                    src={att.file_path}
                    title={att.original_name}
                    className="mb-3 h-56 w-full rounded-lg border border-gray-100"
                  />
                ) : (
                  <div className="mb-3 flex h-28 items-center justify-center rounded-lg border border-gray-100 bg-gray-50">
                    <File size={40} className="text-gray-300" />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {getFileIcon(att.mime_type || '')}
                  <span className="flex-1 truncate text-sm text-gray-700">
                    {att.original_name}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-400">
                    {(att.file_size / 1024).toFixed(1)} KB
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={att.file_path}
                      download={att.original_name}
                      className="flex items-center gap-1 text-sm text-teal-600 hover:underline"
                    >
                      <Download size={14} />
                      다운로드
                    </a>
                    <button
                      onClick={() => handleDeleteAttachment(att.id)}
                      className="flex items-center gap-1 text-sm text-red-500 hover:underline"
                    >
                      <Trash2 size={14} />
                      삭제
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">첨부파일이 없습니다</p>
        )}
      </div>
    </div>
  )
}
