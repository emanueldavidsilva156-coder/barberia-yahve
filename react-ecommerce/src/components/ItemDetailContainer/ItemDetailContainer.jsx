import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ItemDetail from '../ItemDetail/ItemDetail'
import Loader from '../Loader/Loader'
import { getProductById } from '../../services/products'

/** Componente contenedor del detalle: resuelve el producto del id de la URL. */
const ItemDetailContainer = () => {
  const { itemId } = useParams()

  const [product, setProduct] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isActive = true

    setIsLoading(true)
    setError(null)

    getProductById(itemId)
      .then((data) => {
        if (!isActive) return

        if (!data) {
          setError('No encontramos el producto que estas buscando.')
          return
        }

        setProduct(data)
      })
      .catch((err) => {
        console.error('Error al obtener el producto:', err)
        if (isActive) setError('No pudimos cargar el producto. Intenta de nuevo en unos minutos.')
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [itemId])

  if (isLoading) {
    return (
      <section className="container py-5">
        <Loader message="Cargando producto..." />
      </section>
    )
  }

  if (error) {
    return (
      <section className="container py-5 text-center">
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
        <Link to="/" className="btn btn-primary">
          Volver al catalogo
        </Link>
      </section>
    )
  }

  return (
    <section className="container py-5">
      <ItemDetail product={product} />
    </section>
  )
}

export default ItemDetailContainer
