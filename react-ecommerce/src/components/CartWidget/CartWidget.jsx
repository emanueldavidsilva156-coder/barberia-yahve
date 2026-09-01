import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import './CartWidget.scss'

/** Icono de carrito con la cantidad total de unidades agregadas. */
const CartWidget = () => {
  const { totalQuantity } = useCart()

  return (
    <Link
      to="/cart"
      className="cart-widget btn btn-outline-light position-relative"
      aria-label={`Ver carrito, ${totalQuantity} unidades`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM7.2 14.6l.03-.12.9-1.98h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49L19.16 4h-.01l-1.1 2-2.76 5H8.53l-.13-.27L6.16 6l-.95-2-.94-2H1v2h2l3.6 7.59-1.35 2.44C5.09 14.37 5 14.67 5 15c0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.15z" />
      </svg>

      <span className="ms-2 d-none d-sm-inline">Carrito</span>

      {totalQuantity > 0 && (
        <span className="badge rounded-pill bg-primary cart-widget__badge">
          {totalQuantity}
        </span>
      )}
    </Link>
  )
}

export default CartWidget
