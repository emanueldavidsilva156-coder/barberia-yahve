import { useState } from 'react'
import { Link } from 'react-router-dom'
import ItemCount from '../ItemCount/ItemCount'
import { useCart } from '../../context/CartContext'
import { useNotification } from '../../context/NotificationContext'
import { formatPrice } from '../../utils/formatPrice'
import { getCategoryName } from '../../constants/categories'
import './ItemDetail.scss'

/** Vista de detalle del producto. Oculta ItemCount una vez agregado al carrito. */
const ItemDetail = ({ product }) => {
  const { id, name, description, price, stock, image, brand, category } = product

  const { addItem, getQuantityInCart } = useCart()
  const { notify } = useNotification()

  const [addedQuantity, setAddedQuantity] = useState(0)

  // Descuenta lo que ya esta reservado en el carrito para no ofrecer mas stock del real.
  const availableStock = stock - getQuantityInCart(id)
  const isOutOfStock = availableStock <= 0

  const handleAdd = (quantity) => {
    addItem(product, quantity)
    setAddedQuantity(quantity)
    notify(`Agregaste ${quantity} ${quantity === 1 ? 'unidad' : 'unidades'} de ${name}.`)
  }

  return (
    <article className="row g-5 item-detail">
      <div className="col-12 col-lg-6">
        <img src={image} alt={name} className="item-detail__img w-100" />
      </div>

      <div className="col-12 col-lg-6">
        <nav aria-label="Ubicacion" className="mb-3">
          <Link to={`/category/${category}`} className="badge text-decoration-none bg-dark">
            {getCategoryName(category)}
          </Link>
        </nav>

        <p className="text-uppercase text-secondary small mb-1">{brand}</p>
        <h1 className="h3 fw-bold">{name}</h1>
        <p className="item-detail__price fw-bold">{formatPrice(price)}</p>
        <p className="text-body-secondary">{description}</p>

        <hr className="my-4" />

        {isOutOfStock ? (
          <div className="alert alert-secondary mb-3" role="status">
            {stock === 0
              ? 'Producto sin stock por el momento.'
              : 'Ya agregaste todas las unidades disponibles de este producto.'}
          </div>
        ) : (
          // El selector desaparece luego de agregar el producto al carrito.
          addedQuantity === 0 && <ItemCount stock={availableStock} onAdd={handleAdd} />
        )}

        {addedQuantity > 0 && (
          <div className="d-grid gap-2 d-sm-flex">
            <Link to="/cart" className="btn btn-primary">
              Ir al carrito
            </Link>
            <Link to="/" className="btn btn-outline-dark">
              Seguir comprando
            </Link>
          </div>
        )}
      </div>
    </article>
  )
}

export default ItemDetail
