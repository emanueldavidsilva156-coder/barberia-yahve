import { useState } from 'react'
import './ItemCount.scss'

const MIN_QUANTITY = 1

/**
 * Selector de unidades a agregar al carrito.
 * Valida el minimo, el limite de stock y los valores no numericos.
 *
 * @param {number} stock Unidades disponibles para agregar.
 * @param {(quantity: number) => void} onAdd Callback al confirmar la cantidad.
 */
const ItemCount = ({ stock, onAdd }) => {
  const [quantity, setQuantity] = useState(MIN_QUANTITY)
  const [error, setError] = useState('')

  const decrease = () => {
    setError('')
    setQuantity((prev) => Math.max(prev - 1, MIN_QUANTITY))
  }

  const increase = () => {
    setError('')
    setQuantity((prev) => Math.min(prev + 1, stock))
  }

  const handleChange = (event) => {
    const raw = event.target.value

    // Permite el campo vacio mientras el usuario escribe, pero marca el estado invalido.
    if (raw === '') {
      setQuantity('')
      setError('Ingresa una cantidad.')
      return
    }

    const parsed = Number(raw)

    if (!Number.isInteger(parsed)) {
      setError('La cantidad debe ser un numero entero.')
      return
    }

    if (parsed < MIN_QUANTITY) {
      setQuantity(MIN_QUANTITY)
      setError(`La cantidad minima es ${MIN_QUANTITY}.`)
      return
    }

    if (parsed > stock) {
      setQuantity(stock)
      setError(`Solo quedan ${stock} unidades disponibles.`)
      return
    }

    setError('')
    setQuantity(parsed)
  }

  const handleAdd = () => {
    if (quantity === '' || quantity < MIN_QUANTITY) {
      setError('Ingresa una cantidad valida.')
      return
    }

    onAdd(quantity)
  }

  const isDecreaseDisabled = quantity <= MIN_QUANTITY
  const isIncreaseDisabled = quantity >= stock

  return (
    <div className="item-count">
      <label className="form-label fw-semibold" htmlFor="quantity">
        Cantidad
      </label>

      <div className="input-group item-count__group">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={decrease}
          disabled={isDecreaseDisabled}
          aria-label="Restar una unidad"
        >
          &minus;
        </button>

        <input
          id="quantity"
          type="number"
          className={`form-control text-center${error ? ' is-invalid' : ''}`}
          value={quantity}
          min={MIN_QUANTITY}
          max={stock}
          step="1"
          onChange={handleChange}
          aria-describedby="quantity-help"
        />

        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={increase}
          disabled={isIncreaseDisabled}
          aria-label="Sumar una unidad"
        >
          +
        </button>
      </div>

      {error ? (
        <p className="text-danger small mt-2 mb-0" role="alert">
          {error}
        </p>
      ) : (
        <p id="quantity-help" className="text-secondary small mt-2 mb-0">
          {stock} unidades disponibles.
        </p>
      )}

      <button
        type="button"
        className="btn btn-primary w-100 mt-3"
        onClick={handleAdd}
        disabled={quantity === '' || quantity < MIN_QUANTITY}
      >
        Agregar al carrito
      </button>
    </div>
  )
}

export default ItemCount
