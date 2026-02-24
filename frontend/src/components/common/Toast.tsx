import { useEffect, useState, createContext, useContext, useCallback, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ToastMessage {
  id: number
  type: 'success' | 'error' | 'info'
  message: string
}

interface ToastContextType {
  toast: (type: ToastMessage['type'], message: string) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

let nextId = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([])

  const toast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = ++nextId
    setMessages((prev) => [...prev, { id, type, message }])
  }, [])

  const remove = useCallback((id: number) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2">
        {messages.map((msg) => (
          <ToastItem key={msg.id} message={msg} onClose={() => remove(msg.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

function ToastItem({
  message,
  onClose,
}: {
  message: ToastMessage
  onClose: () => void
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000)
    return () => clearTimeout(timer)
  }, [onClose])

  const bg =
    message.type === 'success'
      ? 'bg-green-50 border-green-300 text-green-800'
      : message.type === 'error'
        ? 'bg-red-50 border-red-300 text-red-800'
        : 'bg-teal-50 border-teal-300 text-teal-800'

  return (
    <div
      className={`pointer-events-auto flex items-center gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg ${bg}`}
    >
      <span>{message.message}</span>
      <button onClick={onClose} className="opacity-60 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
