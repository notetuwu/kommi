import { CircleAlert, CircleCheck } from 'lucide-react'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react'

type ToastKind = 'ok' | 'error'

interface ToastItem {
  id: number
  message: string
  kind: ToastKind
}

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {})

export const useToast = () => useContext(ToastContext)

/** For code outside React, such as the query cache. Set while the provider is on the page. */
let push: (message: string, kind?: ToastKind) => void = () => {}

export const showToast = (message: string, kind?: ToastKind) => push(message, kind)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const add = useCallback((message: string, kind: ToastKind = 'ok') => {
    const id = nextId.current++
    setItems((list) => [...list.slice(-2), { id, message, kind }])
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), kind === 'error' ? 5000 : 2600)
  }, [])

  useEffect(() => {
    push = add
  }, [add])

  return (
    <ToastContext.Provider value={add}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === 'error' ? <CircleAlert /> : <CircleCheck />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
