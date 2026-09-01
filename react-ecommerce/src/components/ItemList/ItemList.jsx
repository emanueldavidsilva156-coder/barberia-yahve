import Item from '../Item/Item'

/** Componente de presentacion: renderiza la grilla de productos recibida por props. */
const ItemList = ({ products }) => (
  <div className="row g-4">
    {products.map((product) => (
      <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={product.id}>
        <Item product={product} />
      </div>
    ))}
  </div>
)

export default ItemList
