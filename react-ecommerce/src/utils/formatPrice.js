const formatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
})

/** Formatea un numero como precio en pesos argentinos. */
export const formatPrice = (value) => formatter.format(value ?? 0)
