import { Link } from 'react-router-dom'
import { formatPrice } from '../../utils/formatPrice'
import './Item.scss'

/** Tarjeta individual de producto dentro del listado. */
const Item = ({ product }) => {
  const { id, name, price, image, brand, stock } = product
  const isOutOfStock = stock === 0

  return (
    <article className="card item-card h-100">
      <div className="item-card__media">
        <img src={image} className="item-card__img" alt={name} loading="lazy" />
        {isOutOfStock && (
          <span className="badge bg-danger item-card__badge">Sin stock</span>
        )}
      </div>

      <div className="card-body d-flex flex-column">
        <p className="item-card__brand text-uppercase text-secondary mb-1">{brand}</p>
        <h2 className="h6 card-title">{name}</h2>
        <p className="item-card__price fw-bold mt-auto mb-3">{formatPrice(price)}</p>

        <Link to={`/item/${id}`} className="btn btn-primary w-100">
          Ver detalle
        </Link>
      </div>
    </article>
  )
}

export default Item
