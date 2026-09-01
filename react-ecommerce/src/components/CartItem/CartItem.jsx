import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { formatPrice } from '../../utils/formatPrice'
import './CartItem.scss'

/** Fila de producto dentro del carrito, con su cantidad y subtotal. */
const CartItem = ({ item }) => {
  const { id, name, price, quantity, image, stock } = item
  const { updateQuantity, removeItem } = useCart()

  const subtotal = price * quantity

  return (
    <li className="list-group-item cart-item">
      <div className="d-flex gap-3 align-items-center flex-wrap">
        <img src={image} alt={name} className="cart-item__img" />

        <div className="flex-grow-1">
          <Link to={`/item/${id}`} className="cart-item__name fw-semibold">
            {name}
          </Link>
          <p className="text-secondary small mb-0">{formatPrice(price)} por unidad</p>
        </div>

        <div className="input-group cart-item__count">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => updateQuantity(id, quantity - 1)}
            disabled={quantity <= 1}
            aria-label={`Restar una unidad de ${name}`}
          >
            &minus;
          </button>
          <span className="form-control form-control-sm text-center">{quantity}</span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => updateQuantity(id, quantity + 1)}
            disabled={quantity >= stock}
            aria-label={`Sumar una unidad de ${name}`}
          >
            +
          </button>
        </div>

        <p className="cart-item__subtotal fw-bold mb-0">{formatPrice(subtotal)}</p>

        <button
          type="button"
          className="btn btn-sm btn-outline-danger"
          onClick={() => removeItem(id)}
          aria-label={`Eliminar ${name} del carrito`}
        >
          Eliminar
        </button>
      </div>
    </li>
  )
}

export default CartItem
