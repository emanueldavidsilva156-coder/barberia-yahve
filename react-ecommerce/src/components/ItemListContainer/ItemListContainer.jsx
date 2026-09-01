import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ItemList from '../ItemList/ItemList'
import Loader from '../Loader/Loader'
import { getProducts } from '../../services/products'
import { getCategoryName } from '../../constants/categories'

/**
 * Componente contenedor: pide los productos a Firestore y maneja los estados
 * de carga y error. La presentacion queda delegada en ItemList.
 */
const ItemListContainer = ({ greeting }) => {
  const { categoryId } = useParams()

  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isActive = true

    setIsLoading(true)
    setError(null)

    getProducts(categoryId)
      .then((data) => {
        if (isActive) setProducts(data)
      })
      .catch((err) => {
        console.error('Error al obtener los productos:', err)
        if (isActive) setError('No pudimos cargar los productos. Intenta de nuevo en unos minutos.')
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    // Evita actualizar el estado si el componente se desmonto o cambio la categoria.
    return () => {
      isActive = false
    }
  }, [categoryId])

  const title = categoryId ? getCategoryName(categoryId) : greeting

  return (
    <section className="container py-5">
      <header className="mb-4">
        <h1 className="h3 fw-bold mb-1">{title}</h1>
        <p className="text-secondary mb-0">
          {categoryId
            ? 'Productos de la categoria seleccionada.'
            : 'Todo lo que usamos en el salon, ahora en tu casa.'}
        </p>
      </header>

      {isLoading && <Loader message="Cargando productos..." />}

      {!isLoading && error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {!isLoading && !error && products.length === 0 && (
        <div className="alert alert-warning" role="alert">
          No hay productos disponibles en esta categoria.
        </div>
      )}

      {!isLoading && !error && products.length > 0 && <ItemList products={products} />}
    </section>
  )
}

export default ItemListContainer
