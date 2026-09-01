/** Indicador de carga reutilizable para los estados asincronicos. */
const Loader = ({ message = 'Cargando...' }) => (
  <div className="text-center py-5" role="status" aria-live="polite">
    <div className="spinner-border text-primary" />
    <p className="text-secondary mt-3 mb-0">{message}</p>
  </div>
)

export default Loader
