import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)

const STORAGE_KEY = 'barberia-cart'

/** Recupera el carrito guardado para que no se pierda al refrescar la pagina. */
const readStoredCart = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(readStoredCart)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const isInCart = useCallback(
    (productId) => items.some((item) => item.id === productId),
    [items]
  )

  const getQuantityInCart = useCallback(
    (productId) => items.find((item) => item.id === productId)?.quantity ?? 0,
    [items]
  )

  /** Agrega el producto o suma unidades si ya estaba en el carrito, sin superar el stock. */
  const addItem = useCallback((product, quantity) => {
    setItems((prevItems) => {
      const existing = prevItems.find((item) => item.id === product.id)

      if (!existing) {
        return [...prevItems, { ...product, quantity }]
      }

      return prevItems.map((item) =>
        item.id === product.id
          ? { ...item, quantity: Math.min(item.quantity + quantity, item.stock) }
          : item
      )
    })
  }, [])

  const updateQuantity = useCallback((productId, quantity) => {
    setItems((prevItems) =>
      prevItems.map((item) =>
        item.id === productId
          ? { ...item, quantity: Math.min(Math.max(quantity, 1), item.stock) }
          : item
      )
    )
  }, [])

  const removeItem = useCallback((productId) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== productId))
  }, [])

  const clearCart = useCallback(() => setItems([]), [])

  const totalQuantity = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  )

  const total = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  )

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      total,
      isEmpty: items.length === 0,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      isInCart,
      getQuantityInCart
    }),
    [
      items,
      totalQuantity,
      total,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      isInCart,
      getQuantityInCart
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

/** Hook de acceso al carrito global. */
export const useCart = () => {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart debe usarse dentro de un CartProvider')
  }

  return context
}
