import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

const NotificationContext = createContext(null)

const AUTO_DISMISS_MS = 3000

/** Provee los avisos flotantes (toasts de Bootstrap) que confirman acciones del usuario. */
export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => {
    setNotifications((prev) => prev.filter((notification) => notification.id !== id))
  }, [])

  const notify = useCallback(
    (message, variant = 'success') => {
      const id = nextId.current++
      setNotifications((prev) => [...prev, { id, message, variant }])
      window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS)
    },
    [dismiss]
  )

  const value = useMemo(() => ({ notify }), [notify])

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3">
        {notifications.map(({ id, message, variant }) => (
          <div
            key={id}
            className={`toast show align-items-center text-white bg-${variant} border-0 mb-2`}
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
          >
            <div className="d-flex">
              <div className="toast-body">{message}</div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                aria-label="Cerrar"
                onClick={() => dismiss(id)}
              />
            </div>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  )
}

export const useNotification = () => {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error('useNotification debe usarse dentro de un NotificationProvider')
  }

  return context
}
