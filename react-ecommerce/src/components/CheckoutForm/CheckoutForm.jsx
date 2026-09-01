import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Loader from '../Loader/Loader'
import { useCart } from '../../context/CartContext'
import { useNotification } from '../../context/NotificationContext'
import { createOrder } from '../../services/orders'
import { formatPrice } from '../../utils/formatPrice'

const INITIAL_FORM = {
  name: '',
  email: '',
  emailConfirm: '',
  phone: ''
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Valida los datos del comprador y devuelve un objeto de errores por campo. */
const validate = ({ name, email, emailConfirm, phone }) => {
  const errors = {}

  if (name.trim().length < 3) {
    errors.name = 'Ingresa tu nombre y apellido (minimo 3 caracteres).'
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Ingresa un email valido.'
  }

  if (email.trim() !== emailConfirm.trim()) {
    errors.emailConfirm = 'Los emails no coinciden.'
  }

  if (!/^\d{8,15}$/.test(phone.replace(/\D/g, ''))) {
    errors.phone = 'Ingresa un telefono valido (entre 8 y 15 digitos).'
  }

  return errors
}

/** Formulario de checkout: registra la orden en Firestore y muestra su id. */
const CheckoutForm = () => {
  const { items, total, totalQuantity, isEmpty, clearCart } = useCart()
  const { notify } = useNotification()

  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orderId, setOrderId] = useState(null)
  const [submitError, setSubmitError] = useState(null)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validate(form)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const generatedId = await createOrder({
        buyer: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim()
        },
        items,
        total
      })

      setOrderId(generatedId)
      clearCart()
      notify('Compra confirmada. Gracias por elegirnos.')
    } catch (error) {
      console.error('Error al generar la orden:', error)
      setSubmitError('No pudimos registrar tu compra. Revisa tu conexion e intenta de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pantalla de confirmacion con el id de la orden generada en Firestore.
  if (orderId) {
    return (
      <section className="container py-5">
        <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: '640px' }}>
          <div className="card-body text-center p-4 p-md-5">
            <span className="display-6" aria-hidden="true">
              &#10003;
            </span>
            <h1 className="h4 fw-bold mt-3">Gracias por tu compra</h1>
            <p className="text-secondary">
              Registramos tu pedido y te enviamos el detalle por email.
            </p>

            <div className="alert alert-success text-start" role="status">
              <p className="mb-1 small text-uppercase fw-semibold">Numero de orden</p>
              <p className="mb-0 font-monospace fw-bold">{orderId}</p>
            </div>

            <p className="text-secondary small">
              Guarda este numero para consultar el estado de tu pedido.
            </p>

            <Link to="/" className="btn btn-primary">
              Volver al catalogo
            </Link>
          </div>
        </div>
      </section>
    )
  }

  // Sin productos y sin orden generada no hay nada que confirmar.
  if (isEmpty) {
    return <Navigate to="/cart" replace />
  }

  if (isSubmitting) {
    return (
      <section className="container py-5">
        <Loader message="Registrando tu compra..." />
      </section>
    )
  }

  return (
    <section className="container py-5">
      <h1 className="h3 fw-bold mb-4">Finalizar compra</h1>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <form className="card shadow-sm" onSubmit={handleSubmit} noValidate>
            <div className="card-body">
              <h2 className="h5 card-title mb-4">Datos del comprador</h2>

              <div className="mb-3">
                <label className="form-label" htmlFor="name">
                  Nombre y apellido
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className={`form-control${errors.name ? ' is-invalid' : ''}`}
                  value={form.name}
                  onChange={handleChange}
                  autoComplete="name"
                />
                {errors.name && <div className="invalid-feedback">{errors.name}</div>}
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={`form-control${errors.email ? ' is-invalid' : ''}`}
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
                {errors.email && <div className="invalid-feedback">{errors.email}</div>}
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="emailConfirm">
                  Repetir email
                </label>
                <input
                  id="emailConfirm"
                  name="emailConfirm"
                  type="email"
                  className={`form-control${errors.emailConfirm ? ' is-invalid' : ''}`}
                  value={form.emailConfirm}
                  onChange={handleChange}
                />
                {errors.emailConfirm && (
                  <div className="invalid-feedback">{errors.emailConfirm}</div>
                )}
              </div>

              <div className="mb-4">
                <label className="form-label" htmlFor="phone">
                  Telefono
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className={`form-control${errors.phone ? ' is-invalid' : ''}`}
                  value={form.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  placeholder="1122334455"
                />
                {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
              </div>

              {submitError && (
                <div className="alert alert-danger" role="alert">
                  {submitError}
                </div>
              )}

              <button type="submit" className="btn btn-primary w-100">
                Confirmar compra
              </button>
            </div>
          </form>
        </div>

        <div className="col-12 col-lg-5">
          <aside className="card shadow-sm">
            <div className="card-body">
              <h2 className="h5 card-title mb-3">Tu pedido</h2>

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

              <div className="d-flex justify-content-between align-items-center mt-2">
                <span className="fw-semibold">Total</span>
                <span className="h4 fw-bold mb-0">{formatPrice(total)}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default CheckoutForm
