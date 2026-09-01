import { Link } from 'react-router-dom'
import CartItem from '../CartItem/CartItem'
import { useCart } from '../../context/CartContext'
import { formatPrice } from '../../utils/formatPrice'

/** Vista del carrito: productos, cantidades, subtotales y total final. */
const Cart = () => {
  const { items, total, totalQuantity, isEmpty, clearCart } = useCart()

  if (isEmpty) {
    return (
      <section className="container py-5 text-center">
        <h1 className="h3 fw-bold">Tu carrito esta vacio</h1>
        <p className="text-secondary">
          Todavia no agregaste productos. Explora el catalogo y elegi tus favoritos.
        </p>
        <Link to="/" className="btn btn-primary">
          Ver catalogo
        </Link>
      </section>
    )
  }

  return (
    <section className="container py-5">
      <h1 className="h3 fw-bold mb-4">Tu carrito</h1>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <ul className="list-group shadow-sm">
            {items.map((item) => (
              <CartItem item={item} key={item.id} />
            ))}
          </ul>

          <button type="button" className="btn btn-outline-danger mt-3" onClick={clearCart}>
            Vaciar carrito
          </button>
        </div>

        <div className="col-12 col-lg-4">
          <aside className="card shadow-sm">
            <div className="card-body">
              <h2 className="h5 card-title mb-3">Resumen de compra</h2>

              <ul className="list-unstyled mb-3">
                {items.map(({ id, name, quantity, price }) => (
                  <li className="d-flex justify-content-between small mb-2" key={id}>
                    <span className="text-secondary me-2">
                      {name} x {quantity}
                    </span>
                    <span>{formatPrice(price * quantity)}</span>
                  </li>
                ))}
              </ul>

              <hr />

              <div className="d-flex justify-content-between text-secondary small">
                <span>Unidades</span>
                <span>{totalQuantity}</span>
              </div>

              <div className="d-flex justify-content-between align-items-center mt-2 mb-4">
                <span className="fw-semibold">Total</span>
                <span className="h4 fw-bold mb-0">{formatPrice(total)}</span>
              </div>

              <Link to="/checkout" className="btn btn-primary w-100">
                Finalizar compra
              </Link>
              <Link to="/" className="btn btn-link w-100 mt-2">
                Seguir comprando
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default Cart
