import { Link } from 'react-router-dom'

/** Ruta comodin para URLs inexistentes. */
const NotFound = () => (
  <section className="container py-5 text-center">
    <p className="display-5 fw-bold mb-2">404</p>
    <h1 className="h4 fw-bold">Esta pagina no existe</h1>
    <p className="text-secondary">
      El enlace puede estar roto o el contenido fue dado de baja.
    </p>
    <Link to="/" className="btn btn-primary">
      Volver al catalogo
    </Link>
  </section>
)

export default NotFound
