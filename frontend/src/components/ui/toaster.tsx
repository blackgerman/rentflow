'use client'
import * as Toast from '@radix-ui/react-toast'
import { createContext, useContext, useState, ReactNode } from 'react'
import { X } from 'lucide-react'

interface ToastMessage {
  id: string
  title: string
  description?: string
  type?: 'success' | 'error'
}
interface ToastCtx {
  toast: (msg: Omit<ToastMessage, 'id'>) => void
}
const ToastContext = createContext<ToastCtx>({ toast: () => {} })
export const useToast = () => useContext(ToastContext)

export function Toaster({ children }: { children?: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([])
  const toast = (msg: Omit<ToastMessage, 'id'>) =>
    setMessages((p) => [...p, { ...msg, id: Math.random().toString() }])
  const remove = (id: string) => setMessages((p) => p.filter((m) => m.id !== id))

  return (
    <ToastContext.Provider value={{ toast }}>
      <Toast.Provider swipeDirection="right">
        {children}
        {messages.map((m) => (
          <Toast.Root
            key={m.id}
            className={`fixed bottom-4 right-4 z-50 rounded-lg shadow-lg p-4 pr-8 max-w-sm ${
              m.type === 'error'
                ? 'bg-red-50 border border-red-200'
                : 'bg-white border border-gray-200'
            }`}
            onOpenChange={(v) => !v && remove(m.id)}
          >
            <Toast.Title className="font-medium text-sm">{m.title}</Toast.Title>
            {m.description && (
              <Toast.Description className="text-xs text-gray-500 mt-1">
                {m.description}
              </Toast.Description>
            )}
            <Toast.Close className="absolute top-2 right-2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport />
      </Toast.Provider>
    </ToastContext.Provider>
  )
}
